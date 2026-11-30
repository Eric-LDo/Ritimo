/* eslint-disable @next/next/no-img-element */
import { Plus } from "lucide-react"
import Avatar from "./Avatar"
import Button from "./Button"
import Logo from "./Logo"

type Props = {
  title?: string
  userName?: string | null
  loading?: boolean
  onCreate?: () => void
  createDisabled?: boolean
}

function CreateButton({ onCreate, disabled, label = "Cadastrar meta" }: { onCreate: () => void; disabled?: boolean; label?: string }) {
  return (
    <Button icon={<Plus className="ritmo-icon" aria-hidden="true" />} disabled={disabled} onClick={onCreate}>
      {label}
    </Button>
  )
}

// Cabeçalho das telas logadas: logo com a semana, Cadastrar meta só no desktop e o avatar. Carregando vira esqueleto
export default function WeekHeader({ title, userName, loading = false, onCreate, createDisabled }: Props) {
  return (
    <header className="mb-8 flex items-center justify-between gap-4">
      {loading ? (
        <div className="flex items-center gap-2" aria-hidden="true">
          <img src="/logo.svg" alt="" className="size-7" />
          <span className="h-5 w-40 rounded-sm bg-fill-1" />
        </div>
      ) : (
        <div className="min-w-0">
          <Logo text={title ?? "ritmo"} />
        </div>
      )}
      <div className="flex shrink-0 items-center gap-3">
        {onCreate && (
          <div className="hidden md:block">
            <CreateButton onCreate={onCreate} disabled={createDisabled} />
          </div>
        )}
        {loading ? <span className="size-9 rounded-full bg-fill-1" aria-hidden="true" /> : <Avatar name={userName} />}
      </div>
    </header>
  )
}

export function MobileCreateBar({ onCreate, disabled, label }: { onCreate: () => void; disabled?: boolean; label?: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-divider bg-bg px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
      <CreateButton onCreate={onCreate} disabled={disabled} label={label} />
    </div>
  )
}
