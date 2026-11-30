import { AppError, badRequest, unauthorized } from "../../../shared/errors/app-error"
import type { Clock } from "../../../shared/clock"
import type { Logger } from "../../../shared/logger"
import type { Mailer } from "../../../shared/mail/mailer"
import { normalizeEmail } from "../../users/email"
import type { UserRepository } from "../../users/user.repository"
import type { PasswordHasher } from "../password-hasher"
import type { PasswordResetToken, PasswordResetTokenRepository } from "./password-reset.repository"

const TOKEN_BYTES = 32
export const MIN_PASSWORD_LENGTH = 8

export type PasswordResetOptions = {
  frontendUrl: string
  ttlSeconds: number
}

function generateToken(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES))).toString("base64url")
}

// Hash SHA-256 do token; é o que fica salvo, para um vazamento do banco não entregar links válidos
export function hashResetToken(token: string): string {
  return new Bun.CryptoHasher("sha256").update(token).digest("hex")
}

// Recuperação de senha: pede o link, valida o token e troca a senha derrubando as sessões abertas
export class PasswordResetService {
  constructor(
    private readonly users: UserRepository,
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly hasher: PasswordHasher,
    private readonly mailer: Mailer,
    private readonly clock: Clock,
    private readonly logger: Logger,
    private readonly options: PasswordResetOptions,
  ) {}

  // Envia o link se o e-mail existir. A resposta é sempre a mesma, para a rota não revelar quem tem conta
  async request(email: string): Promise<void> {
    const user = await this.users.findByEmail(normalizeEmail(email))
    if (!user) return

    const now = this.clock.now()
    const token = generateToken()
    await this.resetTokens.invalidateForUser(user.id, now)
    await this.resetTokens.create({
      userId: user.id,
      tokenHash: hashResetToken(token),
      expiresAt: new Date(now.getTime() + this.options.ttlSeconds * 1000),
    })

    const link = `${this.options.frontendUrl}/new-password?token=${encodeURIComponent(token)}`
    try {
      await this.mailer.sendPasswordReset({
        to: user.email,
        name: user.name,
        link,
        expiresInMinutes: Math.round(this.options.ttlSeconds / 60),
      })
    } catch (error) {
      this.logger.error("falha ao enviar e-mail de recuperação", { error: error instanceof Error ? error.message : String(error) })
    }
  }

  async validate(token: string): Promise<{ email: string }> {
    const record = await this.findUsable(token)
    const user = await this.users.findById(record.userId)
    if (!user) throw tokenInvalid()
    return { email: user.email }
  }

  // Troca a senha. Sobe o token_version do usuário, o que invalida todos os refresh tokens emitidos antes
  async reset(token: string, password: string): Promise<void> {
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw badRequest(`password must have at least ${MIN_PASSWORD_LENGTH} characters`, { fields: ["password"] })
    }

    const record = await this.findUsable(token)
    const now = this.clock.now()
    const claimed = await this.resetTokens.markUsed(record.id, now)
    if (!claimed) throw tokenInvalid()

    await this.users.updatePassword(record.userId, await this.hasher.hash(password))
    await this.resetTokens.invalidateForUser(record.userId, now)
  }

  private async findUsable(token: string): Promise<PasswordResetToken> {
    const record = await this.resetTokens.findByHash(hashResetToken(token))
    if (!record || record.usedAt) throw tokenInvalid()
    if (record.expiresAt.getTime() <= this.clock.now().getTime()) {
      throw new AppError("token_expired", "reset token has expired", 410)
    }
    return record
  }
}

function tokenInvalid() {
  return unauthorized("reset token is invalid", "token_invalid")
}
