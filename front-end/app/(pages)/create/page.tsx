
"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Banner from "@/app/components/Banner"
import Button from "@/app/components/Button"
import Divider from "@/app/components/Divider"
import InputEmail from "@/app/components/InputEmail"
import InputPassword from "@/app/components/InputPassword"
import InputText from "@/app/components/InputText"
import { AuthFooter, AuthHeader, AuthLayout, FooterLink } from "@/app/components/AuthLayout"
import { AuthService } from "@/app/services/auth/auth.service"
import { isValidEmail, messages, isValidPassword, translateError, type Notice } from "@/app/lib/auth-helpers"

type FieldErrors = { name?: string; email?: ReactNode; password?: string }

export default function Page() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [notice, setNotice] = useState<Notice | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const emailInUseError = (
    <>
      {messages.emailInUse}{" "}
      <Link href="/" className="underline">
        Quer entrar?
      </Link>
    </>
  )

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: FieldErrors = {
      name: name.trim() ? undefined : messages.emptyName,
      email: isValidEmail(email) ? undefined : messages.invalidEmail,
      password: isValidPassword(password) ? undefined : messages.shortPassword,
    }
    setErrors(nextErrors)
    if (nextErrors.name || nextErrors.email || nextErrors.password) return

    setNotice(null)
    setSubmitting(true)
    try {
      await AuthService.register({ name: name.trim(), email: email.trim(), password: password })
      router.push("/home")
    } catch (error) {
      const screenError = translateError(error, "register")
      if (screenError.field?.key === "email-in-use") setErrors((current) => ({ ...current, email: emailInUseError }))
      setNotice(screenError.banner ?? null)
      setSubmitting(false)
    }
  }

  function handleGoogleLogin() {
    window.location.assign(AuthService.googleLoginUrl())
  }

  return (
    <AuthLayout>
      <AuthHeader
        logo
        title="Criar conta"
        description="Leva menos de um minuto. Depois é só cadastrar a primeira meta."
      />

      <form noValidate onSubmit={handleRegister} className="flex flex-col gap-4">
        <Button variant="google" onClick={handleGoogleLogin} disabled={submitting}>
          Continuar com Google
        </Button>
        {notice && <Banner tone={notice.tone}>{notice.text}</Banner>}
        <Divider />
        <InputText
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (errors.name) setErrors((current) => ({ ...current, name: undefined }))
          }}
          error={errors.name}
          disabled={submitting}
        />
        <InputEmail
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (errors.email && isValidEmail(e.target.value)) setErrors((current) => ({ ...current, email: undefined }))
          }}
          onBlur={() =>
            email && setErrors((current) => ({ ...current, email: isValidEmail(email) ? undefined : messages.invalidEmail }))
          }
          error={errors.email}
          disabled={submitting}
        />
        <InputPassword
          placeholder="Crie uma senha"
          autoComplete="new-password"
          hint="Mínimo de 8 caracteres."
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
        <Button type="submit" loading={submitting} loadingLabel="Criando conta…">
          Criar conta
        </Button>
      </form>

      <AuthFooter>
        Já tem conta? <FooterLink href="/">Entrar</FooterLink>
      </AuthFooter>
    </AuthLayout>
  )
}
