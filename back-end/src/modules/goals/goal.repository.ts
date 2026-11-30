import type { Completion, Goal, GoalChanges, NewCompletion, NewGoal } from "./goal.entity"

// Contrato de acesso às metas e marcações. Toda busca recebe o userId, assim um usuário nunca alcança a meta de outro
export interface GoalRepository {
  listByUser(userId: string): Promise<Goal[]>
  findById(userId: string, goalId: string): Promise<Goal | null>
  create(data: NewGoal): Promise<Goal>
  update(userId: string, goalId: string, changes: GoalChanges): Promise<Goal | null>
  delete(userId: string, goalId: string): Promise<boolean>
  listCompletions(userId: string, fromDay: string, toDay: string): Promise<Completion[]>
  countCompletions(goalId: string, fromDay: string, toDay: string): Promise<number>
  createCompletion(data: NewCompletion): Promise<Completion>
  deleteCompletion(userId: string, completionId: string): Promise<boolean>
}

export class GoalNameTakenError extends Error {
  constructor() {
    super("goal name already in use")
    this.name = "GoalNameTakenError"
  }
}

export class CompletionAlreadyExistsError extends Error {
  constructor() {
    super("goal already completed on this day")
    this.name = "CompletionAlreadyExistsError"
  }
}
