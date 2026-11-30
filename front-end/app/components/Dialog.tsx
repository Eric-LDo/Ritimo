"use client"

import { useEffect, useRef, type ReactNode } from "react"
import Button from "./Button"

type Props = {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  busyLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

// Confirmação destrutiva: centralizada no desktop, bottom sheet no mobile, foco inicial no Cancelar e Esc fecha
export default function Dialog({ open, title, children, confirmLabel, busyLabel, busy = false, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      cancelRef.current?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="dialog-title"
      aria-describedby="dialog-description"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onCancel()
      }}
      className="m-0 mt-auto w-full max-w-none flex-col gap-2 rounded-t-xl border border-border bg-surface p-6 text-text shadow-strong backdrop:bg-overlay open:flex md:m-auto md:w-100 md:rounded-xl"
    >
      <h2 id="dialog-title" className="text-title">{title}</h2>
      <div id="dialog-description" className="text-small text-text-muted">{children}</div>
      <div className="mt-6 flex gap-3 md:justify-end">
        <Button ref={cancelRef} variant="secondary" className="flex-1 md:w-auto md:flex-none" disabled={busy} onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="danger" className="flex-1 md:w-auto md:flex-none" loading={busy} loadingLabel={busyLabel} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
