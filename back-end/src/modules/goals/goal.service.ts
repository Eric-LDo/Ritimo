import { AppError, badRequest, conflict } from "../../shared/errors/app-error"
import type { Clock } from "../../shared/clock"
import { dayIn, weekOf } from "../../shared/time/week"
import {
  toPublicCompletion,
  toPublicGoal,
  type GoalChanges,
  type PublicCompletion,
  type PublicGoal,
  type WeekView,
} from "./goal.entity"
import { goalNameKey, MAX_GOAL_NAME_LENGTH } from "./goal-name"
import { CompletionAlreadyExistsError, GoalNameTakenError, type GoalRepository } from "./goal.repository"

export const MIN_TARGET = 1
export const MAX_TARGET = 7

export type GoalInput = {
  name: string
  target: number
}

// Regras das metas semanais: semana de domingo a sábado no fuso da aplicação, uma marcação por dia e no máximo o alvo da semana
export class GoalService {
  constructor(
    private readonly goals: GoalRepository,
    private readonly clock: Clock,
    private readonly timeZone: string,
  ) {}

  private currentWeek() {
    const today = dayIn(this.clock.now(), this.timeZone)
    return { today, ...weekOf(today) }
  }

  async getWeek(userId: string): Promise<WeekView> {
    const { today, start, end } = this.currentWeek()
    const [goals, completions] = await Promise.all([this.goals.listByUser(userId), this.goals.listCompletions(userId, start, end)])
    return {
      start,
      end,
      today,
      goals: goals.map(toPublicGoal),
      completions: completions.map(toPublicCompletion),
    }
  }

  async create(userId: string, input: GoalInput): Promise<PublicGoal> {
    const name = validateName(input.name)
    const target = validateTarget(input.target)

    try {
      const goal = await this.goals.create({ userId, name, nameKey: goalNameKey(name), target })
      return toPublicGoal(goal)
    } catch (error) {
      if (error instanceof GoalNameTakenError) throw goalNameTaken()
      throw error
    }
  }

  // Muda nome e/ou quantidade. Reduzir abaixo do que já foi marcado é permitido: a meta só fica fechada até domingo
  async update(userId: string, goalId: string, input: Partial<GoalInput>): Promise<PublicGoal> {
    if (input.name === undefined && input.target === undefined) {
      throw badRequest("send name or target", { fields: ["name", "target"] })
    }

    const changes: GoalChanges = {}
    if (input.name !== undefined) {
      changes.name = validateName(input.name)
      changes.nameKey = goalNameKey(changes.name)
    }
    if (input.target !== undefined) changes.target = validateTarget(input.target)

    try {
      const goal = await this.goals.update(userId, goalId, changes)
      if (!goal) throw goalNotFound()
      return toPublicGoal(goal)
    } catch (error) {
      if (error instanceof GoalNameTakenError) throw goalNameTaken()
      throw error
    }
  }

  async delete(userId: string, goalId: string): Promise<void> {
    const deleted = await this.goals.delete(userId, goalId)
    if (!deleted) throw goalNotFound()
  }

  // Marca a meta hoje. Recusa com 409 quando a semana já fechou ou quando já foi marcada hoje
  async complete(userId: string, goalId: string): Promise<PublicCompletion> {
    const goal = await this.goals.findById(userId, goalId)
    if (!goal) throw goalNotFound()

    const { today, start, end } = this.currentWeek()
    const done = await this.goals.countCompletions(goal.id, start, end)
    if (done >= goal.target) {
      throw conflict("goal already reached its weekly target", "goal_already_done", { done, target: goal.target })
    }

    try {
      const completion = await this.goals.createCompletion({ goalId: goal.id, userId, day: today, completedAt: this.clock.now() })
      return toPublicCompletion(completion)
    } catch (error) {
      if (error instanceof CompletionAlreadyExistsError) {
        throw conflict("goal already completed today", "goal_already_done_today")
      }
      throw error
    }
  }

  async undo(userId: string, completionId: string): Promise<void> {
    const deleted = await this.goals.deleteCompletion(userId, completionId)
    if (!deleted) throw new AppError("completion_not_found", "completion not found", 404)
  }
}

function validateName(value: string): string {
  const name = value.trim().replace(/\s+/g, " ")
  if (!name || name.length > MAX_GOAL_NAME_LENGTH) {
    throw badRequest(`name must have 1 to ${MAX_GOAL_NAME_LENGTH} characters`, { fields: ["name"] })
  }
  return name
}

function validateTarget(value: number): number {
  if (!Number.isInteger(value) || value < MIN_TARGET || value > MAX_TARGET) {
    throw badRequest(`target must be an integer from ${MIN_TARGET} to ${MAX_TARGET}`, { fields: ["target"] })
  }
  return value
}

function goalNameTaken() {
  return conflict("a goal with this name already exists", "goal_name_taken", { fields: ["name"] })
}

function goalNotFound() {
  return new AppError("goal_not_found", "goal not found", 404)
}
