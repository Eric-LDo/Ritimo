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

const FRONTEND_ORIGIN = "http://localhost:3000"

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
  return createApp({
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
}

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: FRONTEND_ORIGIN, ...headers },
    body: JSON.stringify(body),
  })
}


describe("rotas de autenticação", () => {
  let app: ReturnType<typeof buildApp>

  beforeEach(() => {
    app = buildApp()
  })

  test("POST /register responde 201 com tokens, cookie httpOnly e CORS do front", async () => {
    const response = await app.handle(post("/register", { name: "Ana", email: "ana@email.com", password: "senha-forte-1" }))
    const body = await readJson(response)

    expect(response.status).toBe(201)
    expect(Object.keys(body).sort()).toEqual(["refreshToken", "token", "ttl"])
    expect(response.headers.get("set-cookie")).toContain("refresh_token=")
    expect(response.headers.get("set-cookie")).toContain("HttpOnly")
    expect(response.headers.get("access-control-allow-origin")).toBe(FRONTEND_ORIGIN)
    expect(response.headers.get("access-control-allow-credentials")).toBe("true")
  })

  test("POST /register com corpo inválido responde 400 com os campos", async () => {
    const response = await app.handle(post("/register", { name: "", email: "ana", password: "123" }))
    const body = await readJson(response)

    expect(response.status).toBe(400)
    expect(body.code).toBe("bad_request")
    expect(body.message).toBe("invalid request body")
    expect(body.details.fields).toContain("email")
  })

  test("POST /register com e-mail repetido responde 409", async () => {
    await app.handle(post("/register", { name: "Ana", email: "ana@email.com", password: "senha-forte-1" }))
    const response = await app.handle(post("/register", { name: "Ana", email: "ana@email.com", password: "senha-forte-1" }))

    expect(response.status).toBe(409)
    expect((await readJson(response)).code).toBe("email_already_exists")
  })

  test("POST /login responde 200 com tokens e 401 com senha errada", async () => {
    await app.handle(post("/register", { name: "Ana", email: "ana@email.com", password: "senha-forte-1" }))

    const success = await app.handle(post("/login", { email: "ana@email.com", password: "senha-forte-1" }))
    expect(success.status).toBe(200)
    expect((await readJson(success)).token).toBeString()

    const failure = await app.handle(post("/login", { email: "ana@email.com", password: "senha-errada" }))
    expect(failure.status).toBe(401)
    expect((await readJson(failure)).code).toBe("invalid_credentials")
  })

  test("POST /refresh-token aceita o token no corpo ou no cookie e recusa sem token", async () => {
    const registerResponse = await app.handle(
      post("/register", { name: "Ana", email: "ana@email.com", password: "senha-forte-1" }),
    )
    const { refreshToken } = await readJson(registerResponse)

    const viaBody = await app.handle(post("/refresh-token", { refreshToken }))
    expect(viaBody.status).toBe(200)

    const viaCookie = await app.handle(post("/refresh-token", {}, { Cookie: `refresh_token=${refreshToken}` }))
    expect(viaCookie.status).toBe(200)

    const withoutToken = await app.handle(post("/refresh-token", {}))
    expect(withoutToken.status).toBe(401)
    expect((await readJson(withoutToken)).code).toBe("refresh_token_invalid")
  })

  test("GET /users/me exige Bearer válido e devolve o perfil sem dados internos", async () => {
    const registerResponse = await app.handle(
      post("/register", { name: "Ana", email: "ana@email.com", password: "senha-forte-1" }),
    )
    const { token, refreshToken } = await readJson(registerResponse)

    const withToken = await app.handle(
      new Request("http://localhost/users/me", { headers: { Authorization: `Bearer ${token}` } }),
    )
    const profile = await readJson(withToken)
    expect(withToken.status).toBe(200)
    expect(Object.keys(profile).sort()).toEqual(["email", "id", "name"])

    const withoutToken = await app.handle(new Request("http://localhost/users/me"))
    expect(withoutToken.status).toBe(401)

    const withRefreshToken = await app.handle(
      new Request("http://localhost/users/me", { headers: { Authorization: `Bearer ${refreshToken}` } }),
    )
    expect(withRefreshToken.status).toBe(401)
  })
})
