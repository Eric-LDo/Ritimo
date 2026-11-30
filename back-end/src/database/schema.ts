import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // Fica vazio para quem entrou só pelo Google, que não tem senha
  passwordHash: text("password_hash"),
  // Id da conta Google; unique para uma conta Google nunca ficar ligada a dois usuários
  googleId: text("google_id").unique(),
  tokenVersion: integer("token_version").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export type UserRow = typeof users.$inferSelect
