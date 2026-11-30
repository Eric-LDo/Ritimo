import { and, eq, isNull } from "drizzle-orm"
import type { Database } from "../../../database/client"
import { passwordResetTokens, type PasswordResetTokenRow } from "../../../database/schema"
import type { NewPasswordResetToken, PasswordResetToken, PasswordResetTokenRepository } from "./password-reset.repository"

export class DrizzlePasswordResetTokenRepository implements PasswordResetTokenRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewPasswordResetToken): Promise<void> {
    await this.db.insert(passwordResetTokens).values(data)
  }

  async findByHash(tokenHash: string): Promise<PasswordResetToken | null> {
    const [row] = await this.db.select().from(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash)).limit(1)
    return row ? toToken(row) : null
  }

  // Marca como usado só se ainda não foi; dois envios ao mesmo tempo não conseguem usar o mesmo link
  async markUsed(id: string, usedAt: Date): Promise<boolean> {
    const rows = await this.db
      .update(passwordResetTokens)
      .set({ usedAt })
      .where(and(eq(passwordResetTokens.id, id), isNull(passwordResetTokens.usedAt)))
      .returning({ id: passwordResetTokens.id })
    return rows.length > 0
  }

  async invalidateForUser(userId: string, at: Date): Promise<void> {
    await this.db
      .update(passwordResetTokens)
      .set({ usedAt: at })
      .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)))
  }
}

function toToken(row: PasswordResetTokenRow): PasswordResetToken {
  return { id: row.id, userId: row.userId, tokenHash: row.tokenHash, expiresAt: row.expiresAt, usedAt: row.usedAt }
}
