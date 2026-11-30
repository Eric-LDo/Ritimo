import { CircleAlert } from "lucide-react"
import Button from "./Button"

type Props = {
  onRetry: () => void
}

export default function LoadError({ onRetry }: Props) {
  return (
    <section role="alert" className="mx-auto flex max-w-ritmo flex-col items-center gap-4 py-12 text-center">
      <span className="grid size-10 place-items-center rounded-full bg-danger-bg text-danger">
        <CircleAlert className="ritmo-icon-button" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-title-sm">Não deu pra carregar sua semana</h2>
        <p className="text-small text-text-muted">Pode ser a conexão ou um problema nosso. Suas metas estão salvas.</p>
      </div>
      <div>
        <Button variant="secondary" onClick={onRetry}>
          Tentar de novo
        </Button>
      </div>
    </section>
  )
}
