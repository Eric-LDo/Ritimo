export type PasswordResetToken = {
  id: string
  userId: string
  tokenHash: string
  expiresAt: Date
  usedAt: Date | null
}

export type NewPasswordResetToken = {
  userId: string
  tokenHash: string
  expiresAt: Date
}

// Contrato dos tokens de recuperação de senha; o service só conhece esta interface
export interface PasswordResetTokenRepository {
  create(data: NewPasswordResetToken): Promise<void>
  findByHash(tokenHash: string): Promise<PasswordResetToken | null>
  markUsed(id: string, usedAt: Date): Promise<boolean>
  invalidateForUser(userId: string, at: Date): Promise<void>
}
