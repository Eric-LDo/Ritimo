import type { AuthResponseType } from "@/app/types/AuthResponse"

let accessToken: string | null = null
let sessionRefreshToken: string | null = null
let tokenExpiresAt = 0

export class SessionService {
    static saveSession({ token, refreshToken, ttl }: AuthResponseType) {
        accessToken = token
        sessionRefreshToken = refreshToken
        tokenExpiresAt = Date.now() + ttl * 1000
    }

    static getToken() {
        return accessToken
    }

    static getRefreshToken() {
        return sessionRefreshToken
    }

    static getExpiresAt() {
        return tokenExpiresAt
    }

    static logout() {
        accessToken = null
        sessionRefreshToken = null
        tokenExpiresAt = 0
    }

    static isAuthenticated() {
        return Boolean(accessToken && tokenExpiresAt > Date.now())
    }
}
