import type { LogLevel } from "../config/env"


export interface Logger {
  debug(message: string, fields?: Record<string, unknown>): void
  info(message: string, fields?: Record<string, unknown>): void
  warn(message: string, fields?: Record<string, unknown>): void
  error(message: string, fields?: Record<string, unknown>): void
}

const levelOrder: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 }

export function createLogger(level: LogLevel): Logger {
  const write = (entryLevel: LogLevel, message: string, fields: Record<string, unknown> = {}) => {
    if (levelOrder[entryLevel] < levelOrder[level]) return
    const line = JSON.stringify({ time: new Date().toISOString(), level: entryLevel, msg: message, ...fields })
    if (entryLevel === "error" || entryLevel === "warn") console.error(line)
    else console.log(line)
  }

  return {
    debug: (message, fields) => write("debug", message, fields),
    info: (message, fields) => write("info", message, fields),
    warn: (message, fields) => write("warn", message, fields),
    error: (message, fields) => write("error", message, fields),
  }
}

export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}
