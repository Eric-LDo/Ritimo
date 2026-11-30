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

// Escolhe a fonte de dados: a API quando NEXT_PUBLIC_GOALS_SOURCE=api, senão o protótipo em memória
function createGateway(): GoalsGateway {
  return process.env.NEXT_PUBLIC_GOALS_SOURCE === "api" ? new ApiGoalsGateway() : new DemoGoalsGateway()
}

function readCache(): { week: Week; user: CurrentUser | null; savedAt: string } | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    return raw ? JSON.parse(raw) : null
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

  constructor(private readonly gateway: GoalsGateway) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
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

  // Busca a semana; sem conexão e com cache, mostra o cache marcado como fromCache
  async load() {
    this.set({ status: "loading" })
    try {
      const [week, user] = await Promise.all([this.gateway.getWeek(), this.gateway.getCurrentUser().catch(() => null)])
      writeCache(week, user)
      this.set({ status: "ready", week, user, savedAt: new Date().toISOString(), fromCache: false })
    } catch (error) {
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
