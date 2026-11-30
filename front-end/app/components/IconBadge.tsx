import type { LucideIcon } from "lucide-react"
import clsx from "clsx"

type Props = {
  icon: LucideIcon
  tone?: "primary" | "danger"
}

export default function IconBadge({ icon: Icon, tone = "primary" }: Props) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        "grid size-14 place-items-center rounded-full",
        tone === "primary" ? "bg-primary-soft text-primary" : "bg-danger-bg text-danger",
      )}
    >
      <Icon className="size-6" strokeWidth={1.5} />
    </div>
  )
}
