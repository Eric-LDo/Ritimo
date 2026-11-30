"use client"

import { useState } from "react"
import { Mail } from "lucide-react"
import Banner from "@/app/components/Banner"
import Button from "@/app/components/Button"
import IconBadge from "@/app/components/IconBadge"
import { AuthFooter, AuthHeader, AuthLayout, FooterLink } from "@/app/components/AuthLayout"
import { AuthService } from "@/app/services/auth/auth.service"
import { useCountdown } from "@/app/lib/useCountdown"
import { useRecoveryEmail } from "@/app/lib/password-recovery"
import { formatCountdown, translateError, type Notice } from "@/app/lib/auth-helpers"

export default function Page() {
  const email = useRecoveryEmail()
  const { remaining, active, start } = useCountdown()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleResend() {
    if (!email) return
    setNotice(null)
    setSubmitting(true)
    try {
      await AuthService.requestPasswordReset({ email })
      start(60)
    } catch (error) {
      setNotice(translateError(error, "forgot-password").banner ?? null)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <IconBadge icon={Mail} />
      <AuthHeader
        title="Confira seu e-mail"
        description={
          <>
            Se existir uma conta com <span className="text-text">{email ?? "o e-mail informado"}</span>, você vai receber
            um link em alguns minutos. Ele vale por 1 hora.
          </>
        }
      />

      <div className="flex flex-col gap-3">
        {notice && <Banner tone={notice.tone}>{notice.text}</Banner>}
        <Button variant="secondary" onClick={handleResend} loading={submitting} loadingLabel="Enviando…" disabled={active || !email}>
          {active ? `Reenviar em ${formatCountdown(remaining)}` : "Reenviar link"}
        </Button>
        <p className="text-center text-caption text-text-muted">Não chegou? Olhe a caixa de spam ou promoções.</p>
      </div>

      <AuthFooter>
        Lembrou a senha? <FooterLink href="/">Voltar para entrar</FooterLink>
      </AuthFooter>
    </AuthLayout>
  )
}
