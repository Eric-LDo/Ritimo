import type { Cookie } from "elysia"
import type { AppConfig } from "../../config/env"
import type { AuthTokens } from "./auth.types"

export function setRefreshCookie(cookie: Cookie<string | undefined>, tokens: AuthTokens, config: AppConfig) {
  cookie.set({
    value: tokens.refreshToken,
    httpOnly: true,
    sameSite: "lax",
    secure: config.nodeEnv === "production",
    path: "/",
    maxAge: config.jwtRefreshTtlSeconds,
  })
}
