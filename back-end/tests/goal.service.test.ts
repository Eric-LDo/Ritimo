import { beforeEach, describe, expect, test } from "bun:test"
import { GoalService } from "../src/modules/goals/goal.service"
import { AppError } from "../src/shared/errors/app-error"
import { FixedClock } from "./support/fixed-clock"
import { InMemoryGoalRepository } from "./support/in-memory-goal.repository"

const ANA = "11111111-1111-4111-8111-111111111111"
const BRUNO = "22222222-2222-4222-8222-222222222222"

async function errorCodeOf(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (error) {
    if (error instanceof AppError) return error.code
    throw error
  }
  throw new Error("esperava um AppError")
}

describe("GoalService", () => {
  let clock: FixedClock
  let goals: InMemoryGoalRepository
  let service: GoalService

  beforeEach(() => {
    clock = new FixedClock("2026-11-26T15:00:00.000Z")
    goals = new InMemoryGoalRepository()
    service = new GoalService(goals, clock, "America/Sao_Paulo")
  })

  test("a semana traz o dia de hoje do servidor e os limites de domingo a sábado", async () => {
    const week = await service.getWeek(ANA)
    expect(week).toEqual({ start: "2026-11-22", end: "2026-11-28", today: "2026-11-26", goals: [], completions: [] })
  })

  test("cadastra com o nome limpo e recusa nome repetido sem olhar acento nem maiúscula", async () => {
    const goal = await service.create(ANA, { name: "  Ler   livro ", target: 3 })
    expect(goal).toMatchObject({ name: "Ler livro", target: 3 })
    expect(await errorCodeOf(() => service.create(ANA, { name: "LÊR LIVRO", target: 2 }))).toBe("goal_name_taken")
  })

  test("o mesmo nome pode existir para usuários diferentes", async () => {
    await service.create(ANA, { name: "Meditar", target: 5 })
    expect(await service.create(BRUNO, { name: "Meditar", target: 5 })).toMatchObject({ name: "Meditar" })
  })

  test("recusa quantidade fora de 1 a 7 e nome vazio", async () => {
    expect(await errorCodeOf(() => service.create(ANA, { name: "Nadar", target: 0 }))).toBe("bad_request")
    expect(await errorCodeOf(() => service.create(ANA, { name: "Nadar", target: 8 }))).toBe("bad_request")
    expect(await errorCodeOf(() => service.create(ANA, { name: "   ", target: 3 }))).toBe("bad_request")
  })

  test("marca uma vez por dia e libera de novo no dia seguinte", async () => {
    const goal = await service.create(ANA, { name: "Meditar", target: 5 })
    await service.complete(ANA, goal.id)
    expect(await errorCodeOf(() => service.complete(ANA, goal.id))).toBe("goal_already_done_today")

    clock.set("2026-11-27T15:00:00.000Z")
    await service.complete(ANA, goal.id)
    expect((await service.getWeek(ANA)).completions).toHaveLength(2)
  })

  test("recusa marcar depois de bater a meta da semana", async () => {
    const goal = await service.create(ANA, { name: "Ligar para a vó", target: 1 })
    await service.complete(ANA, goal.id)
    clock.set("2026-11-27T15:00:00.000Z")
    expect(await errorCodeOf(() => service.complete(ANA, goal.id))).toBe("goal_already_done")
  })

  test("a semana nova começa no domingo e não conta o que foi marcado na anterior", async () => {
    const goal = await service.create(ANA, { name: "Ligar para a vó", target: 1 })
    await service.complete(ANA, goal.id)

    clock.set("2026-11-29T15:00:00.000Z")
    const week = await service.getWeek(ANA)
    expect(week.start).toBe("2026-11-29")
    expect(week.completions).toHaveLength(0)
    await service.complete(ANA, goal.id)
  })

  test("editar para menos do que já foi feito é permitido e só fecha a semana", async () => {
    const goal = await service.create(ANA, { name: "Nadar", target: 3 })
    await service.complete(ANA, goal.id)
    clock.set("2026-11-27T15:00:00.000Z")
    await service.complete(ANA, goal.id)

    expect(await service.update(ANA, goal.id, { target: 1 })).toMatchObject({ target: 1 })
    clock.set("2026-11-28T15:00:00.000Z")
    expect(await errorCodeOf(() => service.complete(ANA, goal.id))).toBe("goal_already_done")
  })

  test("editar para um nome já usado responde goal_name_taken; o próprio nome é aceito", async () => {
    const meditar = await service.create(ANA, { name: "Meditar", target: 5 })
    await service.create(ANA, { name: "Nadar", target: 2 })
    expect(await errorCodeOf(() => service.update(ANA, meditar.id, { name: "nadar" }))).toBe("goal_name_taken")
    expect(await service.update(ANA, meditar.id, { name: "meditar" })).toMatchObject({ name: "meditar" })
  })

  test("excluir a meta tira as marcações dela da semana", async () => {
    const goal = await service.create(ANA, { name: "Meditar", target: 5 })
    await service.complete(ANA, goal.id)
    await service.delete(ANA, goal.id)
    expect(await service.getWeek(ANA)).toMatchObject({ goals: [], completions: [] })
  })

  test("desfazer remove a marcação e libera marcar de novo no mesmo dia", async () => {
    const goal = await service.create(ANA, { name: "Meditar", target: 5 })
    const completion = await service.complete(ANA, goal.id)
    await service.undo(ANA, completion.id)
    expect(await service.complete(ANA, goal.id)).toMatchObject({ goalId: goal.id })
  })

  test("um usuário não alcança a meta nem a marcação de outro", async () => {
    const goal = await service.create(ANA, { name: "Meditar", target: 5 })
    const completion = await service.complete(ANA, goal.id)

    expect(await errorCodeOf(() => service.complete(BRUNO, goal.id))).toBe("goal_not_found")
    expect(await errorCodeOf(() => service.update(BRUNO, goal.id, { target: 2 }))).toBe("goal_not_found")
    expect(await errorCodeOf(() => service.delete(BRUNO, goal.id))).toBe("goal_not_found")
    expect(await errorCodeOf(() => service.undo(BRUNO, completion.id))).toBe("completion_not_found")
  })
})
