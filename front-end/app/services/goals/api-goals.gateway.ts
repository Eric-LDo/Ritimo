import type { Completion, CurrentUser, Goal, GoalInput, Week } from "@/app/types/goals"
import { ApiError } from "@/app/lib/auth-helpers"
import { ApiService } from "../api/api.service"
import { goalErrorCodes, type GoalsGateway } from "./goals.gateway"

async function send(request: () => Promise<Response>) {
  try {
    return await request()
  } catch {
    throw new ApiError(0, goalErrorCodes.offline, "Sem conexão")
  }
}

async function parseError(response: Response) {
  const body = (await response.json().catch(() => ({}))) as { code?: string; message?: string }
  return new ApiError(response.status, body.code, body.message)
}

async function request<T>(call: () => Promise<Response>): Promise<T> {
  const response = await send(call)
  if (!response.ok) throw await parseError(response)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

// Implementação HTTP do GoalsGateway com as rotas previstas para o back de metas
export class ApiGoalsGateway implements GoalsGateway {
  getCurrentUser() {
    return request<CurrentUser>(() => ApiService.get("/users/me"))
  }

  getWeek() {
    return request<Week>(() => ApiService.get("/goals/week"))
  }

  createGoal(input: GoalInput) {
    return request<Goal>(() => ApiService.post("/goals", input))
  }

  updateGoal(id: string, input: GoalInput) {
    return request<Goal>(() => ApiService.patch(`/goals/${id}`, input))
  }

  deleteGoal(id: string) {
    return request<void>(() => ApiService.delete(`/goals/${id}`))
  }

  complete(goalId: string) {
    return request<Completion>(() => ApiService.post(`/goals/${goalId}/completions`, {}))
  }

  undo(completionId: string) {
    return request<void>(() => ApiService.delete(`/completions/${completionId}`))
  }
}
