import { Elysia, t } from "elysia"
import type { AppConfig } from "../../../config/env"
import type { Logger } from "../../../shared/logger"
import { setRefreshCookie } from "../refresh-cookie"
import type { GoogleAuthService } from "./google-auth.service"
import type { GoogleOAuthClient } from "./google-oauth.client"

const STATE_MAX_AGE_SECONDS = 600

const callbackQuery = t.Object({
  code: t.Optional(t.String()),
  state: t.Optional(t.String()),
  error: t.Optional(t.String()),
})

const googleCookies = t.Cookie({
  google_oauth_state: t.Optional(t.String()),
  refresh_token: t.Optional(t.String()),
})

export function googleAuthController(
  googleAuthService: GoogleAuthService,
  oauthClient: GoogleOAuthClient,
  config: AppConfig,
  logger: Logger,
) {
  const loginPageUrl = (reason: "failed" | "cancelled") => `${config.frontendUrl}/?google=${reason}`

  return (
    new Elysia({ prefix: "/auth/google" })
      
    .get(
        "/",
        ({ cookie, redirect }) => {
          if (!oauthClient.isConfigured()) {
            logger.warn("login com Google não configurado: defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no .env")
            return redirect(loginPageUrl("failed"), 302)
          }

          const state = crypto.randomUUID()
          cookie.google_oauth_state.set({
            value: state,
            httpOnly: true,
            sameSite: "lax",
            secure: config.nodeEnv === "production",
            path: "/auth/google",
            maxAge: STATE_MAX_AGE_SECONDS,
          })
          return redirect(oauthClient.buildAuthorizationUrl(state), 302)
        },
        { cookie: googleCookies },
      )

      .get(
        "/callback",
        async ({ query, cookie, redirect }) => {
          if (query.error === "access_denied") return redirect(loginPageUrl("cancelled"), 302)

          const expectedState = cookie.google_oauth_state.value
          cookie.google_oauth_state.remove()

          // Sem código ou com state diferente do cookie, o retorno não veio de um login que este navegador começou
          if (!query.code || !query.state || !expectedState || query.state !== expectedState) {
            return redirect(loginPageUrl("failed"), 302)
          }

          try {
            const profile = await oauthClient.exchangeCode(query.code)
            const tokens = await googleAuthService.loginWithGoogle(profile)
            setRefreshCookie(cookie.refresh_token, tokens, config)
            // O access token não vai na URL: o front abre /auth/google e pega a sessão pelo cookie httpOnly em POST /refresh-token
            return redirect(`${config.frontendUrl}/auth/google`, 302)
          } catch (error) {
            logger.warn("login com Google falhou", { error: error instanceof Error ? error.message : String(error) })
            return redirect(loginPageUrl("failed"), 302)
          }
        },
        { query: callbackQuery, cookie: googleCookies },
      )
  )
}
