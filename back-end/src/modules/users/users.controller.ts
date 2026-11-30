import { Elysia } from "elysia"
import { authGuard } from "../../shared/http/auth-guard"
import type { TokenService } from "../auth/token.service"
import type { UserService } from "./user.service"

export function usersController(userService: UserService, tokens: TokenService) {
  return (
    new Elysia({ prefix: "/users" })
      .use(authGuard(tokens))
      .get("/me", ({ userId }) => userService.getProfile(userId))
  )
}
