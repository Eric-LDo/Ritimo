import { isValidTimeZone } from "../shared/time/week"

export type AppConfig = {
  nodeEnv: "development" | "test" | "production"
  port: number
  databaseUrl: string
  jwtSecret: string
  jwtAccessTtlSeconds: number
  jwtRefreshTtlSeconds: number
  corsAllowedOrigins: string[]
  logLevel: LogLevel
  googleClientId?: string
  googleClientSecret?: string
  googleRedirectUri: string
  frontendUrl: string
  timeZone: string
  passwordResetTtlSeconds: number
}

export type LogLevel = "debug" | "info" | "warn" | "error"

type Env = Record<string, string | undefined>

export function loadConfig(env: Env = Bun.env): AppConfig {
  const databaseUrl = required(env, "DATABASE_URL")
  const jwtSecret = required(env, "JWT_SECRET")
  const port = Number(env.PORT ?? 3333)
  const corsAllowedOrigins = splitList(env.CORS_ALLOWED_ORIGINS ?? "http://localhost:3000")

  return {
    nodeEnv: parseNodeEnv(env.NODE_ENV),
    port,
    databaseUrl,
    jwtSecret,
    jwtAccessTtlSeconds: parseDuration(env.JWT_ACCESS_TTL ?? "15m"),
    jwtRefreshTtlSeconds: parseDuration(env.JWT_REFRESH_TTL ?? "7d"),
    corsAllowedOrigins,
    logLevel: parseLogLevel(env.LOG_LEVEL),
    googleClientId: env.GOOGLE_CLIENT_ID?.trim() || undefined,
    googleClientSecret: env.GOOGLE_CLIENT_SECRET?.trim() || undefined,
    googleRedirectUri: env.GOOGLE_REDIRECT_URI?.trim() || `http://localhost:${port}/auth/google/callback`,
    frontendUrl: (env.FRONTEND_URL?.trim() || corsAllowedOrigins[0] || "http://localhost:3000").replace(/\/$/, ""),
    timeZone: parseTimeZone(env.APP_TIME_ZONE),
    passwordResetTtlSeconds: parseDuration(env.PASSWORD_RESET_TTL ?? "30m"),
  }
}

function required(env: Env, key: string): string {
  const value = env[key]?.trim()
  if (!value) {
    throw new Error(`config: a variável de ambiente obrigatória ${key} não foi definida`)
  }
  return value
}

export function parseDuration(value: string): number {
  const match = /^(\d+)\s*(s|m|h|d)?$/.exec(value.trim())
  if (!match) {
    throw new Error(`config: duração inválida "${value}" (use 30s, 15m, 12h ou 7d)`)
  }
  const amount = Number(match[1])
  const unit = match[2] ?? "s"
  const seconds = { s: 1, m: 60, h: 3600, d: 86400 }[unit as "s" | "m" | "h" | "d"]
  return amount * seconds
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
}

function parseNodeEnv(value: string | undefined): AppConfig["nodeEnv"] {
  return value === "production" || value === "test" ? value : "development"
}

function parseLogLevel(value: string | undefined): LogLevel {
  return value === "debug" || value === "warn" || value === "error" ? value : "info"
}

function parseTimeZone(value: string | undefined): string {
  const timeZone = value?.trim() || "America/Sao_Paulo"
  if (!isValidTimeZone(timeZone)) {
    throw new Error(`config: fuso horário inválido "${timeZone}" (use um nome IANA, como America/Sao_Paulo)`)
  }
  return timeZone
}
