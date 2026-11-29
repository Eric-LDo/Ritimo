

import { AuthResponseType } from "@/app/types/AuthResponse"
import { SessionService } from "./session.service"


const resolveApiUrl = (endpoint: string) => {
    const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "")
        .trim()
        .replace(/^["']|["']$/g, "")
        .replace(/\/$/, "")

    return `${baseUrl}${endpoint}`
}

export class TokenService {
    static async refreshToken(): Promise<boolean> {
        const refreshToken = SessionService.getRefreshToken()

        if (!refreshToken) {
            return false
        }

        try {
            
            const response = await fetch(
                resolveApiUrl("/refresh-token"),
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                    body: JSON.stringify({ refreshToken }),
                }
            )

            if (!response.ok) {
                SessionService.logout()
                return false
            }

            const result = await response.json() as AuthResponseType
            SessionService.saveSession(result)
            return true
        } catch (error) {
            
            console.error("Falha ao renovar a sessão:", error)
            return false
        }
    }
}
