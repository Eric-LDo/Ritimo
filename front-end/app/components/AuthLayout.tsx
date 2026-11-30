import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import Logo from "./Logo"

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen justify-center sm:items-center">
      <main className="flex w-full flex-col gap-8 px-5 pt-16 pb-8 sm:w-drawer sm:px-0 sm:py-10">{children}</main>
    </div>
  )
}

type HeaderProps = {
  title: string
  description?: ReactNode
  logo?: boolean
  backHref?: string
  backLabel?: string
}

export function AuthHeader({ title, description, logo = false, backHref, backLabel = "Voltar para entrar" }: HeaderProps) {
  return (
    <header className="flex flex-col gap-6">
      {logo && <Logo />}
      {backHref && (
        <Link
          href={backHref}
          className="flex w-fit items-center gap-2 rounded-sm text-small text-text-muted transition-colors hover:text-text"
        >
          <ArrowLeft className="ritmo-icon" aria-hidden="true" />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-col gap-2">
        <h1 className="text-display">{title}</h1>
        {description && <p className="text-text-muted">{description}</p>}
      </div>
    </header>
  )
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <p className="flex w-full flex-wrap justify-center gap-1 text-small text-text-muted">{children}</p>
}

export function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-small-strong text-primary-text underline transition-colors hover:text-primary-hover">
      {children}
    </Link>
  )
}
