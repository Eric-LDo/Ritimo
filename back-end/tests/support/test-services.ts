import type { AppConfig } from "../../src/config/env"
import { BunPasswordHasher } from "../../src/modules/auth/password-hasher"
import { PasswordResetService } from "../../src/modules/auth/password-reset/password-reset.service"
import { GoalService } from "../../src/modules/goals/goal.service"
import type { UserRepository } from "../../src/modules/users/user.repository"
import { silentLogger } from "../../src/shared/logger"
import { FixedClock } from "./fixed-clock"
import { InMemoryGoalRepository } from "./in-memory-goal.repository"
import { InMemoryPasswordResetTokenRepository } from "./in-memory-password-reset.repository"
import { MemoryMailer } from "./memory-mailer"

export function buildTestServices(users: UserRepository, config: AppConfig, clock = new FixedClock()) {
  const goals = new InMemoryGoalRepository()
  const resetTokens = new InMemoryPasswordResetTokenRepository()
  const mailer = new MemoryMailer()

  return {
    clock,
    goals,
    resetTokens,
    mailer,
    goalService: new GoalService(goals, clock, config.timeZone),
    passwordResetService: new PasswordResetService(users, resetTokens, new BunPasswordHasher(), mailer, clock, silentLogger, {
      frontendUrl: config.frontendUrl,
      ttlSeconds: config.passwordResetTtlSeconds,
    }),
  }
}
