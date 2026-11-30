import { SessionService } from "../auth/session.service";
import type { AuthResponseType } from "@/app/types/AuthResponse"


export type RefreshResult = "ok" | "unauthorized" | "offline"

let refreshing: Promise<RefreshResult> | null = null

export const SESSION_EXPIRED_PATH = "/?session=expired"
export const SESSION_EXPIRED_EVENT = "ritmo:session-expired"

export class ApiService {
    private static resolveBaseUrl() {
        const configuredBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? '')
            .trim()
            .replace(/^["']|["']$/g, '')

        return configuredBaseUrl
    }

    private static buildUrl(endpoint: string) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
        return `${this.resolveBaseUrl()}${normalizedEndpoint}`
    }

    static url(endpoint: string) {
        return this.buildUrl(endpoint)
    }

    static async authPost(endpoint: string, body: unknown): Promise<Response> {
        
        return await  fetch(
            this.buildUrl(endpoint),
            {
            method: 'POST',
            headers: {
                'Accept-Encoding': 'gzip, br, zstd',
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify(body),
            }
        );
    }
        
    
    
    static async refreshSession(): Promise<RefreshResult> {
        if (!refreshing) {
            refreshing = this.authPost("/refresh-token", {})
                .then(async (response) => {
                    if (!response.ok) {
                        SessionService.logout()
                        return "unauthorized" as const
                    }
                    SessionService.saveSession(await response.json() as AuthResponseType)
                    return "ok" as const
                })
                .catch(() => "offline" as const)
                .finally(() => {
                    refreshing = null
                })
        }
        return refreshing
    }

    private static async authorized(endpoint: string, init: RequestInit): Promise<Response> {
        if (!SessionService.isAuthenticated()) await this.refreshSession()

        const send = () => fetch(this.buildUrl(endpoint), {
            ...init,
            headers: {
                'Accept-Encoding': 'gzip, br, zstd',
                ...init.headers,
                Authorization: `Bearer ${SessionService.getToken()}`,
            },
        })

        const response = await send()
        if (response.status !== 401) return response

        const refreshed = await this.refreshSession()
        if (refreshed === "ok") {
            const retried = await send()
            if (retried.status !== 401) return retried
        }
        if (refreshed !== "offline") {
            SessionService.logout()
            if (typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
        }
        return response
    }

    static async get(endpoint: string) {
        return this.authorized(endpoint, { method: 'GET' })
    }

    static async post(endpoint: string, body: unknown) {
        return this.authorized(endpoint, {
            method: 'POST',
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        })
    }

    static async postFormData(endpoint: string, body: FormData) {
        return this.authorized(endpoint, { method: 'POST', body })
    }

    static async putFormData(endpoint: string, body: FormData) {
        return this.authorized(endpoint, { method: 'PUT', body })
    }

    static async patch(endpoint: string, body: unknown) {
        return this.authorized(endpoint, {
            method: 'PATCH',
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        })
    }

    static async delete(endpoint: string, body?: unknown) {
        const hasBody = body !== undefined
        return this.authorized(endpoint, {
            method: 'DELETE',
            ...(hasBody ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
        })
    }
}
