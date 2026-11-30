export type AuthTokens = {
  token: string
  refreshToken: string
  ttl: number
}

export type RegisterInput = {
  name: string
  email: string
  password: string
}

export type LoginInput = {
  email: string
  password: string
}
