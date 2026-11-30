"use client"

import { useSyncExternalStore } from "react"

const STORAGE_KEY = "ritmo:recovery-email"

export function saveRecoveryEmail(email: string) {
  try {
    sessionStorage.setItem(STORAGE_KEY, email)
  } catch {
    // sessionStorage indisponível (modo privado restrito): a tela mostra o texto genérico
  }
}

function readRecoveryEmail() {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

const noopSubscribe = () => () => {}

export function useRecoveryEmail() {
  return useSyncExternalStore(noopSubscribe, readRecoveryEmail, () => null)
}
