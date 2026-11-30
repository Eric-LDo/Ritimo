"use client"

import { useCallback, useEffect, useState } from "react"

export const TOAST_DURATION_MS = 6000

export type ToastData = {
  id: number
  message: string
  action?: { label: string; run: () => void }
}

// Controla um toast por vez: um novo substitui o anterior e cada um some sozinho depois de 6 segundos
export function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null)

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast((current) => (current?.id === toast.id ? null : current)), TOAST_DURATION_MS)
    return () => window.clearTimeout(id)
  }, [toast])

  const show = useCallback((message: string, action?: ToastData["action"]) => {
    setToast({ id: Date.now(), message, action })
  }, [])

  const dismiss = useCallback(() => setToast(null), [])

  return { toast, show, dismiss }
}
