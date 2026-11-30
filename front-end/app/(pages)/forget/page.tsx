"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import Banner from "@/app/components/Banner"
import Button from "@/app/components/Button"
import InputEmail from "@/app/components/InputEmail"
import { AuthHeader, AuthLayout } from "@/app/components/AuthLayout"
import { AuthService } from "@/app/services/auth/auth.service"
import { saveRecoveryEmail } from "@/app/lib/password-recovery"
import { isValidEmail, messages, translateError, type Notice } from "@/app/lib/auth-helpers"

export default function Page() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [emailError, setEmailError] = useState("")
  const [notice, setNotice] = useState<Notice | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isValidEmail(email)) {
      setEmailError(messages.invalidEmail)
      return
    }

    setNotice(null)
    setSubmitting(true)
    try {
      await AuthService.requestPasswordReset({ email: email.trim() })
      saveRecoveryEmail(email.trim())
      router.push("/link-sent")
    } catch (error) {
      setNotice(translateError(error, "forgot-password").banner ?? null)
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <AuthHeader
        backHref="/"
        title="Esqueceu a senha?"
        description="Digite o e-mail da sua conta e mandamos um link para criar uma nova."
      />

      <form noValidate onSubmit={handleSendLink} className="flex flex-col gap-4">
        {notice && <Banner tone={notice.tone}>{notice.text}</Banner>}
        <InputEmail
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (emailError && isValidEmail(e.target.value)) setEmailError("")
          }}
          onBlur={() => email && setEmailError(isValidEmail(email) ? "" : messages.invalidEmail)}
          error={emailError}
          disabled={submitting}
        />
        <Button type="submit" loading={submitting} loadingLabel="Enviando…">
          Enviar link
        </Button>
      </form>
    </AuthLayout>
  )
}
