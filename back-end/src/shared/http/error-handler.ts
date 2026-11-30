import { Elysia, ValidationError } from "elysia"
import { AppError, badRequest, internalError, notFound } from "../errors/app-error"
import type { Logger } from "../logger"


export function errorHandler(logger: Logger) {
  return new Elysia({ name: "error-handler" }).onError({ as: "global" }, ({ code, error, set, request }) => {
    if (error instanceof AppError) {
      set.status = error.status
      return error.toJSON()
    }

    if (code === "VALIDATION") {
      set.status = 400
      return badRequest("invalid request body", { fields: invalidFields(error) }).toJSON()
    }

    if (code === "PARSE") {
      set.status = 400
      return badRequest("invalid request body").toJSON()
    }

    if (code === "NOT_FOUND") {
      set.status = 404
      return notFound("route not found").toJSON()
    }

    logger.error("erro inesperado", {
      path: new URL(request.url).pathname,
      error: error instanceof Error ? error.message : String(error),
    })
    set.status = 500
    return internalError().toJSON()
  })
}


function invalidFields(error: unknown): string[] {
  if (!(error instanceof ValidationError)) return []
  const paths = error.all
    .map((item) => ("path" in item && typeof item.path === "string" ? item.path.replace(/^\//, "") : ""))
    .filter(Boolean)
  return [...new Set(paths)]
}
