import type { GoogleOAuthClient, GoogleProfile } from "../../src/modules/auth/google/google-oauth.client"

// Cliente do Google falso para os testes: devolve o perfil configurado sem chamar o Google de verdade
export class FakeGoogleOAuthClient implements GoogleOAuthClient {
  profile: GoogleProfile = {
    googleId: "google-123",
    email: "ana@gmail.com",
    emailVerified: true,
    name: "Ana Google",
  }
  configured = true
  failExchange = false

  isConfigured() {
    return this.configured
  }

  buildAuthorizationUrl(state: string) {
    return `https://accounts.google.test/auth?state=${state}`
  }

  async exchangeCode() {
    if (this.failExchange) throw new Error("código inválido")
    return this.profile
  }
}
