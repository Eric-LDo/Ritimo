import { notFound } from "../../shared/errors/app-error"
import { toPublicUser, type PublicUser } from "./user.entity"
import type { UserRepository } from "./user.repository"

export class UserService {
  constructor(private readonly users: UserRepository) {}

  async getProfile(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId)
    if (!user) throw notFound("user not found")
    return toPublicUser(user)
  }
}
