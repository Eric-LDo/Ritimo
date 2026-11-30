"use client"

import { Suspense, useEffect, useState, type FormEvent } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Banner from "@/app/components/Banner"
import Button from "@/app/components/Button"
import InputPassword from "@/app/components/InputPassword"
import { AuthHeader, AuthLayout } from "@/app/components/AuthLayout"
import { AuthService } from "@/app/services/auth/auth.service"
import { messages, isValidPassword, translateError, type Notice } from "@/app/lib/auth-helpers"

export default function Page() {
  return (
    <AuthLayout>
      <Suspense fallback={<NewPasswordForm token={undefined} />}>
        <NewPasswordWithToken />
      </Suspense>
    </AuthLayout>
  )
}

function NewPasswordWithToken() {
  return <NewPasswordForm token={useSearchParams().get("token")} />
}

type FieldErrors = { password?: string; confirmation?: string }

function NewPasswordForm({ token }: { token: string | null | undefined }) {
  const router = useRouter()
  const [accountEmail, setAccountEmail] = useState<string | null>(null)
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [notice, setNotice] = useState<Notice | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (token === undefined) return
    if (token === null) {
      router.replace("/link-expired")
      return
    }

    let active = true
    AuthService.validateResetToken(token)
      .then((response) => {
        if (active) setAccountEmail(response.email)
      })
      .catch((error) => {
        const screenError = translateError(error, "reset-password")
        if (screenError.redirectTo) router.replace(screenError.redirectTo)
        else if (active) setNotice(screenError.banner ?? null)
      })
    return () => {
      active = false
    }
  }, [token, router])

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: FieldErrors = {
      password: isValidPassword(password) ? undefined : messages.shortPassword,
      confirmation: confirmation === password ? undefined : messages.passwordsDontMatch,
    }
    setErrors(nextErrors)
    if (nextErrors.password || nextErrors.confirmation || !token) return

    setNotice(null)
    setSubmitting(true)
    try {
      await AuthService.resetPassword({ token, password: password })
      router.replace("/?password=changed")
    } catch (error) {
      const screenError = translateError(error, "reset-password")
      if (screenError.redirectTo) {
        router.replace(screenError.redirectTo)
        return
      }
      setNotice(screenError.banner ?? null)
      setSubmitting(false)
    }
  }

  return (
    <>
      <AuthHeader
        logo
        title="Crie uma nova senha"
        description={accountEmail ? `Para a conta ${accountEmail}.` : "Para a sua conta."}
      />

      <form noValidate onSubmit={handleSave} className="flex flex-col gap-4">
        {notice && <Banner tone={notice.tone}>{notice.text}</Banner>}
        <InputPassword
          label="Nova senha"
          name="new-password"
          placeholder="Mínimo de 8 caracteres"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            if (errors.password && isValidPassword(e.target.value)) setErrors((current) => ({ ...current, password: undefined }))
          }}
          onBlur={() =>
            password && setErrors((current) => ({ ...current, password: isValidPassword(password) ? undefined : messages.shortPassword }))
          }
          error={errors.password}
          disabled={submitting}
        />
        <InputPassword
          label="Repita a nova senha"
          name="confirm-password"
          placeholder="Digite de novo"
          autoComplete="new-password"
          value={confirmation}
          onChange={(e) => {
            setConfirmation(e.target.value)
            if (errors.confirmation && e.target.value === password) setErrors((current) => ({ ...current, confirmation: undefined }))
          }}
          onBlur={() =>
            confirmation &&
            setErrors((current) => ({ ...current, confirmation: confirmation === password ? undefined : messages.passwordsDontMatch }))
          }
          error={errors.confirmation}
          disabled={submitting}
        />
        <Button type="submit" loading={submitting} loadingLabel="Salvando…" disabled={!token}>
          Salvar nova senha
        </Button>
      </form>
    </>
  )
}
