const UNIQUE_VIOLATION = "23505"

// Reconhece a violação de unique do Postgres; o driver pode embrulhar o erro original em cause, por isso desce alguns níveis
export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; current && depth < 3; depth += 1) {
    const candidate = current as { errno?: unknown; code?: unknown; cause?: unknown }
    if (candidate.errno === UNIQUE_VIOLATION || candidate.code === UNIQUE_VIOLATION) return true
    current = candidate.cause
  }
  return false
}
