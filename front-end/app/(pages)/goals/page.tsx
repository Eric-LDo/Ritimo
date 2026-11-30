"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import type { Goal, GoalInput } from "@/app/types/goals"
import { useOnline } from "@/app/lib/useOnline"
import { useToast } from "@/app/lib/useToast"
import { countByGoal, formatWeekRange, goalsSummary } from "@/app/lib/week"
import { useWeek, weekStore } from "@/app/services/goals/week.store"
import Banner from "@/app/components/Banner"
import Dialog from "@/app/components/Dialog"
import GoalFormDrawer from "@/app/components/GoalFormDrawer"
import GoalRow from "@/app/components/GoalRow"
import LoadError from "@/app/components/LoadError"
import Toast from "@/app/components/Toast"
import WeekHeader, { MobileCreateBar } from "@/app/components/WeekHeader"

function deleteMessage(count: number) {
  if (count === 0) return "Não dá pra desfazer."
  if (count === 1) return "A vez que você marcou nesta semana também sai do histórico. Não dá pra desfazer."
  return `As ${count} vezes que você marcou nesta semana também saem do histórico. Não dá pra desfazer.`
}

function GoalsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <p className="text-small text-text-muted">Carregando suas metas...</p>
      <ul aria-hidden="true" className="flex animate-pulse flex-col motion-reduce:animate-none">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex items-center gap-4 py-4">
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-5 w-1/2 rounded-sm bg-fill-1" />
              <div className="h-4 w-1/3 rounded-sm bg-fill-1" />
            </div>
            <div className="size-11 rounded-md bg-fill-1" />
            <div className="size-11 rounded-md bg-fill-1" />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function GoalsPage() {
  const { status, week, user, fromCache } = useWeek()
  const online = useOnline()
  const offline = !online || fromCache
  const { toast, show, dismiss } = useToast()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)
  const [deleting, setDeleting] = useState<Goal | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  useEffect(() => {
    weekStore.ensureLoaded()
  }, [])

  useEffect(() => {
    if (online && fromCache) void weekStore.load()
  }, [online, fromCache])

  const goals = week?.goals ?? []
  const counts = countByGoal(week?.completions ?? [])
  const loading = status === "idle" || status === "loading"

  async function removeGoal(goal: Goal) {
    setDeleteBusy(true)
    try {
      await weekStore.deleteGoal(goal.id)
      show(`"${goal.name}" foi excluída`)
    } catch {
      show(`Não deu pra excluir "${goal.name}". Confira a conexão.`, { label: "Tentar de novo", run: () => void removeGoal(goal) })
    } finally {
      setDeleteBusy(false)
      setDeleting(null)
    }
  }

  async function handleCreate(input: GoalInput) {
    const goal = await weekStore.createGoal(input)
    setCreating(false)
    show(`Meta cadastrada: ${goal.target}x por semana`, {
      label: "Desfazer",
      run: () => void weekStore.deleteGoal(goal.id).catch(() => show("Não deu pra desfazer. Tente de novo.")),
    })
  }

  async function handleEdit(input: GoalInput) {
    if (!editing) return
    await weekStore.updateGoal(editing.id, input)
    setEditing(null)
  }

  return (
    <main className="mx-auto w-full max-w-260 px-5 pt-6 pb-28 md:pt-10 md:pb-16">
      <WeekHeader
        loading={loading}
        title={week ? formatWeekRange(week.start, week.end) : undefined}
        userName={user?.name}
        onCreate={status === "ready" ? () => setCreating(true) : undefined}
        createDisabled={offline}
      />

      {status === "error" ? (
        <LoadError onRetry={() => void weekStore.load()} />
      ) : (
        <>
          {offline && !loading && (
            <Banner tone="info" className="mb-8">
              Você está sem conexão. Dá pra editar e excluir metas de novo quando a conexão voltar.
            </Banner>
          )}

          <div className="grid gap-8 md:grid-cols-[400px_minmax(0,1fr)] md:gap-x-16">
            <section className="flex flex-col gap-4">
              <Link href="/home" className="flex items-center gap-2 self-start text-small text-text-muted hover:text-text">
                <ArrowLeft className="ritmo-icon-button" aria-hidden="true" />
                Voltar pra semana
              </Link>
              <h1 className="text-display">Suas metas</h1>
              {!loading && <p className="text-body text-text-muted">{goalsSummary(goals)}</p>}
              <p className="text-small text-text-muted">
                O lápis muda o nome ou quantas vezes por semana. A lixeira apaga a meta e o que você marcou nela nesta semana.
              </p>
            </section>

            <section aria-label="Lista de metas" className="min-w-0 border-t border-divider pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-16">
              {loading ? (
                <GoalsSkeleton />
              ) : goals.length === 0 ? (
                <p className="py-4 text-body text-text-muted">Você ainda não tem metas. Cadastre a primeira pelo botão Cadastrar meta.</p>
              ) : (
                <ul className="-mt-4 flex flex-col">
                  {goals.map((goal) => (
                    <GoalRow
                      key={goal.id}
                      goal={goal}
                      count={counts.get(goal.id) ?? 0}
                      disabled={offline}
                      onEdit={setEditing}
                      onDelete={setDeleting}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>

          {status === "ready" && <MobileCreateBar onCreate={() => setCreating(true)} disabled={offline} />}
        </>
      )}

      <Dialog
        open={Boolean(deleting)}
        title={`Excluir "${deleting?.name ?? ""}"?`}
        confirmLabel="Excluir meta"
        busyLabel="Excluindo…"
        busy={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && void removeGoal(deleting)}
      >
        {deleteMessage(deleting ? counts.get(deleting.id) ?? 0 : 0)}
      </Dialog>

      <GoalFormDrawer open={creating} mode="create" goals={goals} onClose={() => setCreating(false)} onSubmit={handleCreate} />
      <GoalFormDrawer
        open={Boolean(editing)}
        mode="edit"
        goal={editing ?? undefined}
        count={editing ? counts.get(editing.id) ?? 0 : 0}
        goals={goals}
        onClose={() => setEditing(null)}
        onSubmit={handleEdit}
      />
      <Toast toast={toast} onDismiss={dismiss} raised={status === "ready"} />
    </main>
  )
}
