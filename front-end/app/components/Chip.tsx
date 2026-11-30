import { Check, Plus } from "lucide-react"
import clsx from "clsx"
import type { ChipState } from "@/app/lib/week"

type Props = {
  name: string
  count: number
  target: number
  state: ChipState
  onClick?: () => void
}

const styles: Record<ChipState, string> = {
  default: "border-dashed border-border-hover text-text hover:border-text-placeholder hover:bg-tint-hover-soft active:bg-tint-pressed",
  today: "border-border text-text-muted",
  done: "border-transparent bg-fill-1 text-text-muted",
  disabled: "border-dashed border-border text-text-disabled",
}

function describe(name: string, count: number, target: number, state: ChipState) {
  if (state === "default") return `Marcar ${name} como feita hoje. ${count} de ${target}`
  if (state === "today") return `${name} já marcada hoje. ${count} de ${target}`
  if (state === "done") return `${name} fechada nesta semana. ${count} de ${target}`
  return `${name}, indisponível sem conexão. ${count} de ${target}`
}

export default function Chip({ name, count, target, state, onClick }: Props) {
  const clickable = state === "default"
  const Icon = state === "default" || state === "disabled" ? Plus : Check

  return (
    <button
      type="button"
      onClick={clickable ? onClick : undefined}
      disabled={!clickable}
      aria-label={describe(name, count, target, state)}
      className={clsx(
        "inline-flex min-h-9 max-w-full items-center gap-2 rounded-full border px-3 text-small transition-colors",
        clickable ? "cursor-pointer" : "cursor-default",
        styles[state],
      )}
    >
      <Icon className={clsx("ritmo-icon", state === "done" && "text-primary-text")} aria-hidden="true" />
      <span className={clsx("max-w-50 truncate", state === "default" && "text-small-strong")}>{name}</span>
      <span className="shrink-0 text-caption">
        <span className={clsx(state === "done" && "text-primary-text")}>{count}</span>/{target}
      </span>
    </button>
  )
}
