"use client"

import { useState, type FormEvent } from "react"
import type { Goal, GoalInput } from "@/app/types/goals"
import { ApiError } from "@/app/lib/auth-helpers"
import { goalMessages, MAX_NAME_LENGTH, parseTarget, validateGoal } from "@/app/lib/week"
import { goalErrorCodes } from "@/app/services/goals/goals.gateway"
import Banner from "./Banner"
import Button from "./Button"
import Drawer from "./Drawer"
import Field from "./Field"
import Stepper from "./Stepper"

type Props = {
  open: boolean
  mode: "create" | "edit"
  goal?: Goal
  count?: number
  goals: Goal[]
  onClose: () => void
  onSubmit: (input: GoalInput) => Promise<void>
}

type FormProps = Omit<Props, "open">

const copy = {
  create: {
    title: "Cadastrar meta",
    description: "Uma atividade que te faz bem e quantas vezes por semana você quer fazer.",
    submit: "Salvar",
  },
  edit: {
    title: "Editar meta",
    description: "Mude o nome ou quantas vezes por semana. O que você já marcou continua contando.",
    submit: "Salvar alterações",
  },
}

function closesWeekNotice(count: number, target: number) {
  const vezes = count === 1 ? "1 vez" : `${count} vezes`
  return `Você já marcou ${vezes} nesta semana. Com ${target}, a meta fica fechada até domingo.`
}

// Formulário das telas 2.2 e 2.4. Só existe enquanto o drawer está aberto, então cada abertura começa limpa
function GoalForm({ mode, goal, count = 0, goals, onClose, onSubmit }: FormProps) {
  const [name, setName] = useState(goal?.name ?? "")
  const [targetText, setTargetText] = useState(String(goal?.target ?? 3))
  const [nameTouched, setNameTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [serverNameError, setServerNameError] = useState<string | null>(null)
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle")
  const saving = status === "saving"
  const { errors } = validateGoal(name, targetText, goals, goal?.id)
  const target = parseTarget(targetText)

  const nameError = serverNameError ?? (nameTouched || submitted ? errors.name : undefined)
  const targetError = submitted || targetText !== "" ? errors.target : undefined
  const showCloseNotice = mode === "edit" && goal && target !== null && target !== goal.target && target <= count

  // Valida, salva e trata os dois erros do servidor: nome repetido vai pro campo, o resto vira o banner Não salvou
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSubmitted(true)
    const result = validateGoal(name, targetText, goals, goal?.id)
    if (!result.input) return

    setStatus("saving")
    try {
      await onSubmit(result.input)
    } catch (error) {
      if (error instanceof ApiError && error.code === goalErrorCodes.nameTaken) {
        setServerNameError(goalMessages.nameTaken(result.input.name))
        setStatus("idle")
        return
      }
      setStatus("failed")
    }
  }

  return (
    <Drawer
      open
      title={copy[mode].title}
      description={copy[mode].description}
      busy={saving}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" className="flex-1" disabled={saving} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="goal-form" className="flex-1" loading={saving} loadingLabel="Salvando…" disabled={!name.trim()}>
            {status === "failed" ? "Tentar de novo" : copy[mode].submit}
          </Button>
        </>
      }
    >
      <form id="goal-form" noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Field
          label="Qual a atividade?"
          placeholder="Meditar, nadar, ler…"
          value={name}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          disabled={saving}
          error={nameError}
          data-autofocus
          onChange={(event) => {
            setName(event.target.value)
            setServerNameError(null)
          }}
          onBlur={() => setNameTouched(true)}
        />

        <Stepper label="Quantas vezes por semana?" value={targetText} onChange={setTargetText} error={targetError} disabled={saving} />

        {showCloseNotice && <Banner tone="info">{closesWeekNotice(count, target)}</Banner>}
        {status === "failed" && <Banner tone="danger">{goalMessages.saveFailed}</Banner>}
      </form>
    </Drawer>
  )
}

export default function GoalFormDrawer({ open, ...props }: Props) {
  if (!open) return null
  return <GoalForm key={props.goal?.id ?? "new"} {...props} />
}
