import { RegisterRequest } from "@/src/types/registerRequest"
import LoginRequest from "../../types/loginRequest"
import { ApiService } from "../api/api.service"
import { SessionService } from "./session.service"
import { AuthResponseType } from "@/src/types/AuthResponse"
import { UserService } from "../user/user.service"
import type {
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
} from "@/src/types/passwordRecovery"

const parseAuthError = async (response: Response, fallbackMessage: string) => {
    const text = await response.text().catch(() => "")

    try {
        return JSON.parse(text)
    } catch {
        return {
            error: text || fallbackMessage,
        }
    }
}

export class AuthService {
    static async login(data: LoginRequest) {
        const response = await ApiService.authPost("/login", data)

        if (!response.ok) {
            throw await parseAuthError(response, "Email ou senha inválidos")
        }

        const result = await response.json() as AuthResponseType
        SessionService.saveSession(result)
        void UserService.getCurrentUser().catch(() => undefined)
        return result
    }

    static async register(data: RegisterRequest) {
        const response = await ApiService.authPost("/register", data)

        if (!response.ok) {
            throw await parseAuthError(response, "Não foi possível cadastrar")
        }

        const result = await response.json() as AuthResponseType
        SessionService.saveSession(result)
        void UserService.getCurrentUser().catch(() => undefined)
        return result
    }

    static async requestPasswordReset(data: ForgotPasswordRequest) {
        const response = await ApiService.authPost("/forgot-password", data)

        if (!response.ok) {
            throw await parseAuthError(response, "Não foi possível solicitar a recuperação de senha")
        }

        return await response.json() as ForgotPasswordResponse
    }

    static async resetPassword(data: ResetPasswordRequest) {
        const response = await ApiService.authPost("/reset-password", data)

        if (!response.ok) {
            throw await parseAuthError(response, "Não foi possível alterar a senha")
        }

        return await response.json() as ResetPasswordResponse
    }
}
