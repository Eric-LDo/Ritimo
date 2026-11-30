import type { ReactNode } from "react"
import { CircleAlert, Info } from "lucide-react"
import clsx from "clsx"

type Props = {
  tone?: "danger" | "info"
  children: ReactNode
  className?: string
}

export default function Banner({ tone = "danger", children, className }: Props) {
  const Icon = tone === "danger" ? CircleAlert : Info

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={clsx(
        "flex w-full items-start gap-3 rounded-md px-4 py-3 text-small text-text",
        tone === "danger" ? "bg-danger-bg" : "bg-fill-1",
        className,
      )}
    >
      <Icon className={clsx("ritmo-icon-button", tone === "danger" ? "text-danger" : "text-text-muted")} aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
