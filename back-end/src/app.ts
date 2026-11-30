import { cors } from "@elysiajs/cors"
import { Elysia } from "elysia"
import type { AppConfig } from "./config/env"
import { authController } from "./modules/auth/auth.controller"
import type { AuthService } from "./modules/auth/auth.service"
import { googleAuthController } from "./modules/auth/google/google-auth.controller"
import type { GoogleAuthService } from "./modules/auth/google/google-auth.service"
import type { GoogleOAuthClient } from "./modules/auth/google/google-oauth.client"
import { passwordResetController } from "./modules/auth/password-reset/password-reset.controller"
import type { PasswordResetService } from "./modules/auth/password-reset/password-reset.service"
import type { TokenService } from "./modules/auth/token.service"
import { goalsController } from "./modules/goals/goals.controller"
import type { GoalService } from "./modules/goals/goal.service"
import type { UserService } from "./modules/users/user.service"
import { usersController } from "./modules/users/users.controller"
import { errorHandler } from "./shared/http/error-handler"
import type { Logger } from "./shared/logger"


export type AppDependencies = {
  config: AppConfig
  logger: Logger
  authService: AuthService
  googleAuthService: GoogleAuthService
  googleOAuthClient: GoogleOAuthClient
  userService: UserService
  tokenService: TokenService
  passwordResetService: PasswordResetService
  goalService: GoalService
}

export function createApp({
  config,
  logger,
  authService,
  googleAuthService,
  googleOAuthClient,
  userService,
  tokenService,
  passwordResetService,
  goalService,
}: AppDependencies) {
  return (
    new Elysia()
      .use(cors({ origin: config.corsAllowedOrigins, credentials: true }))
      .use(errorHandler(logger))
      .onAfterResponse({ as: "global" }, ({ request, set }) => {
        logger.info("request", {
          method: request.method,
          path: new URL(request.url).pathname,
          status: set.status ?? 200,
        })
      })
      .get("/health", () => ({ status: "ok" }))
      .use(authController(authService, config))
      .use(googleAuthController(googleAuthService, googleOAuthClient, config, logger))
      .use(usersController(userService, tokenService))
      .use(passwordResetController(passwordResetService))
      .use(goalsController(goalService, tokenService))
  )
}

export type App = ReturnType<typeof createApp>
