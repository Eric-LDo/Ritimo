import { jwtVerify, SignJWT } from "jose"
import type { AuthTokens } from "./auth.types"

const ACCESS = "access"
const REFRESH = "refresh"

export interface TokenService {
  issue(userId: string, tokenVersion: number): Promise<AuthTokens>
  verifyAccess(token: string): Promise<string>
  verifyRefresh(token: string): Promise<{ userId: string; tokenVersion: number }>
}

export class WrongTokenTypeError extends Error {
  constructor() {
    super("wrong token type")
    this.name = "WrongTokenTypeError"
  }
}

type Claims = { typ?: string; ver?: number }


export class JwtTokenService implements TokenService {
  private readonly key: Uint8Array

  constructor(
    secret: string,
    private readonly accessTtlSeconds: number,
    private readonly refreshTtlSeconds: number,
  ) {
    this.key = new TextEncoder().encode(secret)
  }

  async issue(userId: string, tokenVersion: number): Promise<AuthTokens> {
    const [token, refreshToken] = await Promise.all([
      this.sign(userId, ACCESS, tokenVersion, this.accessTtlSeconds),
      this.sign(userId, REFRESH, tokenVersion, this.refreshTtlSeconds),
    ])
    return { token, refreshToken, ttl: this.accessTtlSeconds }
  }

  async verifyAccess(token: string): Promise<string> {
    const { sub, typ } = await this.parse(token)
    if (typ === REFRESH) throw new WrongTokenTypeError()
    return sub
  }

  async verifyRefresh(token: string): Promise<{ userId: string; tokenVersion: number }> {
    const { sub, typ, ver } = await this.parse(token)
    if (typ !== REFRESH) throw new WrongTokenTypeError()
    return { userId: sub, tokenVersion: ver }
  }

  // O jti, um id único, garante que dois tokens emitidos no mesmo segundo nunca saiam iguais
  private sign(userId: string, type: string, tokenVersion: number, ttlSeconds: number): Promise<string> {
    return new SignJWT({ typ: type, ver: tokenVersion })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(userId)
      .setJti(crypto.randomUUID())
      .setIssuedAt()
      .setExpirationTime(`${ttlSeconds}s`)
      .sign(this.key)
  }

  private async parse(token: string): Promise<{ sub: string; typ?: string; ver: number }> {
    const { payload } = await jwtVerify<Claims>(token, this.key, { algorithms: ["HS256"] })
    if (!payload.sub) throw new Error("token sem subject")
    return { sub: payload.sub, typ: payload.typ, ver: payload.ver ?? 0 }
  }
}
