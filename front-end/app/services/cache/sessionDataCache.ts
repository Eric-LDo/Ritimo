let owner: string | null = null

export function readTokenSubject(token: string): string | null {
  try {
    const payload = token.split(".")[1]
    if (!payload) return null
    const data = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")))
    return typeof data.sub === "string" ? data.sub : null
  } catch {
    return null
  }
}

export const SessionDataCache = {
  setOwner(next: string | null) {
    owner = next
  },
  getOwner() {
    return owner
  },
  clear() {
    // ainda não há dados da sessão guardados em cache
  },
}
