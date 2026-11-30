export class AppError extends Error {
  readonly code: string
  readonly status: number
  readonly details: unknown

  constructor(code: string, message: string, status: number, details: unknown = null) {
    super(message)
    this.name = "AppError"
    this.code = code
    this.status = status
    this.details = details
  }
  
  toJSON() {
    return { code: this.code, message: this.message, details: this.details }
  }
}

export const badRequest = (message: string, details: unknown = null) =>
  new AppError("bad_request", message, 400, details)

export const unauthorized = (message: string, code = "unauthorized") => new AppError(code, message, 401)

export const notFound = (message: string) => new AppError("not_found", message, 404)

export const conflict = (message: string, code = "conflict", details: unknown = null) =>
  new AppError(code, message, 409, details)

export const internalError = () => new AppError("internal_error", "internal server error", 500)
