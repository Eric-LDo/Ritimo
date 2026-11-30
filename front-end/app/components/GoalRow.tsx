import { Pencil, Trash2 } from "lucide-react"
import type { Goal } from "@/app/types/goals"
import { goalDetail } from "@/app/lib/week"
import IconButton from "./IconButton"

type Props = {
  goal: Goal
  count: number
  disabled?: boolean
  onEdit: (goal: Goal) => void
  onDelete: (goal: Goal) => void
}

// Linha de Suas metas: o lápis abre Editar meta e a lixeira abre a confirmação; os dois ficam desativados sem conexão
export default function GoalRow({ goal, count, disabled = false, onEdit, onDelete }: Props) {
  return (
    <li className="flex items-center gap-4 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="wrap-break-word text-body text-text">{goal.name}</p>
        <p className="text-small text-text-muted">{goalDetail(goal, count)}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <IconButton
          label={`Editar ${goal.name}`}
          icon={<Pencil className="ritmo-icon-button" aria-hidden="true" />}
          disabled={disabled}
          onClick={() => onEdit(goal)}
        />
        <IconButton
          label={`Excluir ${goal.name}`}
          icon={<Trash2 className="ritmo-icon-button" aria-hidden="true" />}
          disabled={disabled}
          onClick={() => onDelete(goal)}
        />
      </div>
    </li>
  )
}
