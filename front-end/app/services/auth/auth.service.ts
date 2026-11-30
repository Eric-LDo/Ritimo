import type {
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    ResetPasswordResponse,
    ValidateResetTokenResponse,
} from "@/app/types/auth"
import type { AuthResponseType } from "@/app/types/AuthResponse"
import { ApiError } from "@/app/lib/auth-helpers"
import { ApiService } from "../api/api.service"
import { SessionService } from "./session.service"

const parseAuthError = async (response: Response, fallbackMessage: string) => {
    const text = await response.text().catch(() => "")
    let body: { code?: string; error?: string; message?: string } = {}

    try {
        body = JSON.parse(text)
    } catch {
        body = { error: text }
    }

    return new ApiError(response.status, body.code, body.message || body.error || fallbackMessage)
}

const sendRequest = async (request: () => Promise<Response>) => {
    try {
        return await request()
    } catch {
        throw new ApiError(0, "OFFLINE", "Sem conexão")
    }
}

export class AuthService {
    static async login(data: LoginRequest) {
        const response = await sendRequest(() => ApiService.authPost("/login", data))

        if (!response.ok) {
            throw await parseAuthError(response, "E-mail ou senha incorretos")
        }

        const result = await response.json() as AuthResponseType
        SessionService.saveSession(result)
        return result
    }

    static async register(data: RegisterRequest) {
        const response = await sendRequest(() => ApiService.authPost("/register", data))

        if (!response.ok) {
            throw await parseAuthError(response, "Não foi possível cadastrar")
        }

        const result = await response.json() as AuthResponseType
        SessionService.saveSession(result)
        return result
    }

    static async requestPasswordReset(data: ForgotPasswordRequest) {
        const response = await sendRequest(() => ApiService.authPost("/forgot-password", data))

        if (!response.ok) {
            throw await parseAuthError(response, "Não foi possível solicitar a recuperação de senha")
        }

        return await response.json().catch(() => ({})) as ForgotPasswordResponse
    }

    static async resetPassword(data: ResetPasswordRequest) {
        const response = await sendRequest(() => ApiService.authPost("/reset-password", data))

        if (!response.ok) {
            throw await parseAuthError(response, "Não foi possível alterar a senha")
        }

        return await response.json().catch(() => ({})) as ResetPasswordResponse
    }

    static async validateResetToken(token: string) {
        const response = await sendRequest(() => ApiService.authPost("/reset-password/validate", { token }))

        if (!response.ok) {
            throw await parseAuthError(response, "Link inválido ou expirado")
        }

        return await response.json() as ValidateResetTokenResponse
    }

    static googleLoginUrl() {
        return ApiService.url("/auth/google")
    }

    static async restoreSession() {
        const response = await sendRequest(() => ApiService.authPost("/refresh-token", {}))

        if (!response.ok) {
            throw await parseAuthError(response, "Sessão expirada")
        }

        const result = await response.json() as AuthResponseType
        SessionService.saveSession(result)
        return result
    }
}
