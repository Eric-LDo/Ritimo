import { createApp } from "./app"
import { loadConfig } from "./config/env"
import { createDatabase } from "./database/client"
import { AuthService } from "./modules/auth/auth.service"
import { GoogleAuthService } from "./modules/auth/google/google-auth.service"
import { GoogleHttpOAuthClient } from "./modules/auth/google/google-oauth.client"
import { BunPasswordHasher } from "./modules/auth/password-hasher"
import { DrizzlePasswordResetTokenRepository } from "./modules/auth/password-reset/drizzle-password-reset.repository"
import { PasswordResetService } from "./modules/auth/password-reset/password-reset.service"
import { JwtTokenService } from "./modules/auth/token.service"
import { DrizzleGoalRepository } from "./modules/goals/drizzle-goal.repository"
import { GoalService } from "./modules/goals/goal.service"
import { DrizzleUserRepository } from "./modules/users/drizzle-user.repository"
import { UserService } from "./modules/users/user.service"
import { systemClock } from "./shared/clock"
import { createLogger } from "./shared/logger"
import { LogMailer } from "./shared/mail/mailer"

function main() {
  const config = loadConfig()
  const logger = createLogger(config.logLevel)
  const db = createDatabase(config.databaseUrl)

  const userRepository = new DrizzleUserRepository(db)
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtAccessTtlSeconds, config.jwtRefreshTtlSeconds)
  const passwordHasher = new BunPasswordHasher()
  const authService = new AuthService(userRepository, passwordHasher, tokenService)
  const userService = new UserService(userRepository)
  const googleOAuthClient = new GoogleHttpOAuthClient(config.googleClientId, config.googleClientSecret, config.googleRedirectUri)
  const googleAuthService = new GoogleAuthService(userRepository, tokenService)
  const passwordResetService = new PasswordResetService(
    userRepository,
    new DrizzlePasswordResetTokenRepository(db),
    passwordHasher,
    new LogMailer(logger, config.nodeEnv !== "production"),
    systemClock,
    logger,
    { frontendUrl: config.frontendUrl, ttlSeconds: config.passwordResetTtlSeconds },
  )
  const goalService = new GoalService(new DrizzleGoalRepository(db), systemClock, config.timeZone)

  const app = createApp({
    config,
    logger,
    authService,
    googleAuthService,
    googleOAuthClient,
    userService,
    tokenService,
    passwordResetService,
    goalService,
  }).listen(config.port)

  if (!googleOAuthClient.isConfigured()) {
    logger.warn("login com Google desligado: defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no .env")
  }

  logger.info("API do Ritmo no ar", { url: `http://${app.server?.hostname}:${app.server?.port}` })
}

main()
