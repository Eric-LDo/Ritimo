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
  return { app, authService, ...extra }
}

function call(method: string, path: string, token?: string, body?: unknown) {
  return new Request(`http://localhost${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}

describe("rotas de metas", () => {
  let ctx: ReturnType<typeof buildApp>
  let token: string

  beforeEach(async () => {
    ctx = buildApp()
    token = (await ctx.authService.register({ name: "Ana", email: "ana@email.com", password: "senha-forte-1" })).token
  })

  test("sem access token responde 401", async () => {
    const response = await ctx.app.handle(call("GET", "/goals/week"))
    expect(response.status).toBe(401)
  })

  test("fluxo completo: cadastrar, ver a semana, marcar, desfazer, editar e excluir", async () => {
    const created = await ctx.app.handle(call("POST", "/goals", token, { name: "Meditar", target: 5 }))
    expect(created.status).toBe(201)
    const goal = await readJson(created)
    expect(goal).toEqual({ id: expect.any(String), name: "Meditar", target: 5 })

    const completed = await ctx.app.handle(call("POST", `/goals/${goal.id}/completions`, token, {}))
    expect(completed.status).toBe(201)
    const completion = await readJson(completed)

    const week = await readJson(await ctx.app.handle(call("GET", "/goals/week", token)))
    expect(week).toMatchObject({ start: "2026-11-22", end: "2026-11-28", today: "2026-11-26" })
    expect(week.goals).toEqual([goal])
    expect(week.completions).toEqual([{ id: completion.id, goalId: goal.id, completedAt: "2026-11-26T15:00:00.000Z" }])

    const again = await ctx.app.handle(call("POST", `/goals/${goal.id}/completions`, token, {}))
    expect(again.status).toBe(409)
    expect((await readJson(again)).code).toBe("goal_already_done_today")

    expect((await ctx.app.handle(call("DELETE", `/completions/${completion.id}`, token))).status).toBe(204)

    const edited = await ctx.app.handle(call("PATCH", `/goals/${goal.id}`, token, { name: "Meditar 10 min", target: 3 }))
    expect(await readJson(edited)).toMatchObject({ name: "Meditar 10 min", target: 3 })

    expect((await ctx.app.handle(call("DELETE", `/goals/${goal.id}`, token))).status).toBe(204)
    expect((await readJson(await ctx.app.handle(call("GET", "/goals/week", token)))).goals).toEqual([])
  })

  test("nome repetido responde 409 goal_name_taken", async () => {
    await ctx.app.handle(call("POST", "/goals", token, { name: "Nadar", target: 2 }))
    const response = await ctx.app.handle(call("POST", "/goals", token, { name: "nadar", target: 3 }))
    expect(response.status).toBe(409)
    expect((await readJson(response)).code).toBe("goal_name_taken")
  })

  test("corpo inválido responde 400 com os campos", async () => {
    const response = await ctx.app.handle(call("POST", "/goals", token, { name: "", target: 9 }))
    const body = await readJson(response)
    expect(response.status).toBe(400)
    expect(body.details.fields).toEqual(expect.arrayContaining(["name", "target"]))
  })

  test("id que não é uuid responde 400 e meta de outro usuário responde 404", async () => {
    expect((await ctx.app.handle(call("DELETE", "/goals/abc", token))).status).toBe(400)

    const other = (await ctx.authService.register({ name: "Bruno", email: "bruno@email.com", password: "senha-forte-1" })).token
    const goal = await readJson(await ctx.app.handle(call("POST", "/goals", other, { name: "Ler", target: 3 })))
    const response = await ctx.app.handle(call("DELETE", `/goals/${goal.id}`, token))
    expect(response.status).toBe(404)
    expect((await readJson(response)).code).toBe("goal_not_found")
  })
})
