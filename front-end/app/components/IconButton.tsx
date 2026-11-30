import type { ButtonHTMLAttributes, ReactNode } from "react"
import clsx from "clsx"

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  label: string
  icon: ReactNode
  large?: boolean
}

// Botão quadrado de 44px só com ícone, ou 48px com large para alinhar com os inputs; o label vira aria-label e title porque não há texto visível
export default function IconButton({ label, icon, large = false, className, type = "button", ...rest }: Props) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={clsx(
        "ritmo-secondary grid shrink-0 place-items-center p-0 disabled:cursor-not-allowed disabled:text-text-disabled",
        large ? "size-12" : "size-11",
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  )
}
