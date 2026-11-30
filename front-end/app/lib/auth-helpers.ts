export const MIN_PASSWORD_LENGTH = 8

export const messages = {
  invalidEmail: "Digite um e-mail válido, como nome@email.com",
  emptyPassword: "Digite sua senha.",
  emptyName: "Digite como podemos te chamar.",
  shortPassword: "A senha precisa ter pelo menos 8 caracteres.",
  passwordsDontMatch: "As senhas não são iguais.",
  emailInUse: "Já existe uma conta com esse e-mail.",
  invalidCredentials: "E-mail ou senha incorretos. Confira e tente de novo.",
  offline: "Sem conexão. Confira a internet e tente de novo.",
  googleAccount: 'Essa conta foi criada com o Google. Use "Continuar com Google" para entrar.',
  googleCancelled: "O login com Google foi cancelado. Tente de novo ou entre com e-mail.",
  googleFailed: "Não deu pra entrar com o Google agora. Tente de novo em instantes.",
  sessionExpired: "Sua sessão expirou. Entre de novo para continuar.",
  passwordChanged: "Senha alterada. Entre com a nova senha.",
  generic: "Não deu pra concluir agora. Tente de novo em instantes.",
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function isValidPassword(value: string) {
  return value.length >= MIN_PASSWORD_LENGTH
}

export function formatCountdown(seconds: number) {
  const total = Math.max(0, Math.ceil(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

export class ApiError extends Error {
  status: number
  code?: string

  constructor(status: number, code?: string, message?: string) {
    super(message ?? code ?? `HTTP ${status}`)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

export type ErrorContext = "login" | "register" | "forgot-password" | "reset-password"
export type Notice = { tone: "danger" | "info"; text: string }
export type ScreenError = {
  banner?: Notice
  field?: { name: string; text?: string; key?: "email-in-use" }
  redirectTo?: string
}

export function translateError(error: unknown, context: ErrorContext): ScreenError {
  const status = error instanceof ApiError ? error.status : -1
  const code = error instanceof ApiError ? error.code?.toUpperCase() : undefined

  if (status === 0 || code === "OFFLINE") {
    return { banner: { tone: "danger", text: messages.offline } }
  }

  if (context === "login") {
    if (code === "GOOGLE_ACCOUNT") return { banner: { tone: "info", text: messages.googleAccount } }
    if (status === 400 || status === 401) {
      return { banner: { tone: "danger", text: messages.invalidCredentials }, field: { name: "password" } }
    }
  }

  if (context === "register" && (status === 409 || code === "EMAIL_IN_USE")) {
    return { field: { name: "email", text: messages.emailInUse, key: "email-in-use" } }
  }

  if (
    context === "reset-password" &&
    (status === 401 || status === 404 || status === 410 || code === "TOKEN_EXPIRED" || code === "TOKEN_INVALID")
  ) {
    return { redirectTo: "/link-expired" }
  }

  return { banner: { tone: "danger", text: messages.generic } }
}

type SearchParamsReader = { get(name: string): string | null }

export function noticeFromUrl(searchParams: SearchParamsReader): (Notice & { position: "top" | "form" }) | null {
  if (searchParams.get("session") === "expired") return { tone: "info", text: messages.sessionExpired, position: "top" }
  if (searchParams.get("password") === "changed") return { tone: "info", text: messages.passwordChanged, position: "top" }
  if (searchParams.get("google") === "cancelled") return { tone: "info", text: messages.googleCancelled, position: "form" }
  if (searchParams.get("google") === "failed") return { tone: "danger", text: messages.googleFailed, position: "form" }
  return null
}
