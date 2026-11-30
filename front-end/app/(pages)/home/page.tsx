"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CircleCheck } from "lucide-react"
import type { Completion, Goal, GoalInput } from "@/app/types/goals"
import { ApiError } from "@/app/lib/auth-helpers"
import { useOnline } from "@/app/lib/useOnline"
import { useToast } from "@/app/lib/useToast"
import {
  addDays,
  chipState,
  countByGoal,
  formatDayMonth,
  formatTime,
  formatWeekRange,
  groupHistory,
  weekProgress,
} from "@/app/lib/week"
import { goalErrorCodes } from "@/app/services/goals/goals.gateway"
import { useWeek, weekStore } from "@/app/services/goals/week.store"
import Banner from "@/app/components/Banner"
import Button from "@/app/components/Button"
import Chip from "@/app/components/Chip"
import EmptyIllustration from "@/app/components/EmptyIllustration"
import GoalFormDrawer from "@/app/components/GoalFormDrawer"
import HistoryItem from "@/app/components/HistoryItem"
import LoadError from "@/app/components/LoadError"
import Progress from "@/app/components/Progress"
import Toast from "@/app/components/Toast"
import WeekHeader, { MobileCreateBar } from "@/app/components/WeekHeader"

function WeekSkeleton() {
  return (
    <div role="status" className="grid animate-pulse gap-8 motion-reduce:animate-none md:grid-cols-[400px_minmax(0,1fr)] md:gap-x-16">
      <span className="sr-only">Carregando sua semana</span>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <div className="h-2 rounded-full bg-fill-1" />
          <div className="h-4 w-2/3 rounded-sm bg-fill-1" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[24, 36, 48, 32, 24, 40].map((width, i) => (
            <div key={i} style={{ width: width * 4 }} className="h-9 max-w-full rounded-full bg-fill-1" />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="flex flex-col gap-4 md:border-l md:border-divider md:pl-16">
        <div className="h-6 w-32 rounded-sm bg-fill-1" />
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="h-4 rounded-sm bg-fill-1" />
        ))}
      </div>
    </div>
  )
}

export default function WeekPage() {
  const { status, week, user, savedAt, fromCache } = useWeek()
  const online = useOnline()
  const offline = !online || fromCache
  const { toast, show, dismiss } = useToast()
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    weekStore.ensureLoaded()
  }, [])

  useEffect(() => {
    if (online && fromCache) void weekStore.load()
  }, [online, fromCache])

  const goals = week?.goals ?? []
  const completions = week?.completions ?? []
  const counts = countByGoal(completions)
  const progress = weekProgress(goals, completions)
  const title = week ? formatWeekRange(week.start, week.end) : undefined

  async function handleComplete(goal: Goal) {
    const next = (counts.get(goal.id) ?? 0) + 1
    try {
      const saved = await weekStore.complete(goal)
      const message = next >= goal.target ? `"${goal.name}" fechada nesta semana` : `"${goal.name}" concluída · ${next} de ${goal.target}`
      show(message, { label: "Desfazer", run: () => void handleUndo(saved) })
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined
      if (code === goalErrorCodes.alreadyDone) {
        show(`Você já completou "${goal.name}" ${goal.target}x nesta semana.`, { label: "Entendi", run: () => {} })
      } else if (code === goalErrorCodes.alreadyToday) {
        show(`Você já marcou "${goal.name}" hoje.`, { label: "Entendi", run: () => {} })
      } else {
        show(`Não deu pra marcar "${goal.name}". Tente de novo.`, { label: "Tentar de novo", run: () => void handleComplete(goal) })
      }
    }
  }

  async function handleUndo(completion: Completion) {
    try {
      await weekStore.undo(completion)
    } catch {
      show("Não deu pra desfazer. Tente de novo.", { label: "Tentar de novo", run: () => void handleUndo(completion) })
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

  const ready = status === "ready" && week
  const hasGoals = goals.length > 0

  return (
    <main className={`mx-auto w-full max-w-260 px-5 pt-6 md:pt-10 md:pb-16 ${ready && hasGoals ? "pb-28" : "pb-10"}`}>
      {status === "idle" || status === "loading" ? (
        <>
          <WeekHeader loading />
          <WeekSkeleton />
        </>
      ) : !ready ? (
        <>
          <WeekHeader userName={user?.name} />
          <LoadError onRetry={() => void weekStore.load()} />
        </>
      ) : !hasGoals ? (
        <>
          <WeekHeader userName={user?.name} />
          <section className="mx-auto flex max-w-ritmo flex-col items-center gap-6 pt-12 text-center">
            <EmptyIllustration />
            <div className="flex flex-col gap-2">
              <h1 className="text-title">Sua semana começa aqui</h1>
              <p className="text-body text-text-muted">Cadastre uma atividade que te faz bem e quantas vezes por semana você quer fazer.</p>
            </div>
            <div>
              <Button onClick={() => setCreating(true)}>Cadastrar primeira meta</Button>
            </div>
          </section>
        </>
      ) : (
        <>
          <WeekHeader title={title} userName={user?.name} onCreate={() => setCreating(true)} />

          {offline && (
            <Banner tone="info" className="mb-8">
              Você está sem conexão.
              {savedAt && ` Mostrando o que foi salvo às ${formatTime(savedAt)}.`} Dá pra marcar metas de novo quando a conexão voltar.
            </Banner>
          )}

          <div className="grid gap-8 md:grid-cols-[400px_minmax(0,1fr)] md:gap-x-16">
            <section aria-labelledby="goals-title" className="flex flex-col gap-6">
              <h1 id="goals-title" className="sr-only">Metas da semana de {title}</h1>
              <div className="border-b border-divider pb-6">
                <Progress done={progress.done} total={progress.total} percent={progress.percent} />
              </div>

              {progress.complete && (
                <div role="status" className="flex items-start gap-3 rounded-md bg-primary-soft p-4">
                  <CircleCheck className="ritmo-icon-button text-primary-text" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <h2 className="text-small-strong">Semana fechada</h2>
                    <p className="text-small text-text-muted">
                      Você completou as {progress.total} vezes que planejou. A próxima semana começa domingo, {formatDayMonth(addDays(week.end, 1))}.
                    </p>
                  </div>
                </div>
              )}

              <ul className="flex flex-wrap gap-2" aria-label="Metas">
                {goals.map((goal) => (
                  <li key={goal.id} className="min-w-0 max-w-full">
                    <Chip
                      name={goal.name}
                      count={counts.get(goal.id) ?? 0}
                      target={goal.target}
                      state={chipState(goal, completions, week.today, offline)}
                      onClick={() => void handleComplete(goal)}
                    />
                  </li>
                ))}
              </ul>

              <Link href="/goals" className="self-start text-small text-text-muted underline underline-offset-2 hover:text-text">
                Gerenciar metas
              </Link>
            </section>

            <section aria-labelledby="history-title" className="flex min-w-0 flex-col gap-6 border-t border-divider pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-16">
              <h2 id="history-title" className="text-title">Sua semana</h2>
              {completions.length === 0 ? (
                <p className="text-body text-text-muted">Você ainda não completou nenhuma meta nesta semana. Quando fizer uma, toque nela aqui em cima.</p>
              ) : (
                groupHistory(completions, week.today).map((group) => (
                  <div key={group.key} className="flex flex-col gap-3">
                    <h3 className="text-body-strong">
                      {group.label} <span className="text-caption text-text-muted">({group.dateLabel})</span>
                    </h3>
                    <ul className="flex flex-col gap-3">
                      {group.items.map((item) => (
                        <HistoryItem
                          key={item.id}
                          goalName={goals.find((goal) => goal.id === item.goalId)?.name ?? ""}
                          time={formatTime(item.completedAt)}
                          undoDisabled={offline || item.id.startsWith("temp-")}
                          onUndo={() => void handleUndo(item)}
                        />
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </section>
          </div>

          <MobileCreateBar onCreate={() => setCreating(true)} />
        </>
      )}

      <GoalFormDrawer open={creating} mode="create" goals={goals} onClose={() => setCreating(false)} onSubmit={handleCreate} />
      <Toast toast={toast} onDismiss={dismiss} raised={Boolean(ready && hasGoals)} />
    </main>
  )
}
