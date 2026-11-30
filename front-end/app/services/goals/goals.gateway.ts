import type { Completion, CurrentUser, Goal, GoalInput, Week } from "@/app/types/goals"

// Contrato da fonte de dados das metas. As telas e o store dependem desta interface, não da API nem do demo, como os repositórios do back
export interface GoalsGateway {
  getCurrentUser(): Promise<CurrentUser>
  getWeek(): Promise<Week>
  createGoal(input: GoalInput): Promise<Goal>
  updateGoal(id: string, input: GoalInput): Promise<Goal>
  deleteGoal(id: string): Promise<void>
  complete(goalId: string): Promise<Completion>
  undo(completionId: string): Promise<void>
}

// Códigos de erro que as telas tratam de forma específica; o resto vira a mensagem genérica de falha
export const goalErrorCodes = {
  offline: "OFFLINE",
  nameTaken: "goal_name_taken",
  alreadyDone: "goal_already_done",
  alreadyToday: "goal_already_done_today",
} as const
