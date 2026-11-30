import { and, asc, between, count, eq, sql } from "drizzle-orm"
import type { Database } from "../../database/client"
import { isUniqueViolation } from "../../database/errors"
import { goalCompletions, goals, type GoalCompletionRow, type GoalRow } from "../../database/schema"
import type { Completion, Goal, GoalChanges, NewCompletion, NewGoal } from "./goal.entity"
import { CompletionAlreadyExistsError, GoalNameTakenError, type GoalRepository } from "./goal.repository"

// Implementação do GoalRepository com Drizzle e Postgres
export class DrizzleGoalRepository implements GoalRepository {
  constructor(private readonly db: Database) {}

  async listByUser(userId: string): Promise<Goal[]> {
    const rows = await this.db.select().from(goals).where(eq(goals.userId, userId)).orderBy(asc(goals.createdAt), asc(goals.id))
    return rows.map(toGoal)
  }

  async findById(userId: string, goalId: string): Promise<Goal | null> {
    const [row] = await this.db
      .select()
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
      .limit(1)
    return row ? toGoal(row) : null
  }

  async create(data: NewGoal): Promise<Goal> {
    try {
      const [row] = await this.db.insert(goals).values(data).returning()
      return toGoal(row!)
    } catch (error) {
      if (isUniqueViolation(error)) throw new GoalNameTakenError()
      throw error
    }
  }

  async update(userId: string, goalId: string, changes: GoalChanges): Promise<Goal | null> {
    try {
      const [row] = await this.db
        .update(goals)
        .set({ ...changes, updatedAt: sql`now()` })
        .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
        .returning()
      return row ? toGoal(row) : null
    } catch (error) {
      if (isUniqueViolation(error)) throw new GoalNameTakenError()
      throw error
    }
  }

  async delete(userId: string, goalId: string): Promise<boolean> {
    const rows = await this.db
      .delete(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
      .returning({ id: goals.id })
    return rows.length > 0
  }

  async listCompletions(userId: string, fromDay: string, toDay: string): Promise<Completion[]> {
    const rows = await this.db
      .select()
      .from(goalCompletions)
      .where(and(eq(goalCompletions.userId, userId), between(goalCompletions.day, fromDay, toDay)))
      .orderBy(asc(goalCompletions.completedAt))
    return rows.map(toCompletion)
  }

  async countCompletions(goalId: string, fromDay: string, toDay: string): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(goalCompletions)
      .where(and(eq(goalCompletions.goalId, goalId), between(goalCompletions.day, fromDay, toDay)))
    return row?.total ?? 0
  }

  async createCompletion(data: NewCompletion): Promise<Completion> {
    try {
      const [row] = await this.db.insert(goalCompletions).values(data).returning()
      return toCompletion(row!)
    } catch (error) {
      if (isUniqueViolation(error)) throw new CompletionAlreadyExistsError()
      throw error
    }
  }

  async deleteCompletion(userId: string, completionId: string): Promise<boolean> {
    const rows = await this.db
      .delete(goalCompletions)
      .where(and(eq(goalCompletions.id, completionId), eq(goalCompletions.userId, userId)))
      .returning({ id: goalCompletions.id })
    return rows.length > 0
  }
}

function toGoal(row: GoalRow): Goal {
  return { id: row.id, userId: row.userId, name: row.name, target: row.target, createdAt: row.createdAt }
}

function toCompletion(row: GoalCompletionRow): Completion {
  return { id: row.id, goalId: row.goalId, userId: row.userId, day: row.day, completedAt: row.completedAt }
}
