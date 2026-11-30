import { beforeEach, describe, expect, test } from "bun:test"
import { AuthService } from "../src/modules/auth/auth.service"
import { BunPasswordHasher } from "../src/modules/auth/password-hasher"
import { JwtTokenService } from "../src/modules/auth/token.service"
import { AppError } from "../src/shared/errors/app-error"
import { InMemoryUserRepository } from "./support/in-memory-user.repository"

const SECRET = "segredo-de-teste-com-mais-de-32-caracteres"

describe("AuthService", () => {
  let users: InMemoryUserRepository
  let tokens: JwtTokenService
  let service: AuthService

  beforeEach(() => {
    users = new InMemoryUserRepository()
    tokens = new JwtTokenService(SECRET, 900, 604800)
    service = new AuthService(users, new BunPasswordHasher(), tokens)
  })

  async function errorCodeOf(promise: Promise<unknown>) {
    try {
      await promise
    } catch (error) {
      return error instanceof AppError ? `${error.status} ${error.code}` : "erro desconhecido"
    }
    return "não lançou erro"
  }

  test("cadastro salva o e-mail em minúsculas, a senha em hash e devolve tokens", async () => {
    const response = await service.register({ name: " Ana ", email: " Ana@Email.COM ", password: "senha-forte-1" })

    expect(response.token).toBeString()
    expect(response.refreshToken).toBeString()
    expect(response.ttl).toBe(900)
    expect(users.users[0]!.email).toBe("ana@email.com")
    expect(users.users[0]!.name).toBe("Ana")
    expect(users.users[0]!.passwordHash).not.toBe("senha-forte-1")
    expect(await tokens.verifyAccess(response.token)).toBe(users.users[0]!.id)
  })

  test("cadastro com e-mail repetido responde 409 email_already_exists", async () => {
    await service.register({ name: "Ana", email: "ana@email.com", password: "senha-forte-1" })
    expect(await errorCodeOf(service.register({ name: "Outra", email: "ANA@email.com", password: "outra-senha-1" }))).toBe(
      "409 email_already_exists",
    )
  })

  test("cadastro com senha curta responde 400", async () => {
    expect(await errorCodeOf(service.register({ name: "Ana", email: "ana@email.com", password: "1234567" }))).toBe(
      "400 bad_request",
    )
  })

  test("login certo devolve tokens; senha errada e e-mail inexistente dão o mesmo 401", async () => {
    await service.register({ name: "Ana", email: "ana@email.com", password: "senha-forte-1" })

    const response = await service.login({ email: "ANA@email.com", password: "senha-forte-1" })
    expect(response.token).toBeString()

    expect(await errorCodeOf(service.login({ email: "ana@email.com", password: "errada-123" }))).toBe(
      "401 invalid_credentials",
    )
    expect(await errorCodeOf(service.login({ email: "ninguem@email.com", password: "senha-forte-1" }))).toBe(
      "401 invalid_credentials",
    )
  })

  test("refresh com refresh token válido devolve um par novo", async () => {
    const { refreshToken } = await service.register({ name: "Ana", email: "ana@email.com", password: "senha-forte-1" })
    const refreshed = await service.refresh(refreshToken)
    expect(await tokens.verifyAccess(refreshed.token)).toBe(users.users[0]!.id)
  })

  test("refresh recusa access token, token ausente, lixo e versão antiga", async () => {
    const { token, refreshToken } = await service.register({
      name: "Ana",
      email: "ana@email.com",
      password: "senha-forte-1",
    })

    expect(await errorCodeOf(service.refresh(token))).toBe("401 refresh_token_invalid")
    expect(await errorCodeOf(service.refresh(undefined))).toBe("401 refresh_token_invalid")
    expect(await errorCodeOf(service.refresh("nao-e-um-jwt"))).toBe("401 refresh_token_invalid")

    // Simula uma troca de senha, que sobe a versão e invalida os refresh tokens antigos
    users.users[0]!.tokenVersion = 1
    expect(await errorCodeOf(service.refresh(refreshToken))).toBe("401 refresh_token_invalid")
  })
})
