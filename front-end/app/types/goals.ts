// Contratos das metas da semana trocados com a API; datas de dia no formato AAAA-MM-DD e horários em ISO
export type Goal = {
  id: string
  name: string
  target: number
}

export type Completion = {
  id: string
  goalId: string
  completedAt: string
}

// Semana devolvida pelo servidor: o "today" vem dele para o front não depender do relógio do aparelho
export type Week = {
  start: string
  end: string
  today: string
  goals: Goal[]
  completions: Completion[]
}

export type GoalInput = {
  name: string
  target: number
}

export type CurrentUser = {
  name: string
}
