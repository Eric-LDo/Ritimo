import { test } from "node:test"
import assert from "node:assert/strict"
import {
  addDays,
  chipState,
  formatWeekRange,
  goalDetail,
  goalMessages,
  goalsSummary,
  groupHistory,
  parseDay,
  parseTarget,
  validateGoal,
  weekProgress,
} from "../app/lib/week.ts"

const at = (day, hour, minute = 0) => {
  const date = parseDay(day)
  date.setHours(hour, minute)
  return date.toISOString()
}

const meditar = { id: "m", name: "Meditar", target: 2 }
const nadar = { id: "n", name: "Nadar", target: 1 }

test("título da semana no mesmo mês e virando o mês", () => {
  assert.equal(formatWeekRange("2026-11-22", "2026-11-28"), "22 a 28 de novembro")
  assert.equal(formatWeekRange("2026-11-29", "2026-12-05"), "29 de novembro a 5 de dezembro")
})

test("addDays atravessa o fim do mês", () => {
  assert.equal(addDays("2026-11-28", 1), "2026-11-29")
  assert.equal(addDays("2026-12-01", -1), "2026-11-30")
})

test("chip: default, today, done e disabled", () => {
  const today = "2026-11-26"
  assert.equal(chipState(meditar, [], today), "default")
  assert.equal(chipState(meditar, [{ id: "1", goalId: "m", completedAt: at(today, 8) }], today), "today")
  assert.equal(chipState(meditar, [{ id: "1", goalId: "m", completedAt: at("2026-11-25", 8) }], today), "default")
  const two = [
    { id: "1", goalId: "m", completedAt: at("2026-11-25", 8) },
    { id: "2", goalId: "m", completedAt: at(today, 8) },
  ]
  assert.equal(chipState(meditar, two, today), "done")
  assert.equal(chipState(meditar, [], today, true), "disabled")
})

test("progresso conta no máximo o alvo de cada meta", () => {
  const completions = [
    { id: "1", goalId: "n", completedAt: at("2026-11-24", 8) },
    { id: "2", goalId: "n", completedAt: at("2026-11-25", 8) },
  ]
  assert.deepEqual(weekProgress([meditar, nadar], completions), { total: 3, done: 1, percent: 33, complete: false })
  assert.equal(weekProgress([], []).percent, 0)
})

test("histórico agrupa por dia com Hoje, Ontem e dia da semana", () => {
  const today = "2026-11-26"
  const groups = groupHistory(
    [
      { id: "a", goalId: "m", completedAt: at("2026-11-24", 9) },
      { id: "b", goalId: "m", completedAt: at(today, 7) },
      { id: "c", goalId: "n", completedAt: at(today, 21) },
      { id: "d", goalId: "n", completedAt: at("2026-11-25", 10) },
    ],
    today,
  )
  assert.deepEqual(groups.map((group) => group.label), ["Hoje", "Ontem", "Terça"])
  assert.deepEqual(groups[0].items.map((item) => item.id), ["c", "b"])
  assert.equal(groups[0].dateLabel, "26 de novembro")
})

test("textos da GoalRow e do resumo", () => {
  assert.equal(goalDetail({ id: "x", name: "X", target: 5 }, 3), "3 de 5 vezes nesta semana")
  assert.equal(goalDetail(nadar, 1), "1 de 1 · semana fechada")
  assert.equal(goalsSummary([meditar, nadar]), "2 metas, 3 vezes por semana no total.")
  assert.equal(goalsSummary([nadar]), "1 meta, 1 vez por semana no total.")
})

test("Stepper aceita só inteiros de 1 a 7", () => {
  assert.equal(parseTarget("3"), 3)
  assert.equal(parseTarget("0"), null)
  assert.equal(parseTarget("8"), null)
  assert.equal(parseTarget(""), null)
  assert.equal(parseTarget("2.5"), null)
})

test("validação do formulário de meta", () => {
  const goals = [meditar, nadar]
  assert.equal(validateGoal("  ", "3", goals).errors.name, goalMessages.nameRequired)
  assert.equal(validateGoal("meditar ", "3", goals).errors.name, goalMessages.nameTaken("Meditar"))
  assert.equal(validateGoal("Meditar", "3", goals, "m").errors.name, undefined)
  assert.equal(validateGoal("Ler", "9", goals).errors.target, goalMessages.targetOutOfRange)
  assert.deepEqual(validateGoal(" Ler ", "4", goals).input, { name: "Ler", target: 4 })
})
