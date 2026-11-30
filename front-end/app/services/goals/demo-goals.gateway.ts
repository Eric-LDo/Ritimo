import type { Completion, Goal, GoalInput, Week } from "@/app/types/goals"
import { ApiError } from "@/app/lib/auth-helpers"
import { addDays, dayKey, parseDay, sameName } from "@/app/lib/week"
import { goalErrorCodes, type GoalsGateway } from "./goals.gateway"

// Cenários do protótipo escolhidos por ?demo= na URL, para revisar cada estado do Figma sem back-end de metas
export type DemoScenario =
  | "default"
  | "loading"
  | "error"
  | "empty"
  | "nothing"
  | "completed"
  | "single"
  | "many"
  | "offline"
  | "save-error"
  | "delete-error"
  | "complete-error"

const DELAY_MS = 600

const figmaGoals: Goal[] = [
  { id: "meditar", name: "Meditar", target: 5 },
  { id: "exercicio", name: "Praticar exercício", target: 4 },
  { id: "ler", name: "Ler 20 páginas do livro do clube de leitura", target: 3 },
  { id: "acordar", name: "Acordar às 6h", target: 7 },
  { id: "agua", name: "Beber 2 litros de água", target: 7 },
  { id: "nadar", name: "Nadar", target: 2 },
  { id: "ingles", name: "Estudar inglês", target: 3 },
  { id: "vo", name: "Ligar para a vó", target: 1 },
]

const extraGoals: Goal[] = [
  { id: "caminhar", name: "Caminhar 30 minutos", target: 5 },
  { id: "vitaminas", name: "Tomar vitaminas", target: 7 },
  { id: "diario", name: "Escrever no diário", target: 3 },
  { id: "casa", name: "Arrumar a casa", target: 2 },
  { id: "celular", name: "Desligar o celular às 22h", target: 7 },
]

const figmaHistory: [string, number, number, number][] = [
  ["agua", 0, 21, 40], ["meditar", 0, 19, 5], ["ler", 0, 12, 30], ["exercicio", 0, 7, 15], ["acordar", 0, 6, 2],
  ["vo", 1, 20, 11], ["agua", 1, 18, 47], ["ingles", 1, 14, 0], ["acordar", 1, 6, 10],
  ["nadar", 2, 19, 30], ["agua", 2, 18, 20], ["meditar", 2, 8, 0], ["acordar", 2, 6, 5],
  ["agua", 3, 20, 2], ["ingles", 3, 15, 40], ["exercicio", 3, 7, 30], ["acordar", 3, 6, 0],
  ["agua", 4, 17, 15], ["meditar", 4, 9, 20],
]

function at(day: string, hour: number, minute: number) {
  const date = parseDay(day)
  date.setHours(hour, minute)
  const now = new Date()
  if (date > now) return new Date(Math.max(parseDay(day).getTime(), now.getTime() - (60 - minute) * 60_000)).toISOString()
  return date.toISOString()
}

function currentWeek() {
  const today = dayKey(new Date())
  const elapsed = parseDay(today).getDay() + 1
  const start = addDays(today, -(elapsed - 1))
  return { today, start, end: addDays(start, 6), elapsed }
}

function dayBack(today: string, daysAgo: number, elapsed: number) {
  return addDays(today, -(daysAgo % elapsed))
}

function spread(goal: Goal, count: number, today: string, elapsed: number, index: number): Completion[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${goal.id}-${i}`,
    goalId: goal.id,
    completedAt: at(dayBack(today, i, elapsed), 6 + ((index * 3 + i * 5) % 15), (index * 11 + i * 7) % 60),
  }))
}

function buildWeek(scenario: DemoScenario): Week {
  const { today, start, end, elapsed } = currentWeek()
  const base = { start, end, today }

  if (scenario === "empty") return { ...base, goals: [], completions: [] }
  if (scenario === "nothing") return { ...base, goals: [...figmaGoals], completions: [] }

  if (scenario === "single") {
    const goal = figmaGoals[0]
    return { ...base, goals: [goal], completions: [{ id: "meditar-0", goalId: goal.id, completedAt: at(today, 7, 40) }] }
  }

  if (scenario === "completed") {
    return { ...base, goals: [...figmaGoals], completions: figmaGoals.flatMap((goal, i) => spread(goal, goal.target, today, elapsed, i)) }
  }

  const goals = scenario === "many" ? [...figmaGoals, ...extraGoals] : [...figmaGoals]
  const completions = figmaHistory.map(([goalId, daysAgo, hour, minute], i) => ({
    id: `demo-${i}`,
    goalId,
    completedAt: at(dayBack(today, daysAgo, elapsed), hour, minute),
  }))
  if (scenario === "many") extraGoals.forEach((goal, i) => completions.push(...spread(goal, [2, 4, 1, 1, 3][i], today, elapsed, i)))

  return { ...base, goals, completions }
}

export function readDemoScenario(): DemoScenario {
  if (typeof window === "undefined") return "default"
  const value = new URLSearchParams(window.location.search).get("demo")
  const known: DemoScenario[] = ["loading", "error", "empty", "nothing", "completed", "single", "many", "offline", "save-error", "delete-error", "complete-error"]
  return known.includes(value as DemoScenario) ? (value as DemoScenario) : "default"
}

function wait() {
  return new Promise((resolve) => setTimeout(resolve, DELAY_MS))
}

function failure() {
  return new ApiError(503, "DEMO_FAILURE", "Falha simulada")
}

// GoalsGateway em memória para o protótipo; aplica as mesmas regras que o back vai validar
export class DemoGoalsGateway implements GoalsGateway {
  private week: Week | null = null
  private scenario: DemoScenario = "default"

  private data() {
    if (!this.week) {
      this.scenario = readDemoScenario()
      this.week = buildWeek(this.scenario)
    }
    return this.week
  }

  async getCurrentUser() {
    return { name: "Maria Alves" }
  }

  async getWeek() {
    const week = this.data()
    if (this.scenario === "loading") return new Promise<Week>(() => {})
    await wait()
    if (this.scenario === "error") throw failure()
    return structuredClone(week)
  }

  async createGoal(input: GoalInput) {
    const week = this.data()
    await wait()
    if (this.scenario === "save-error") throw failure()
    if (week.goals.some((goal) => sameName(goal.name, input.name))) throw new ApiError(409, goalErrorCodes.nameTaken)
    const goal = { id: crypto.randomUUID(), ...input }
    week.goals.push(goal)
    return { ...goal }
  }

  async updateGoal(id: string, input: GoalInput) {
    const week = this.data()
    await wait()
    if (this.scenario === "save-error") throw failure()
    if (week.goals.some((goal) => goal.id !== id && sameName(goal.name, input.name))) throw new ApiError(409, goalErrorCodes.nameTaken)
    const goal = week.goals.find((item) => item.id === id)
    if (!goal) throw new ApiError(404, "GOAL_NOT_FOUND")
    Object.assign(goal, input)
    return { ...goal }
  }

  async deleteGoal(id: string) {
    const week = this.data()
    await wait()
    if (this.scenario === "delete-error") throw failure()
    week.goals = week.goals.filter((goal) => goal.id !== id)
    week.completions = week.completions.filter((item) => item.goalId !== id)
  }

  async complete(goalId: string) {
    const week = this.data()
    await wait()
    if (this.scenario === "complete-error") throw failure()
    const goal = week.goals.find((item) => item.id === goalId)
    if (!goal) throw new ApiError(404, "GOAL_NOT_FOUND")
    const own = week.completions.filter((item) => item.goalId === goalId)
    if (own.length >= goal.target) throw new ApiError(409, goalErrorCodes.alreadyDone)
    if (own.some((item) => dayKey(new Date(item.completedAt)) === week.today)) throw new ApiError(409, goalErrorCodes.alreadyToday)
    const now = new Date()
    const completion = { id: crypto.randomUUID(), goalId, completedAt: at(week.today, now.getHours(), now.getMinutes()) }
    week.completions.push(completion)
    return { ...completion }
  }

  async undo(completionId: string) {
    const week = this.data()
    await wait()
    if (this.scenario === "complete-error") throw failure()
    week.completions = week.completions.filter((item) => item.id !== completionId)
  }
}
