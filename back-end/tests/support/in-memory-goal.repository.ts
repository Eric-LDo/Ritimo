import type { Completion, Goal, GoalChanges, NewCompletion, NewGoal } from "../../src/modules/goals/goal.entity"
import { CompletionAlreadyExistsError, GoalNameTakenError, type GoalRepository } from "../../src/modules/goals/goal.repository"

type StoredGoal = Goal & { nameKey: string }

export class InMemoryGoalRepository implements GoalRepository {
  readonly goals: StoredGoal[] = []
  readonly completions: Completion[] = []

  private assertNameFree(userId: string, nameKey: string, ignoreId?: string) {
    if (this.goals.some((goal) => goal.userId === userId && goal.nameKey === nameKey && goal.id !== ignoreId)) {
      throw new GoalNameTakenError()
    }
  }

  async listByUser(userId: string) {
    return this.goals.filter((goal) => goal.userId === userId).map(strip)
  }

  async findById(userId: string, goalId: string) {
    const goal = this.goals.find((item) => item.id === goalId && item.userId === userId)
    return goal ? strip(goal) : null
  }

  async create(data: NewGoal) {
    this.assertNameFree(data.userId, data.nameKey)
    const goal: StoredGoal = { id: crypto.randomUUID(), createdAt: new Date(), ...data }
    this.goals.push(goal)
    return strip(goal)
  }

  async update(userId: string, goalId: string, changes: GoalChanges) {
    const goal = this.goals.find((item) => item.id === goalId && item.userId === userId)
    if (!goal) return null
    if (changes.nameKey !== undefined) this.assertNameFree(userId, changes.nameKey, goalId)
    Object.assign(goal, changes)
    return strip(goal)
  }

  async delete(userId: string, goalId: string) {
    const index = this.goals.findIndex((item) => item.id === goalId && item.userId === userId)
    if (index === -1) return false
    this.goals.splice(index, 1)
    for (let i = this.completions.length - 1; i >= 0; i -= 1) {
      if (this.completions[i]!.goalId === goalId) this.completions.splice(i, 1)
    }
    return true
  }

  async listCompletions(userId: string, fromDay: string, toDay: string) {
    return this.completions.filter((item) => item.userId === userId && item.day >= fromDay && item.day <= toDay)
  }

  async countCompletions(goalId: string, fromDay: string, toDay: string) {
    return this.completions.filter((item) => item.goalId === goalId && item.day >= fromDay && item.day <= toDay).length
  }

  async createCompletion(data: NewCompletion) {
    if (this.completions.some((item) => item.goalId === data.goalId && item.day === data.day)) {
      throw new CompletionAlreadyExistsError()
    }
    const completion: Completion = { id: crypto.randomUUID(), ...data }
    this.completions.push(completion)
    return completion
  }

  async deleteCompletion(userId: string, completionId: string) {
    const index = this.completions.findIndex((item) => item.id === completionId && item.userId === userId)
    if (index === -1) return false
    this.completions.splice(index, 1)
    return true
  }
}

function strip({ nameKey: _nameKey, ...goal }: StoredGoal): Goal {
  return goal
}
