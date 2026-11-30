"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"
import { ApiService, SESSION_EXPIRED_EVENT, SESSION_EXPIRED_PATH } from "@/app/services/api/api.service"
import { SessionService } from "@/app/services/auth/session.service"
import { weekStore } from "@/app/services/goals/week.store"

type Props = {
  children: ReactNode
}

function SessionCheck() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <LoaderCircle className="ritmo-icon-button animate-spin text-text-muted" aria-hidden="true" />
      <span className="sr-only">Carregando</span>
    </div>
  )
}

// Confere a sessão: usa o token da memória ou tenta renovar pelo refresh token do cookie httpOnly
async function checkSession() {
  if (SessionService.isAuthenticated()) return "ok" as const
  return ApiService.refreshSession()
}

// Protege as telas logadas. Sem sessão vai para o Entrar com o aviso de sessão expirada; sem conexão deixa abrir, porque a tela tem o próprio estado offline
export function RequireAuth({ children }: Props) {
  const router = useRouter()
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    let active = true
    checkSession().then((result) => {
      if (!active) return
      if (result === "unauthorized") expire()
      else setAllowed(true)
    })
    // Se a API recusar a sessão no meio do uso, o ApiService avisa por este evento e a tela volta para o Entrar
    function expire() {
      weekStore.reset()
      router.replace(SESSION_EXPIRED_PATH)
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, expire)
    return () => {
      active = false
      window.removeEventListener(SESSION_EXPIRED_EVENT, expire)
    }
  }, [router])

  return (
    <>
      {!allowed && <SessionCheck />}
      <div hidden={!allowed} className="contents">{children}</div>
    </>
  )
}

// Telas de quem ainda não entrou: com sessão válida vai direto para a semana
export function GuestOnly({ children }: Props) {
  const router = useRouter()
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    let active = true
    checkSession().then((result) => {
      if (!active) return
      if (result === "ok") router.replace("/home")
      else setAllowed(true)
    })
    return () => {
      active = false
    }
  }, [router])

  return (
    <>
      {!allowed && <SessionCheck />}
      <div hidden={!allowed} className="contents">{children}</div>
    </>
  )
}
