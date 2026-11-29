import { AuthResponseType } from "@/app/types/AuthResponse"
import { readTokenSubject, SessionDataCache } from "../cache/sessionDataCache"

let accessToken: string | null = null
let sessionRefreshToken: string | null = null
let tokenExpiresAt = 0
let legacyStoragePurged = false


const LEGACY_AUTH_KEYS = ["token", "refreshToken", "tokenExpiresAt"]
const LEGACY_SENSITIVE_KEYS = [
    ...LEGACY_AUTH_KEYS,
    "evaluations",
    "classrooms",
    "disciplines",
    "user",
    "dashboard",
    "jelpmind-insight-notifications",
    "evaluation-create-draft",
    "evaluation-create-autosave",
]
const LEGACY_SENSITIVE_PREFIXES = [
    "classroom-edit-draft:",
    "evaluation-edit-draft:",
]
const LEGACY_DRAFT_DATABASE = "edumind-client-storage"

export class SessionService {
    private static readonly EXTERNAL_QUESTION_SEARCH_CACHE_PREFIX = "external-question-search:"

    
    static purgeLegacyStorage() {
        if (typeof window === "undefined") {
            return
        }

        try {
            LEGACY_SENSITIVE_KEYS.forEach((key) => localStorage.removeItem(key))

            for (let index = localStorage.length - 1; index >= 0; index -= 1) {
                const key = localStorage.key(index)
                if (key && LEGACY_SENSITIVE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
                    localStorage.removeItem(key)
                }
            }
        } catch {
            
        }

        try {
            if (typeof indexedDB !== "undefined") {
                indexedDB.deleteDatabase(LEGACY_DRAFT_DATABASE)
            }
        } catch {

        }

        legacyStoragePurged = true
    }

    private static purgeLegacyStorageOnce() {
        if (!legacyStoragePurged) {
            this.purgeLegacyStorage()
            return
        }
        if (typeof window !== "undefined") {
            try {
                LEGACY_AUTH_KEYS.forEach((key) => localStorage.removeItem(key))
            } catch {
            }
        }
    }

    private static clearExternalQuestionSearchCache() {
        if (typeof window === "undefined") {
            return
        }

        for (let index = localStorage.length - 1; index >= 0; index -= 1) {
            const key = localStorage.key(index)
            if (key?.startsWith(this.EXTERNAL_QUESTION_SEARCH_CACHE_PREFIX)) {
                localStorage.removeItem(key)
            }
        }
    }

    static saveSession({ token, refreshToken, ttl }: AuthResponseType) {
        this.purgeLegacyStorageOnce()
        SessionDataCache.setOwner(readTokenSubject(token) ?? `token:${token}`)
        accessToken = token
        sessionRefreshToken = refreshToken
        tokenExpiresAt = Date.now() + ttl * 1000
    }

    static getToken() {
        this.purgeLegacyStorageOnce()
        return accessToken
    }

    static getRefreshToken() {
        this.purgeLegacyStorageOnce()
        return sessionRefreshToken
    }

    static getExpiresAt() {
        this.purgeLegacyStorageOnce()
        return tokenExpiresAt
    }

    static logout() {
        accessToken = null
        sessionRefreshToken = null
        tokenExpiresAt = 0
        SessionDataCache.setOwner(null)
        SessionDataCache.clear()
        this.purgeLegacyStorage()
        this.clearExternalQuestionSearchCache()
    }

    static isAuthenticated() {
        const token = this.getToken()
        const expiresAt = this.getExpiresAt()

        return Boolean(token && expiresAt && expiresAt > Date.now())
    }
}
