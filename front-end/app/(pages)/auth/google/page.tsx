"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"
import { AuthLayout } from "@/app/components/AuthLayout"
import { AuthService } from "@/app/services/auth/auth.service"


export default function Page() {
  const router = useRouter()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    AuthService.restoreSession()
      .then(() => router.replace("/home"))
      .catch(() => router.replace("/?google=failed"))
  }, [router])

  return (
    <AuthLayout>
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 py-16 text-center text-small text-text-muted"
      >
        <LoaderCircle className="size-6 animate-spin text-primary" aria-hidden="true" />
        Entrando com o Google…
      </div>
    </AuthLayout>
  )
}
