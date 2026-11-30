import type {
  NewPasswordResetToken,
  PasswordResetToken,
  PasswordResetTokenRepository,
} from "../../src/modules/auth/password-reset/password-reset.repository"

export class InMemoryPasswordResetTokenRepository implements PasswordResetTokenRepository {
  readonly tokens: PasswordResetToken[] = []

  async create(data: NewPasswordResetToken) {
    this.tokens.push({ id: crypto.randomUUID(), usedAt: null, ...data })
  }

  async findByHash(tokenHash: string) {
    return this.tokens.find((token) => token.tokenHash === tokenHash) ?? null
  }

  async markUsed(id: string, usedAt: Date) {
    const token = this.tokens.find((item) => item.id === id && item.usedAt === null)
    if (!token) return false
    token.usedAt = usedAt
    return true
  }

  async invalidateForUser(userId: string, at: Date) {
    for (const token of this.tokens) {
      if (token.userId === userId && token.usedAt === null) token.usedAt = at
    }
  }
}
