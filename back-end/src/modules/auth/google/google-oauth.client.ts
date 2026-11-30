import { createRemoteJWKSet, jwtVerify } from "jose"

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
const GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs"
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"]


export type GoogleProfile = {
  googleId: string
  email: string
  emailVerified: boolean
  name: string
}

// Contrato da conversa com o Google; o serviço e as rotas dependem desta interface, e nos testes entra um cliente falso sem chamar o Google de verdade
export interface GoogleOAuthClient {
  isConfigured(): boolean
  buildAuthorizationUrl(state: string): string
  exchangeCode(code: string): Promise<GoogleProfile>
}

export class GoogleHttpOAuthClient implements GoogleOAuthClient {
  private readonly googleKeys = createRemoteJWKSet(new URL(GOOGLE_CERTS_URL))

  constructor(
    private readonly clientId: string | undefined,
    private readonly clientSecret: string | undefined,
    private readonly redirectUri: string,
  ) {}

  isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret)
  }

 // Monta o endereço da tela de login do Google; o state volta no retorno e é conferido para impedir pedidos forjados
  buildAuthorizationUrl(state: string): string {
    const url = new URL(GOOGLE_AUTH_URL)
    url.search = new URLSearchParams({
      client_id: this.clientId ?? "",
      redirect_uri: this.redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    }).toString()
    return url.toString()
  }

  // Troca o código devolvido pelo Google pelo id_token e confere assinatura, emissor e destinatário antes de confiar nos dados da conta
  async exchangeCode(code: string): Promise<GoogleProfile> {
    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: this.clientId ?? "",
        client_secret: this.clientSecret ?? "",
        redirect_uri: this.redirectUri,
        grant_type: "authorization_code",
      }),
    })

    if (!response.ok) {
      throw new Error(`o Google recusou o código: HTTP ${response.status}`)
    }

    const { id_token: idToken } = (await response.json()) as { id_token?: string }
    if (!idToken) throw new Error("resposta do Google sem id_token")

    const { payload } = await jwtVerify(idToken, this.googleKeys, {
      issuer: GOOGLE_ISSUERS,
      audience: this.clientId,
    })

    return {
      googleId: String(payload.sub ?? ""),
      email: typeof payload.email === "string" ? payload.email : "",
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === "string" ? payload.name : "",
    }
  }
}
