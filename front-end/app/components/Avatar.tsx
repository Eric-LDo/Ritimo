import clsx from "clsx"

type Props = {
  name?: string | null
  className?: string
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ""
  const first = parts[0][0]
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
  return `${first}${last}`.toLocaleUpperCase("pt-BR")
}

export default function Avatar({ name, className }: Props) {
  return (
    <span
      role="img"
      aria-label={name ? `Perfil de ${name}` : "Perfil"}
      className={clsx("grid size-9 shrink-0 place-items-center rounded-full border border-border bg-fill-2 text-caption text-text", className)}
    >
      {name ? initials(name) : null}
    </span>
  )
}
