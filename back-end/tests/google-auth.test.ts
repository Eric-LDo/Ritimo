import { beforeEach, describe, expect, test } from "bun:test"
import { createApp } from "../src/app"
import { loadConfig } from "../src/config/env"
import { AuthService } from "../src/modules/auth/auth.service"
import { GoogleAuthService } from "../src/modules/auth/google/google-auth.service"
import { BunPasswordHasher } from "../src/modules/auth/password-hasher"
import { JwtTokenService } from "../src/modules/auth/token.service"
import { UserService } from "../src/modules/users/user.service"
import { AppError } from "../src/shared/errors/app-error"
import { silentLogger } from "../src/shared/logger"
import { FakeGoogleOAuthClient } from "./support/fake-google-oauth.client"
import { InMemoryUserRepository } from "./support/in-memory-user.repository"
import { buildTestServices } from "./support/test-services"

const FRONTEND_URL = "http://localhost:3000"

function buildTestApp() {
  const config = loadConfig({
    DATABASE_URL: "postgres://nao-usado",
    JWT_SECRET: "segredo-de-teste-com-mais-de-32-caracteres",
    NODE_ENV: "test",
  })
  const users = new InMemoryUserRepository()
  const google = new FakeGoogleOAuthClient()
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtAccessTtlSeconds, config.jwtRefreshTtlSeconds)
  const authService = new AuthService(users, new BunPasswordHasher(), tokenService)
  const googleAuthService = new GoogleAuthService(users, tokenService)
  const extra = buildTestServices(users, config)
  const app = createApp({
    config,
    logger: silentLogger,
    authService,
    googleAuthService,
    googleOAuthClient: google,
    userService: new UserService(users),
    tokenService,
    goalService: extra.goalService,
    passwordResetService: extra.passwordResetService,
  })
  return { app, users, google, authService, googleAuthService, tokenService }
}

function get(path: string, cookie?: string) {
  return new Request(`http://localhost${path}`, { headers: cookie ? { Cookie: cookie } : {} })
}

function getResponseCookie(response: Response, name: string) {
  const header = response.headers.get("set-cookie") ?? ""
  return new RegExp(`${name}=([^;,]*)`).exec(header)?.[1]
}

describe("GoogleAuthService", () => {
  let ctx: ReturnType<typeof buildTestApp>

  beforeEach(() => {
    ctx = buildTestApp()
  })

  test("cria a conta sem senha no primeiro login e reaproveita nos próximos", async () => {
    const first = await ctx.googleAuthService.loginWithGoogle(ctx.google.profile)
    const second = await ctx.googleAuthService.loginWithGoogle(ctx.google.profile)

    expect(ctx.users.users).toHaveLength(1)
    expect(ctx.users.users[0]!.passwordHash).toBeNull()
    expect(ctx.users.users[0]!.googleId).toBe("google-123")
    expect(await ctx.tokenService.verifyAccess(first.token)).toBe(ctx.users.users[0]!.id)
    expect(await ctx.tokenService.verifyAccess(second.token)).toBe(ctx.users.users[0]!.id)
  })

  test("liga o Google a uma conta que já existia com o mesmo e-mail", async () => {
    await ctx.authService.register({ name: "Ana", email: "Ana@Gmail.com", password: "senha-forte-1" })
    await ctx.googleAuthService.loginWithGoogle(ctx.google.profile)

    expect(ctx.users.users).toHaveLength(1)
    expect(ctx.users.users[0]!.googleId).toBe("google-123")
    // a senha continua valendo depois de ligar o Google
    expect((await ctx.authService.login({ email: "ana@gmail.com", password: "senha-forte-1" })).token).toBeString()
  })

  test("recusa e-mail não verificado pelo Google", async () => {
    ctx.google.profile = { ...ctx.google.profile, emailVerified: false }
    const error = await ctx.googleAuthService.loginWithGoogle(ctx.google.profile).catch((e) => e)
    expect(error).toBeInstanceOf(AppError)
    expect((error as AppError).code).toBe("google_email_not_verified")
  })

  test("login com senha numa conta só do Google responde google_account", async () => {
    await ctx.googleAuthService.loginWithGoogle(ctx.google.profile)
    const error = await ctx.authService.login({ email: "ana@gmail.com", password: "qualquer-1" }).catch((e) => e)
    expect((error as AppError).code).toBe("google_account")
  })
})

describe("rotas do Google", () => {
  let ctx: ReturnType<typeof buildTestApp>

  beforeEach(() => {
    ctx = buildTestApp()
  })

  test("GET /auth/google grava o state num cookie e manda para o Google", async () => {
    const response = await ctx.app.handle(get("/auth/google"))
    const state = getResponseCookie(response, "google_oauth_state")

    expect(response.status).toBe(302)
    expect(state).toBeString()
    expect(response.headers.get("location")).toBe(`https://accounts.google.test/auth?state=${state}`)
    expect(response.headers.get("set-cookie")).toContain("HttpOnly")
  })

  test("GET /auth/google sem credenciais volta para o Entrar com ?google=failed", async () => {
    ctx.google.configured = false
    const response = await ctx.app.handle(get("/auth/google"))
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe(`${FRONTEND_URL}/?google=failed`)
  })

  test("callback com state certo entra, grava o refresh e volta para /auth/google do front", async () => {
    const start = await ctx.app.handle(get("/auth/google"))
    const state = getResponseCookie(start, "google_oauth_state")!

    const response = await ctx.app.handle(
      get(`/auth/google/callback?code=abc&state=${state}`, `google_oauth_state=${state}`),
    )

    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe(`${FRONTEND_URL}/auth/google`)
    expect(getResponseCookie(response, "refresh_token")).toBeString()
    expect(ctx.users.users).toHaveLength(1)
  })

  test("callback com state diferente, sem cookie ou com falha no Google volta com ?google=failed", async () => {
    const mismatchedState = await ctx.app.handle(
      get("/auth/google/callback?code=abc&state=forjado", "google_oauth_state=verdadeiro"),
    )
    expect(mismatchedState.headers.get("location")).toBe(`${FRONTEND_URL}/?google=failed`)

    const withoutCookie = await ctx.app.handle(get("/auth/google/callback?code=abc&state=x"))
    expect(withoutCookie.headers.get("location")).toBe(`${FRONTEND_URL}/?google=failed`)

    ctx.google.failExchange = true
    const googleFailure = await ctx.app.handle(get("/auth/google/callback?code=abc&state=s", "google_oauth_state=s"))
    expect(googleFailure.headers.get("location")).toBe(`${FRONTEND_URL}/?google=failed`)
    expect(ctx.users.users).toHaveLength(0)
  })

  test("callback com access_denied (pessoa cancelou) volta com ?google=cancelled", async () => {
    const response = await ctx.app.handle(get("/auth/google/callback?error=access_denied&state=s"))
    expect(response.headers.get("location")).toBe(`${FRONTEND_URL}/?google=cancelled`)
  })
})
