
import type { ReactNode } from "react"

export default function Divider({ children = "ou com e-mail" }: { children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="h-px flex-1 bg-divider" />
      <span className="whitespace-nowrap text-caption text-text-muted">{children}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-divider" />
    </div>
  )
}
