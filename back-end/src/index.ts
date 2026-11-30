import { createApp } from "./app"
import { loadConfig } from "./config/env"
import { createDatabase } from "./database/client"
import { AuthService } from "./modules/auth/auth.service"
import { GoogleAuthService } from "./modules/auth/google/google-auth.service"
import { GoogleHttpOAuthClient } from "./modules/auth/google/google-oauth.client"
import { BunPasswordHasher } from "./modules/auth/password-hasher"
import { JwtTokenService } from "./modules/auth/token.service"
import { DrizzleUserRepository } from "./modules/users/drizzle-user.repository"
import { UserService } from "./modules/users/user.service"
import { createLogger } from "./shared/logger"

function main() {
  const config = loadConfig()
  const logger = createLogger(config.logLevel)
  const db = createDatabase(config.databaseUrl)

  const userRepository = new DrizzleUserRepository(db)
  const tokenService = new JwtTokenService(config.jwtSecret, config.jwtAccessTtlSeconds, config.jwtRefreshTtlSeconds)
  const authService = new AuthService(userRepository, new BunPasswordHasher(), tokenService)
  const userService = new UserService(userRepository)
  const googleOAuthClient = new GoogleHttpOAuthClient(config.googleClientId, config.googleClientSecret, config.googleRedirectUri)
  const googleAuthService = new GoogleAuthService(userRepository, tokenService)

  const app = createApp({
    config,
    logger,
    authService,
    googleAuthService,
    googleOAuthClient,
    userService,
    tokenService,
  }).listen(config.port)

  if (!googleOAuthClient.isConfigured()) {
    logger.warn("login com Google desligado: defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no .env")
  }

  logger.info("API do Ritmo no ar", { url: `http://${app.server?.hostname}:${app.server?.port}` })
}

main()
