"use client"

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react"
import { Eye, EyeOff } from "lucide-react"
import clsx from "clsx"

export type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string
  type?: "text" | "email" | "password"
  error?: ReactNode
  invalid?: boolean
  hint?: ReactNode
}

export default function Field({ label, type = "text", error, invalid, hint, id, disabled, className, ...rest }: FieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-mensagem`
  const [visible, setVisible] = useState(false)
  const isPassword = type === "password"
  const message = error || hint

  return (
    <div className="input-label">
      <label htmlFor={inputId} className={clsx(disabled && "text-text-disabled")}>
        {label}
      </label>

      <div className="relative">
        <input
          id={inputId}
          type={isPassword && visible ? "text" : type}
          disabled={disabled}
          aria-invalid={invalid || Boolean(error) || undefined}
          aria-describedby={message ? messageId : undefined}
          className={clsx(isPassword && "pr-12", className)}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
            aria-controls={inputId}
            disabled={disabled}
            onClick={() => setVisible((current) => !current)}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-md text-text-muted transition-colors hover:text-text disabled:text-text-disabled"
          >
            {visible ? (
              <EyeOff className="ritmo-icon-button" aria-hidden="true" />
            ) : (
              <Eye className="ritmo-icon-button" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {message && (
        <p id={messageId} className={clsx("text-caption", error ? "text-danger" : "text-text-muted")}>
          {message}
        </p>
      )}
    </div>
  )
}
