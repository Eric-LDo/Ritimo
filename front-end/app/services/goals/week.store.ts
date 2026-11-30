"use client"

import { useSyncExternalStore } from "react"
import type { Completion, CurrentUser, Goal, GoalInput, Week } from "@/app/types/goals"
import { ApiError } from "@/app/lib/auth-helpers"
import { dayKey, parseDay } from "@/app/lib/week"
import { ApiGoalsGateway } from "./api-goals.gateway"
import { DemoGoalsGateway } from "./demo-goals.gateway"
import type { GoalsGateway } from "./goals.gateway"

export type WeekStatus = "idle" | "loading" | "ready" | "error"

export type WeekState = {
  status: WeekStatus
  week: Week | null
  user: CurrentUser | null
  savedAt: string | null
  fromCache: boolean
}

const CACHE_KEY = "ritmo:week"

// Escolhe a fonte de dados: a API por padrão; o protótipo em memória só com NEXT_PUBLIC_GOALS_SOURCE=demo
function createGateway(): GoalsGateway {
  return process.env.NEXT_PUBLIC_GOALS_SOURCE === "demo" ? new DemoGoalsGateway() : new ApiGoalsGateway()
}

function readCache(): { week: Week; user: CurrentUser | null; savedAt: string } | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    const cache = raw ? JSON.parse(raw) : null
    return cache && cache.week.end >= dayKey(new Date()) ? cache : null
  } catch {
    return null
  }
}

function writeCache(week: Week, user: CurrentUser | null) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ week, user, savedAt: new Date().toISOString() }))
  } catch {}
}

// Store da semana compartilhado entre a Semana e Suas metas; as telas assinam com useSyncExternalStore
export class WeekStore {
  private state: WeekState = { status: "idle", week: null, user: null, savedAt: null, fromCache: false }
  private listeners = new Set<() => void>()
  private loadedDay: string | null = null
  private stopWatching: (() => void) | null = null

  constructor(private readonly gateway: GoalsGateway) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    if (!this.stopWatching) this.stopWatching = this.watchDayChange()
    return () => {
      this.listeners.delete(listener)
      if (this.listeners.size === 0) {
        this.stopWatching?.()
        this.stopWatching = null
      }
    }
  }

  private watchDayChange() {
    if (typeof window === "undefined") return () => {}
    let timer: number | undefined

    const scheduleMidnight = () => {
      const now = new Date()
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5)
      timer = window.setTimeout(() => {
        void this.refreshIfDayChanged()
        scheduleMidnight()
      }, nextMidnight.getTime() - now.getTime())
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void this.refreshIfDayChanged()
    }

    scheduleMidnight()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }

  private async refreshIfDayChanged() {
    if (this.state.status === "ready" && this.loadedDay !== dayKey(new Date())) await this.load({ silent: true })
  }

  getSnapshot = () => this.state

  private set(patch: Partial<WeekState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  private update(change: (week: Week) => Week, persist = true) {
    if (!this.state.week) return
    const week = change(this.state.week)
    this.set({ week })
    if (persist) writeCache(week, this.state.user)
  }

  ensureLoaded() {
    if (this.state.status === "idle") void this.load()
  }

  reset() {
    this.loadedDay = null
    this.set({ status: "idle", week: null, user: null, savedAt: null, fromCache: false })
  }

  // Busca a semana; sem conexão e com cache, mostra o cache marcado como fromCache
  async load({ silent = false }: { silent?: boolean } = {}) {
    if (!silent || !this.state.week) this.set({ status: "loading" })
    try {
      const [week, user] = await Promise.all([this.gateway.getWeek(), this.gateway.getCurrentUser().catch(() => null)])
      writeCache(week, user)
      this.loadedDay = dayKey(new Date())
      this.set({ status: "ready", week, user, savedAt: new Date().toISOString(), fromCache: false })
    } catch (error) {
      if (silent && this.state.week) return
      const cache = error instanceof ApiError && error.status === 0 ? readCache() : null
      if (cache) this.set({ status: "ready", ...cache, fromCache: true })
      else this.set({ status: "error" })
    }
  }

  // Marca a meta com atualização otimista: a contagem sobe na hora e volta se o servidor recusar
  async complete(goal: Goal) {
    const now = new Date()
    const day = parseDay(this.state.week?.today ?? dayKey(now))
    day.setHours(now.getHours(), now.getMinutes())
    const temp: Completion = { id: `temp-${crypto.randomUUID()}`, goalId: goal.id, completedAt: day.toISOString() }
    this.update((week) => ({ ...week, completions: [...week.completions, temp] }), false)
    try {
      const saved = await this.gateway.complete(goal.id)
      this.update((week) => ({ ...week, completions: week.completions.map((item) => (item.id === temp.id ? saved : item)) }))
      return saved
    } catch (error) {
      this.update((week) => ({ ...week, completions: week.completions.filter((item) => item.id !== temp.id) }), false)
      throw error
    }
  }

  async undo(completion: Completion) {
    this.update((week) => ({ ...week, completions: week.completions.filter((item) => item.id !== completion.id) }), false)
    try {
      await this.gateway.undo(completion.id)
      this.update((week) => week)
    } catch (error) {
      this.update((week) => ({ ...week, completions: [...week.completions, completion] }), false)
      throw error
    }
  }

  async createGoal(input: GoalInput) {
    const goal = await this.gateway.createGoal(input)
    this.update((week) => ({ ...week, goals: [...week.goals, goal] }))
    return goal
  }

  async updateGoal(id: string, input: GoalInput) {
    const goal = await this.gateway.updateGoal(id, input)
    this.update((week) => ({ ...week, goals: week.goals.map((item) => (item.id === id ? goal : item)) }))
    return goal
  }

  async deleteGoal(id: string) {
    await this.gateway.deleteGoal(id)
    this.update((week) => ({
      ...week,
      goals: week.goals.filter((goal) => goal.id !== id),
      completions: week.completions.filter((item) => item.goalId !== id),
    }))
  }
}

export const weekStore = new WeekStore(createGateway())

export function useWeek() {
  return useSyncExternalStore(weekStore.subscribe, weekStore.getSnapshot, weekStore.getSnapshot)
}
