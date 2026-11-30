import { SessionService } from "../auth/session.service";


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
        
    
    
    static async get(endpoint:string){
        const token = SessionService.getToken()
        return fetch(
            this.buildUrl(endpoint),
            {
                method:'GET',
                headers: {
                    'Accept-Encoding': 'gzip, br, zstd',
                    Authorization: `Bearer ${token}`
                },
            }
        )
        
    }

    static async post(endpoint:string, body:unknown){
        const token = SessionService.getToken()
        return await fetch(
            this.buildUrl(endpoint),
            {
                method:'POST',
                headers: {
                    'Accept-Encoding': 'gzip, br, zstd',
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(body)

            }
        )
    }

    static async postFormData(endpoint: string, body: FormData) {
        const token = SessionService.getToken()
        return await fetch(
            this.buildUrl(endpoint),
            {
                method: 'POST',
                headers: {
                    'Accept-Encoding': 'gzip, br, zstd',
                    Authorization: `Bearer ${token}`,
                },
                body,
            }
        )
    }

    static async putFormData(endpoint: string, body: FormData) {
        const token = SessionService.getToken()
        return await fetch(
            this.buildUrl(endpoint),
            {
                method: 'PUT',
                headers: {
                    'Accept-Encoding': 'gzip, br, zstd',
                    Authorization: `Bearer ${token}`,
                },
                body,
            }
        )
    }

    static async patch(endpoint:string, body:unknown){
        const token = SessionService.getToken()
        return await fetch(
            this.buildUrl(endpoint),
            {
                method:'PATCH',
                headers: {
                    'Accept-Encoding': 'gzip, br, zstd',
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(body)

            }
        )
    }

    static async delete(endpoint:string, body?: unknown){
        const token = SessionService.getToken()
        const hasBody = body !== undefined
        return await fetch(
            this.buildUrl(endpoint),
            {
                method:'DELETE',
                headers: {
                    ...(hasBody ? { "Content-Type": "application/json" } : {}),
                    'Accept-Encoding': 'gzip, br, zstd',
                    Authorization: `Bearer ${token}`
                },
                ...(hasBody ? { body: JSON.stringify(body) } : {})
            }
        )
    }

}
