/* eslint-disable @next/next/no-img-element */
"use client"

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react"
import { LoaderCircle } from "lucide-react"
import clsx from "clsx"

type Variant = "primary" | "secondary" | "ghost" | "google" | "danger"

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  loading?: boolean
  loadingLabel?: string
  icon?: ReactNode
  ref?: Ref<HTMLButtonElement>
}

const classes: Record<Variant, string> = {
  primary: "ritmo-primary",
  secondary: "ritmo-secondary",
  ghost: "ritmo-ghost",
  google: "ritmo-outlined",
  danger: "ritmo-danger",
}

export default function Button({
  variant = "primary",
  loading = false,
  loadingLabel,
  icon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: Props) {
  const leadingIcon = variant === "google" ? <img src="/google.svg" alt="" className="size-4 shrink-0" /> : icon

  return (
    <button
      type={type}
      className={clsx(classes[variant], "ritmo-loading w-full", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span data-idle-label className="flex items-center justify-center gap-2">
        {leadingIcon}
        {children}
      </span>
      <span data-loading-label aria-live="polite">
        <span className="inline-flex items-center justify-center gap-2">
          <LoaderCircle className="ritmo-icon animate-spin" aria-hidden="true" />
          {loadingLabel}
        </span>
      </span>
    </button>
  )
}
