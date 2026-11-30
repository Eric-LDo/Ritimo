import { unauthorized } from "../../../shared/errors/app-error"
import { normalizeEmail } from "../../users/email"
import { EmailAlreadyInUseError, type UserRepository } from "../../users/user.repository"
import type { User } from "../../users/user.entity"
import type { AuthTokens } from "../auth.types"
import type { TokenService } from "../token.service"
import type { GoogleProfile } from "./google-oauth.client"

export class GoogleAuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  
  async loginWithGoogle(profile: GoogleProfile): Promise<AuthTokens> {
    
    if (!profile.googleId || !profile.email || !profile.emailVerified) {
      throw unauthorized("google account email is not verified", "google_email_not_verified")
    }

    const user = await this.findOrCreate(profile)
    return this.tokens.issue(user.id, user.tokenVersion)
  }

  private async findOrCreate(profile: GoogleProfile): Promise<User> {
    const email = normalizeEmail(profile.email)

    const byGoogleId = await this.users.findByGoogleId(profile.googleId)
    if (byGoogleId) return byGoogleId

    const byEmail = await this.users.findByEmail(email)
    if (byEmail) return this.users.linkGoogleAccount(byEmail.id, profile.googleId)

    try {
      return await this.users.create({
        name: profile.name.trim() || email.split("@")[0]!,
        email,
        googleId: profile.googleId,
        passwordHash: null,
      })
    } catch (error) {
      if (error instanceof EmailAlreadyInUseError) {
        const created = await this.users.findByEmail(email)
        if (created) return this.users.linkGoogleAccount(created.id, profile.googleId)
      }
      throw error
    }
  }
}
