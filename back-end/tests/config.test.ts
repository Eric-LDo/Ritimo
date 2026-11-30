import { describe, expect, test } from "bun:test"
import { loadConfig, parseDuration } from "../src/config/env"

describe("config", () => {
  test("exige DATABASE_URL e JWT_SECRET", () => {
    expect(() => loadConfig({ JWT_SECRET: "x" })).toThrow("DATABASE_URL")
    expect(() => loadConfig({ DATABASE_URL: "postgres://x" })).toThrow("JWT_SECRET")
  })

  test("usa os padrões de porta, TTLs e CORS", () => {
    const config = loadConfig({ DATABASE_URL: "postgres://x", JWT_SECRET: "x" })
    expect(config.port).toBe(3333)
    expect(config.jwtAccessTtlSeconds).toBe(900)
    expect(config.jwtRefreshTtlSeconds).toBe(604800)
    expect(config.corsAllowedOrigins).toEqual(["http://localhost:3000"])
  })

  test("usa o fuso de São Paulo e 30 minutos para o link de recuperação por padrão", () => {
    const config = loadConfig({ DATABASE_URL: "postgres://x", JWT_SECRET: "x" })
    expect(config.timeZone).toBe("America/Sao_Paulo")
    expect(config.passwordResetTtlSeconds).toBe(1800)
  })

  test("recusa fuso horário inválido", () => {
    expect(() => loadConfig({ DATABASE_URL: "postgres://x", JWT_SECRET: "x", APP_TIME_ZONE: "Lugar/Nenhum" })).toThrow("fuso")
  })

  test("converte durações", () => {
    expect(parseDuration("30s")).toBe(30)
    expect(parseDuration("15m")).toBe(900)
    expect(parseDuration("12h")).toBe(43200)
    expect(parseDuration("7d")).toBe(604800)
    expect(parseDuration("900")).toBe(900)
    expect(() => parseDuration("quinze")).toThrow()
  })
})
