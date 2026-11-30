import { beforeEach, describe, expect, test } from "bun:test"
import { createApp } from "../src/app"
import { loadConfig } from "../src/config/env"
import { AuthService } from "../src/modules/auth/auth.service"
import { GoogleAuthService } from "../src/modules/auth/google/google-auth.service"
import { BunPasswordHasher } from "../src/modules/auth/password-hasher"
import { JwtTokenService } from "../src/modules/auth/token.service"
import { UserService } from "../src/modules/users/user.service"
import { silentLogger } from "../src/shared/logger"
import { FakeGoogleOAuthClient } from "./support/fake-google-oauth.client"
import { InMemoryUserRepository } from "./support/in-memory-user.repository"
import { buildTestServices } from "./support/test-services"

const readJson = (response: Response): Promise<any> => response.json()

function buildApp() {
  const config = loadConfig({
    DATABASE_URL: "postgres://nao-usado",
    JWT_SECRET: "segredo-de-teste-com-mais-de-32-caracteres",
    NODE_ENV: "test",
  })
  const users = new InMemoryUserRepository()
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtAccessTtlSeconds, config.jwtRefreshTtlSeconds)
  const authService = new AuthService(users, new BunPasswordHasher(), tokenService)
  const extra = buildTestServices(users, config)
  const app = createApp({
    config,
    logger: silentLogger,
    authService,
    googleAuthService: new GoogleAuthService(users, tokenService),
    googleOAuthClient: new FakeGoogleOAuthClient(),
    userService: new UserService(users),
    tokenService,
    goalService: extra.goalService,
    passwordResetService: extra.passwordResetService,
  })
  return { app, authService, users, ...extra }
}

function post(path: string, body: unknown) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

describe("recuperação de senha", () => {
  let ctx: ReturnType<typeof buildApp>

  beforeEach(async () => {
    ctx = buildApp()
    await ctx.authService.register({ name: "Ana", email: "ana@email.com", password: "senha-antiga-1" })
  })

  test("e-mail sem conta responde igual e não envia nada", async () => {
    const response = await ctx.app.handle(post("/forgot-password", { email: "ninguem@email.com" }))
    expect(response.status).toBe(200)
    expect(ctx.mailer.sent).toHaveLength(0)
  })

  test("envia o link com o token e guarda só o hash", async () => {
    const response = await ctx.app.handle(post("/forgot-password", { email: "ANA@email.com" }))
    expect(response.status).toBe(200)
    expect(ctx.mailer.sent[0]).toMatchObject({ to: "ana@email.com", name: "Ana", expiresInMinutes: 30 })
    expect(ctx.mailer.sent[0]!.link).toStartWith("http://localhost:3000/new-password?token=")

    const token = ctx.mailer.lastToken()!
    expect(ctx.resetTokens.tokens[0]!.tokenHash).not.toBe(token)
  })

  test("valida o token e devolve o e-mail da conta", async () => {
    await ctx.app.handle(post("/forgot-password", { email: "ana@email.com" }))
    const response = await ctx.app.handle(post("/reset-password/validate", { token: ctx.mailer.lastToken() }))
    expect(response.status).toBe(200)
    expect(await readJson(response)).toEqual({ email: "ana@email.com" })
  })

  test("troca a senha, entra com a nova e derruba o refresh token antigo", async () => {
    const before = await ctx.authService.login({ email: "ana@email.com", password: "senha-antiga-1" })
    await ctx.app.handle(post("/forgot-password", { email: "ana@email.com" }))

    const response = await ctx.app.handle(post("/reset-password", { token: ctx.mailer.lastToken(), password: "senha-nova-123" }))
    expect(response.status).toBe(200)

    await ctx.authService.login({ email: "ana@email.com", password: "senha-nova-123" })
    await expect(ctx.authService.login({ email: "ana@email.com", password: "senha-antiga-1" })).rejects.toThrow()
    await expect(ctx.authService.refresh(before.refreshToken)).rejects.toThrow()
  })

  test("o link só pode ser usado uma vez", async () => {
    await ctx.app.handle(post("/forgot-password", { email: "ana@email.com" }))
    const token = ctx.mailer.lastToken()
    await ctx.app.handle(post("/reset-password", { token, password: "senha-nova-123" }))

    const reused = await ctx.app.handle(post("/reset-password", { token, password: "outra-senha-123" }))
    expect(reused.status).toBe(401)
    expect((await readJson(reused)).code).toBe("token_invalid")
  })

  test("pedir um link novo invalida o anterior", async () => {
    await ctx.app.handle(post("/forgot-password", { email: "ana@email.com" }))
    const first = ctx.mailer.lastToken()
    await ctx.app.handle(post("/forgot-password", { email: "ana@email.com" }))

    const response = await ctx.app.handle(post("/reset-password/validate", { token: first }))
    expect(response.status).toBe(401)
  })

  test("link vencido responde 410 token_expired", async () => {
    await ctx.app.handle(post("/forgot-password", { email: "ana@email.com" }))
    ctx.clock.advance(31 * 60)

    const response = await ctx.app.handle(post("/reset-password/validate", { token: ctx.mailer.lastToken() }))
    expect(response.status).toBe(410)
    expect((await readJson(response)).code).toBe("token_expired")
  })

  test("token inventado responde 401 e senha curta responde 400", async () => {
    expect((await ctx.app.handle(post("/reset-password/validate", { token: "inventado" }))).status).toBe(401)
    expect((await ctx.app.handle(post("/reset-password", { token: "inventado", password: "123" }))).status).toBe(400)
  })
})
