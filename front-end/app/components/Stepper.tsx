"use client"

import { useId } from "react"
import { Minus, Plus } from "lucide-react"
import clsx from "clsx"
import { goalMessages, MAX_TARGET, MIN_TARGET, parseTarget } from "@/app/lib/week"
import IconButton from "./IconButton"

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}

function hintFor(value: string) {
  return parseTarget(value) === 1 ? goalMessages.targetHintOne : goalMessages.targetHint
}

// Campo de vezes por semana: − e + travam em 1 e 7, mas dá pra digitar; fora de 1 a 7 vira erro na validação do formulário
export default function Stepper({ label, value, onChange, error, disabled = false }: Props) {
  const id = useId()
  const messageId = `${id}-mensagem`
  const current = parseTarget(value)
  const numeric = Number.parseInt(value, 10)

  function step(amount: number) {
    const base = Number.isNaN(numeric) ? MIN_TARGET : numeric
    onChange(String(Math.min(MAX_TARGET, Math.max(MIN_TARGET, base + amount))))
  }

  return (
    <div className="input-label">
      <label htmlFor={id} className={clsx(disabled && "text-text-disabled")}>{label}</label>
      <div className="flex gap-2">
        <IconButton
          label="Diminuir"
          icon={<Minus className="ritmo-icon" aria-hidden="true" />}
          large
          disabled={disabled || (current !== null ? current <= MIN_TARGET : numeric <= MIN_TARGET)}
          onClick={() => step(-1)}
        />
        <div
          className={clsx(
            "flex h-12 min-w-0 flex-1 items-center justify-center gap-1 rounded-md border bg-surface px-4 transition-colors",
            error
              ? "border-danger focus-within:shadow-[inset_0_0_0_1px_var(--color-danger)]"
              : "border-border focus-within:border-focus focus-within:shadow-[inset_0_0_0_1px_var(--color-focus)]",
          )}
        >
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={2}
            value={value}
            disabled={disabled}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={messageId}
            onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
            className="h-auto w-[2ch] rounded-none border-0 bg-transparent p-0 text-right text-body-strong shadow-none"
          />
          <span className="text-small text-text-muted" aria-hidden="true">x na semana</span>
        </div>
        <IconButton
          label="Aumentar"
          icon={<Plus className="ritmo-icon" aria-hidden="true" />}
          large
          disabled={disabled || (current !== null ? current >= MAX_TARGET : numeric >= MAX_TARGET)}
          onClick={() => step(1)}
        />
      </div>
      <p id={messageId} className={clsx("text-caption", error ? "text-danger" : "text-text-muted")}>
        {error ?? hintFor(value)}
      </p>
    </div>
  )
}
