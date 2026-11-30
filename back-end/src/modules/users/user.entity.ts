export type User = {
  id: string
  name: string
  email: string
  passwordHash: string | null
  googleId: string | null
  tokenVersion: number
  createdAt: Date
}


export type NewUser = {
  name: string
  email: string
  passwordHash?: string | null
  googleId?: string | null
}

export type PublicUser = {
  id: string
  name: string
  email: string
}

export function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email }
}
