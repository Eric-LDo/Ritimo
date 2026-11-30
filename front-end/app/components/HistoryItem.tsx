import { CircleCheck } from "lucide-react"

type Props = {
  goalName: string
  time: string
  onUndo?: () => void
  undoDisabled?: boolean
}

// Linha do histórico. No desktop mostra "Você completou Nome às 10:23"; no mobile vira a versão compacta com nome cortado e só o horário
export default function HistoryItem({ goalName, time, onUndo, undoDisabled }: Props) {
  return (
    <li className="flex min-h-6 items-center gap-2 text-small md:gap-3 md:text-body">
      <CircleCheck className="ritmo-icon text-primary-text" aria-hidden="true" />
      <p className="flex min-w-0 items-baseline gap-1">
        <span className="hidden shrink-0 text-text-muted md:inline">Você completou</span>
        <span className="min-w-0 truncate font-medium text-text md:max-w-42.5">{goalName}</span>
        <span className="shrink-0 text-text-muted">
          <span className="hidden md:inline">às </span>
          {time}
        </span>
      </p>
      {onUndo && (
        <button
          type="button"
          onClick={onUndo}
          disabled={undoDisabled}
          aria-label={`Desfazer ${goalName} às ${time}`}
          className="ml-auto shrink-0 text-caption text-text-muted underline underline-offset-2 hover:text-text disabled:cursor-not-allowed disabled:text-text-disabled disabled:no-underline md:ml-1"
        >
          Desfazer
        </button>
      )}
    </li>
  )
}
