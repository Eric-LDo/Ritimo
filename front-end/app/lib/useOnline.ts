"use client"

import { useSyncExternalStore } from "react"

function subscribe(listener: () => void) {
  window.addEventListener("online", listener)
  window.addEventListener("offline", listener)
  return () => {
    window.removeEventListener("online", listener)
    window.removeEventListener("offline", listener)
  }
}

function getSnapshot() {
  const forcedOffline = new URLSearchParams(window.location.search).get("demo") === "offline"
  return navigator.onLine && !forcedOffline
}

// Hook de conexão; no servidor considera conectado para não piscar o aviso na hidratação
export function useOnline() {
  return useSyncExternalStore(subscribe, getSnapshot, () => true)
}
