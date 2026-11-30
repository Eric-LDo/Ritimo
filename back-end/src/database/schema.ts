import { sql } from "drizzle-orm"
import { check, date, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core"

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

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Só o hash SHA-256 do token fica no banco; o token puro vai apenas no link do e-mail
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("password_reset_tokens_user_id_idx").on(table.userId)],
)

export const goals = pgTable(
  "goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // Nome normalizado sem acento e sem maiúsculas; o unique por usuário impede "Meditar" e "meditar" ao mesmo tempo
    nameKey: text("name_key").notNull(),
    target: integer("target").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("goals_user_id_name_key_unique").on(table.userId, table.nameKey),
    check("goals_target_range", sql`${table.target} between 1 and 7`),
  ],
)

export const goalCompletions = pgTable(
  "goal_completions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    goalId: uuid("goal_id")
      .notNull()
      .references(() => goals.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Dia do calendário no fuso da aplicação; o unique com a meta garante uma marcação por dia
    day: date("day", { mode: "string" }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("goal_completions_goal_id_day_unique").on(table.goalId, table.day),
    index("goal_completions_user_id_day_idx").on(table.userId, table.day),
  ],
)

export type PasswordResetTokenRow = typeof passwordResetTokens.$inferSelect
export type GoalRow = typeof goals.$inferSelect
export type GoalCompletionRow = typeof goalCompletions.$inferSelect
