import { Elysia, t } from "elysia"
import type { AppConfig } from "../../config/env"
import type { AuthService } from "./auth.service"
import { setRefreshCookie } from "./refresh-cookie"

const registerBody = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  email: t.String({ format: "email", maxLength: 254 }),
  password: t.String({ minLength: 8, maxLength: 128 }),
})

const loginBody = t.Object({
  email: t.String({ format: "email", maxLength: 254 }),
  password: t.String({ minLength: 1, maxLength: 128 }),
})

const refreshBody = t.Optional(t.Object({ refreshToken: t.Optional(t.String()) }))

const refreshCookie = t.Cookie({ refresh_token: t.Optional(t.String()) })

export function authController(authService: AuthService, config: AppConfig) {
  return (
    new Elysia()
      .post(
        "/register",
        async ({ body, cookie, set }) => {
          const tokens = await authService.register(body)
          setRefreshCookie(cookie.refresh_token, tokens, config)
          set.status = 201
          return tokens
        },
        { body: registerBody, cookie: refreshCookie },
      )

      .post(
        "/login",
        async ({ body, cookie }) => {
          const tokens = await authService.login(body)
          setRefreshCookie(cookie.refresh_token, tokens, config)
          return tokens
        },
        { body: loginBody, cookie: refreshCookie },
      )
      
      .post(
        "/refresh-token",
        async ({ body, cookie }) => {
          const tokens = await authService.refresh(body?.refreshToken ?? cookie.refresh_token.value)
          setRefreshCookie(cookie.refresh_token, tokens, config)
          return tokens
        },
        { body: refreshBody, cookie: refreshCookie },
      )
  )
}
