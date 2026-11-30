"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { X } from "lucide-react"

type Props = {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  busy?: boolean
  footer?: ReactNode
  children: ReactNode
}

// Painel dos formulários de meta: drawer de 400px à direita no desktop e bottom sheet no mobile. Usa o <dialog> nativo, que já prende o foco e fecha no Esc
export default function Drawer({ open, title, description, onClose, busy = false, footer, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="drawer-title"
      aria-describedby={description ? "drawer-description" : undefined}
      aria-busy={busy || undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose()
      }}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none flex-col overflow-hidden rounded-t-xl border border-border bg-surface p-0 text-text shadow-strong backdrop:bg-overlay open:flex md:mt-0 md:ml-auto md:h-dvh md:max-h-none md:w-drawer md:rounded-none md:border-y-0 md:border-r-0"
    >
      <header className="flex items-start gap-3 px-5 pt-5 md:px-6 md:pt-6">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 id="drawer-title" className="text-title">{title}</h2>
          {description && <p id="drawer-description" className="text-small text-text-muted">{description}</p>}
        </div>
        <button
          type="button"
          aria-label="Fechar"
          disabled={busy}
          onClick={onClose}
          className="ritmo-ghost -mt-1 -mr-2 grid size-9 shrink-0 place-items-center text-text-muted hover:text-text disabled:cursor-not-allowed disabled:text-text-disabled"
        >
          <X className="ritmo-icon-button" aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 md:px-6">{children}</div>

      {footer && <footer className="flex gap-3 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-6 md:pb-6">{footer}</footer>}
    </dialog>
  )
}
