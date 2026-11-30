import { eq, sql } from "drizzle-orm"
import type { Database } from "../../database/client"
import { isUniqueViolation } from "../../database/errors"
import { users, type UserRow } from "../../database/schema"
import type { NewUser, User } from "./user.entity"
import { EmailAlreadyInUseError, type UserRepository } from "./user.repository"

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(email: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email)).limit(1)
    return row ? toUser(row) : null
  }

  async findById(id: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id)).limit(1)
    return row ? toUser(row) : null
  }

  
  async create(data: NewUser): Promise<User> {
    try {
      const [row] = await this.db.insert(users).values(data).returning()
      return toUser(row!)
    } catch (error) {
      if (isUniqueViolation(error)) throw new EmailAlreadyInUseError()
      throw error
    }
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.googleId, googleId)).limit(1)
    return row ? toUser(row) : null
  }

  async linkGoogleAccount(userId: string, googleId: string): Promise<User> {
    const [row] = await this.db
      .update(users)
      .set({ googleId, updatedAt: sql`now()` })
      .where(eq(users.id, userId))
      .returning()
    return toUser(row!)
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.db
      .update(users)
      .set({ passwordHash, tokenVersion: sql`${users.tokenVersion} + 1`, updatedAt: sql`now()` })
      .where(eq(users.id, userId))
  }
}


function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    googleId: row.googleId,
    tokenVersion: row.tokenVersion,
    createdAt: row.createdAt,
  }
}
