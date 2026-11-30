
"use client"

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import Banner from "./components/Banner"
import Button from "./components/Button"
import Divider from "./components/Divider"
import InputEmail from "./components/InputEmail"
import InputPassword from "./components/InputPassword"
import { AuthFooter, AuthHeader, AuthLayout, FooterLink } from "./components/AuthLayout"
import { AuthService } from "./services/auth/auth.service"
import { GuestOnly } from "./components/AuthGate"
import { noticeFromUrl, isValidEmail, messages, translateError, type Notice } from "./lib/auth-helpers"


function UrlNotice({ position }: { position: "top" | "form" }) {
  const notice = noticeFromUrl(useSearchParams())
  if (!notice || notice.position !== position) return null
  return <Banner tone={notice.tone}>{notice.text}</Banner>
}

export default function Home() {
  return <GuestOnly><LoginForm /></GuestOnly>
}

function LoginForm() {

  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [emailError, setEmailError] = useState("")
  const [passwordError, setPasswordError] = useState("")
  const [passwordInvalid, setPasswordInvalid] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function validateEmail(value: string) {
    setEmailError(isValidEmail(value) ? "" : messages.invalidEmail)
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const emailOk = isValidEmail(email)
    setEmailError(emailOk ? "" : messages.invalidEmail)
    setPasswordError(password ? "" : messages.emptyPassword)
    if (!emailOk || !password) return

    setNotice(null)
    setPasswordInvalid(false)
    setSubmitting(true)
    try {
      await AuthService.login({ email: email.trim(), password: password })
      router.push("/home")
    } catch (error) {
      const screenError = translateError(error, "login")
      setNotice(screenError.banner ?? null)
      setPasswordInvalid(screenError.field?.name === "password")
      setSubmitting(false)
    }
  }

  function handleGoogleLogin() {
    window.location.assign(AuthService.googleLoginUrl())
  }

  return (

    <AuthLayout>
      {!notice && (
        <Suspense fallback={null}>
          <UrlNotice position="top" />
        </Suspense>
      )}
      <AuthHeader logo title="Entrar" description="Que bom te ver de novo. Continue de onde parou na sua semana." />

      <form noValidate onSubmit={handleLogin} className="flex flex-col gap-4">
        <Button variant="google" onClick={handleGoogleLogin} disabled={submitting}>
          Continuar com Google
        </Button>
        {notice ? (
          <Banner tone={notice.tone}>{notice.text}</Banner>
        ) : (
          <Suspense fallback={null}>
            <UrlNotice position="form" />
          </Suspense>
        )}
        <Divider />
        <InputEmail
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (emailError && isValidEmail(e.target.value)) setEmailError("")
          }}
          onBlur={() => email && validateEmail(email)}
          error={emailError}
          disabled={submitting}
        />
        <InputPassword
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            if (passwordError) setPasswordError("")
            if (passwordInvalid) setPasswordInvalid(false)
          }}
          error={passwordError}
          invalid={passwordInvalid}
          disabled={submitting}
        />
        <div className="flex justify-end">
          <Link href="/forget" className="text-small text-text-muted underline transition-colors hover:text-primary-text">
            Esqueci minha senha
          </Link>
        </div>
        <Button type="submit" loading={submitting} loadingLabel="Entrando…">
          Entrar
        </Button>
      </form>

      <AuthFooter>
        Ainda não tem conta? <FooterLink href="/create">Criar conta</FooterLink>
      </AuthFooter>
    </AuthLayout>
  )
}
