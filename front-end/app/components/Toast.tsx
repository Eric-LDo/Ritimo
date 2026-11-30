import type { ToastData } from "@/app/lib/useToast"

type Props = {
  toast: ToastData | null
  onDismiss: () => void
  raised?: boolean
}

// Toast no rodapé da tela. A região aria-live fica sempre montada para o leitor de tela anunciar cada mensagem nova
export default function Toast({ toast, onDismiss, raised = false }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center px-5 ${raised ? "bottom-24 md:bottom-8" : "bottom-6 md:bottom-8"}`}
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex w-full max-w-ritmo items-center gap-4 rounded-md border border-border bg-fill-1 px-4 py-3 text-small text-text shadow"
        >
          <p className="min-w-0 flex-1">{toast.message}</p>
          {toast.action && (
            <button
              type="button"
              className="shrink-0 text-small-strong text-primary-text underline-offset-2 hover:underline"
              onClick={() => {
                toast.action?.run()
                onDismiss()
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
