import { Elysia } from "elysia"
import { unauthorized } from "../errors/app-error"
import type { TokenService } from "../../modules/auth/token.service"

export function authGuard(tokens: TokenService) {
  return new Elysia({ name: "auth-guard" }).derive({ as: "scoped" }, async ({ headers }) => {
    const header = headers.authorization ?? ""
    const prefix = "Bearer "

    if (!header.startsWith(prefix) || header.length <= prefix.length) {
      throw unauthorized("missing or malformed authorization header")
    }

    try {
      const userId = await tokens.verifyAccess(header.slice(prefix.length))
      return { userId }
    } catch {
      throw unauthorized("invalid or expired token")
    }
  })
}
