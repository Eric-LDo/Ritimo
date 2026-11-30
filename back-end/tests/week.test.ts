import { describe, expect, test } from "bun:test"
import { addDays, dayIn, isValidTimeZone, weekOf } from "../src/shared/time/week"

describe("semana de metas", () => {
  test("o dia depende do fuso: 01:00 UTC ainda é o dia anterior em São Paulo", () => {
    const date = new Date("2026-11-27T01:00:00.000Z")
    expect(dayIn(date, "America/Sao_Paulo")).toBe("2026-11-26")
    expect(dayIn(date, "UTC")).toBe("2026-11-27")
  })

  test("a semana vai de domingo a sábado", () => {
    expect(weekOf("2026-11-26")).toEqual({ start: "2026-11-22", end: "2026-11-28" })
    expect(weekOf("2026-11-22")).toEqual({ start: "2026-11-22", end: "2026-11-28" })
    expect(weekOf("2026-11-28")).toEqual({ start: "2026-11-22", end: "2026-11-28" })
    expect(weekOf("2026-12-01")).toEqual({ start: "2026-11-29", end: "2026-12-05" })
  })

  test("soma dias atravessando mês e ano", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01")
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31")
  })

  test("valida nomes de fuso", () => {
    expect(isValidTimeZone("America/Sao_Paulo")).toBe(true)
    expect(isValidTimeZone("Lugar/Nenhum")).toBe(false)
  })
})
