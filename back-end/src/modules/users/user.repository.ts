import type { NewUser, User } from "./user.entity"

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>
  findById(id: string): Promise<User | null>
  create(data: NewUser): Promise<User>
  findByGoogleId(googleId: string): Promise<User | null>
  linkGoogleAccount(userId: string, googleId: string): Promise<User>
  updatePassword(userId: string, passwordHash: string): Promise<void>
}

export class EmailAlreadyInUseError extends Error {
  constructor() {
    super("email already in use")
    this.name = "EmailAlreadyInUseError"
  }
}
