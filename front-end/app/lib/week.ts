// Regras puras da semana: progresso, estado das chips, histórico e validação das metas. Sem React para poder testar com node --test
import type { Completion, Goal, GoalInput } from "../types/goals"

export const MIN_TARGET = 1
export const MAX_TARGET = 7
export const MAX_NAME_LENGTH = 60

export const goalMessages = {
  nameRequired: "Dê um nome para a meta.",
  nameTaken: (name: string) => `Você já tem a meta "${name}". Use outro nome.`,
  targetOutOfRange: `Escolha de ${MIN_TARGET} a ${MAX_TARGET} vezes.`,
  targetHint: `De ${MIN_TARGET} a ${MAX_TARGET} vezes por semana.`,
  targetHintOne: "Uma vez já conta.",
  saveFailed: "Não deu pra salvar a meta. Confira a conexão e tente de novo.",
}

export type ChipState = "default" | "today" | "done" | "disabled"

export type HistoryGroup = {
  key: string
  label: string
  dateLabel: string
  items: Completion[]
}

const weekdays = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" })
const hourMinute = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" })

export function parseDay(key: string) {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(year, month - 1, day)
}

export function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

export function addDays(key: string, amount: number) {
  const date = parseDay(key)
  date.setDate(date.getDate() + amount)
  return dayKey(date)
}

export function formatWeekRange(start: string, end: string) {
  const first = parseDay(start)
  const last = parseDay(end)
  if (first.getMonth() === last.getMonth()) return `${first.getDate()} a ${dayMonth.format(last)}`
  return `${dayMonth.format(first)} a ${dayMonth.format(last)}`
}

export function formatDayMonth(key: string) {
  return dayMonth.format(parseDay(key))
}

export function formatTime(iso: string) {
  return hourMinute.format(new Date(iso))
}

export function countByGoal(completions: Completion[]) {
  const counts = new Map<string, number>()
  for (const { goalId } of completions) counts.set(goalId, (counts.get(goalId) ?? 0) + 1)
  return counts
}

// Estado da chip: fechada quando bateu a meta, mesmo sem conexão, e travada até meia-noite quando já foi marcada hoje
export function chipState(goal: Goal, completions: Completion[], today: string, offline = false): ChipState {
  const own = completions.filter((item) => item.goalId === goal.id)
  if (own.length >= goal.target) return "done"
  if (offline) return "disabled"
  if (own.some((item) => dayKey(new Date(item.completedAt)) === today)) return "today"
  return "default"
}

export function weekProgress(goals: Goal[], completions: Completion[]) {
  const counts = countByGoal(completions)
  const total = goals.reduce((sum, goal) => sum + goal.target, 0)
  const done = goals.reduce((sum, goal) => sum + Math.min(counts.get(goal.id) ?? 0, goal.target), 0)
  const percent = total ? Math.round((done / total) * 100) : 0
  return { total, done, percent, complete: total > 0 && done >= total }
}

export function groupHistory(completions: Completion[], today: string): HistoryGroup[] {
  const yesterday = addDays(today, -1)
  const groups = new Map<string, Completion[]>()
  const sorted = [...completions].sort((a, b) => b.completedAt.localeCompare(a.completedAt))

  for (const item of sorted) {
    const key = dayKey(new Date(item.completedAt))
    groups.set(key, [...(groups.get(key) ?? []), item])
  }

  return [...groups].map(([key, items]) => ({
    key,
    label: key === today ? "Hoje" : key === yesterday ? "Ontem" : weekdays[parseDay(key).getDay()],
    dateLabel: formatDayMonth(key),
    items,
  }))
}

export function goalDetail(goal: Goal, count: number) {
  if (count >= goal.target) return `${count} de ${goal.target} · semana fechada`
  return `${count} de ${goal.target} ${goal.target === 1 ? "vez" : "vezes"} nesta semana`
}

export function goalsSummary(goals: Goal[]) {
  const total = goals.reduce((sum, goal) => sum + goal.target, 0)
  const metas = goals.length === 1 ? "1 meta" : `${goals.length} metas`
  const vezes = total === 1 ? "1 vez" : `${total} vezes`
  return `${metas}, ${vezes} por semana no total.`
}

export function sameName(a: string, b: string) {
  const normalize = (value: string) => value.trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Diacritic}/gu, "")
  return normalize(a) === normalize(b)
}

export function parseTarget(value: string) {
  if (!/^\d+$/.test(value.trim())) return null
  const target = Number(value)
  return target >= MIN_TARGET && target <= MAX_TARGET ? target : null
}

export function validateGoal(name: string, targetText: string, goals: Goal[], editingId?: string) {
  const errors: { name?: string; target?: string } = {}
  const trimmed = name.trim()
  const duplicate = goals.find((goal) => goal.id !== editingId && sameName(goal.name, trimmed))

  if (!trimmed) errors.name = goalMessages.nameRequired
  else if (duplicate) errors.name = goalMessages.nameTaken(duplicate.name)

  const target = parseTarget(targetText)
  if (target === null) errors.target = goalMessages.targetOutOfRange

  const input: GoalInput | null = errors.name || errors.target || target === null ? null : { name: trimmed, target }
  return { errors, input }
}
