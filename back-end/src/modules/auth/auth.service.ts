import { badRequest, conflict, unauthorized } from "../../shared/errors/app-error"
import { normalizeEmail } from "../users/email"
import { EmailAlreadyInUseError, type UserRepository } from "../users/user.repository"
import type { AuthTokens, LoginInput, RegisterInput } from "./auth.types"
import type { PasswordHasher } from "./password-hasher"
import type { TokenService } from "./token.service"

const MIN_PASSWORD_LENGTH = 8

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<AuthTokens> {
    const name = input.name.trim()
    const email = normalizeEmail(input.email)

    if (!name) throw badRequest("name is required", { fields: ["name"] })
    if (input.password.length < MIN_PASSWORD_LENGTH) {
      throw badRequest(`password must have at least ${MIN_PASSWORD_LENGTH} characters`, { fields: ["password"] })
    }

    // Conferido antes para responder 409 sem gastar o hash; o unique do banco ainda cobre dois cadastros ao mesmo tempo
    if (await this.users.findByEmail(email)) throw emailAlreadyExists()

    const passwordHash = await this.hasher.hash(input.password)

    try {
      const user = await this.users.create({ name, email, passwordHash })
      return this.tokens.issue(user.id, user.tokenVersion)
    } catch (error) {
      if (error instanceof EmailAlreadyInUseError) throw emailAlreadyExists()
      throw error
    }
  }

  async login(input: LoginInput): Promise<AuthTokens> {
    const user = await this.users.findByEmail(normalizeEmail(input.email))
    if (!user) throw invalidCredentials()
      
    if (!user.passwordHash) throw googleAccount()

    const passwordMatches = await this.hasher.verify(input.password, user.passwordHash)
    if (!passwordMatches) throw invalidCredentials()

    return this.tokens.issue(user.id, user.tokenVersion)
  }

  // A versão do refresh token precisa ser a mesma do usuário: trocar a senha sobe a versão e invalida os tokens antigos
  async refresh(refreshToken: string | undefined): Promise<AuthTokens> {
    if (!refreshToken) throw refreshTokenInvalid()

    let claims: { userId: string; tokenVersion: number }

    try {
      claims = await this.tokens.verifyRefresh(refreshToken)
    } catch {
      throw refreshTokenInvalid()
    }

    const user = await this.users.findById(claims.userId)
    if (!user || user.tokenVersion !== claims.tokenVersion) throw refreshTokenInvalid()

    return this.tokens.issue(user.id, user.tokenVersion)
  }
}

function emailAlreadyExists() {
  return conflict("a user with this email already exists", "email_already_exists", { fields: ["email"] })
}

function invalidCredentials() {
  return unauthorized("invalid email or password", "invalid_credentials")
}

function googleAccount() {
  return unauthorized("this account signs in with Google", "google_account")
}

function refreshTokenInvalid() {
  return unauthorized("refresh token is invalid or expired", "refresh_token_invalid")
}
