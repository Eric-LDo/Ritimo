export type Goal = {
  id: string
  userId: string
  name: string
  target: number
  createdAt: Date
}

export type Completion = {
  id: string
  goalId: string
  userId: string
  day: string
  completedAt: Date
}

export type NewGoal = {
  userId: string
  name: string
  nameKey: string
  target: number
}

export type GoalChanges = {
  name?: string
  nameKey?: string
  target?: number
}

export type NewCompletion = {
  goalId: string
  userId: string
  day: string
  completedAt: Date
}

export type PublicGoal = {
  id: string
  name: string
  target: number
}

export type PublicCompletion = {
  id: string
  goalId: string
  completedAt: string
}

// Formato da semana que o front recebe: o today vem do servidor para o front não depender do relógio do aparelho
export type WeekView = {
  start: string
  end: string
  today: string
  goals: PublicGoal[]
  completions: PublicCompletion[]
}

export function toPublicGoal(goal: Goal): PublicGoal {
  return { id: goal.id, name: goal.name, target: goal.target }
}

export function toPublicCompletion(completion: Completion): PublicCompletion {
  return { id: completion.id, goalId: completion.goalId, completedAt: completion.completedAt.toISOString() }
}
