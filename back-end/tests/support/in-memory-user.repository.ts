import type { NewUser, User } from "../../src/modules/users/user.entity"
import { EmailAlreadyInUseError, type UserRepository } from "../../src/modules/users/user.repository"

// Repositório em memória para os testes: mesmo contrato do DrizzleUserRepository, sem precisar de banco
export class InMemoryUserRepository implements UserRepository {
  readonly users: User[] = []

  async findByEmail(email: string) {
    return this.users.find((user) => user.email === email) ?? null
  }

  async findById(id: string) {
    return this.users.find((user) => user.id === id) ?? null
  }

  async create(data: NewUser) {
    if (this.users.some((user) => user.email === data.email)) throw new EmailAlreadyInUseError()
    const user: User = {
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash ?? null,
      googleId: data.googleId ?? null,
      id: crypto.randomUUID(),
      tokenVersion: 0,
      createdAt: new Date(),
    }
    this.users.push(user)
    return user
  }

  async findByGoogleId(googleId: string) {
    return this.users.find((user) => user.googleId === googleId) ?? null
  }

  async linkGoogleAccount(userId: string, googleId: string) {
    const user = this.users.find((item) => item.id === userId)
    if (!user) throw new Error("user not found")
    user.googleId = googleId
    return user
  }

  async updatePassword(userId: string, passwordHash: string) {
    const user = this.users.find((item) => item.id === userId)
    if (!user) throw new Error("user not found")
    user.passwordHash = passwordHash
    user.tokenVersion += 1
  }
}
