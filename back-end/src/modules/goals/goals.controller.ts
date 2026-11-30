import { Elysia, t } from "elysia"
import { authGuard } from "../../shared/http/auth-guard"
import type { TokenService } from "../auth/token.service"
import { MAX_GOAL_NAME_LENGTH } from "./goal-name"
import { MAX_TARGET, MIN_TARGET, type GoalService } from "./goal.service"

const name = t.String({ minLength: 1, maxLength: MAX_GOAL_NAME_LENGTH })
const target = t.Integer({ minimum: MIN_TARGET, maximum: MAX_TARGET })
const goalBody = t.Object({ name, target })
const goalChangesBody = t.Object({ name: t.Optional(name), target: t.Optional(target) })
const idParams = t.Object({ id: t.String({ format: "uuid" }) })

// Rotas das metas, todas protegidas pelo access token. O controller só traduz HTTP; as regras ficam no GoalService
export function goalsController(goalService: GoalService, tokens: TokenService) {
  return (
    new Elysia()
      .use(authGuard(tokens))
      .get("/goals/week", ({ userId }) => goalService.getWeek(userId))

      .post(
        "/goals",
        async ({ userId, body, set }) => {
          const goal = await goalService.create(userId, body)
          set.status = 201
          return goal
        },
        { body: goalBody },
      )

      .patch("/goals/:id", ({ userId, params, body }) => goalService.update(userId, params.id, body), {
        params: idParams,
        body: goalChangesBody,
      })

      .delete(
        "/goals/:id",
        async ({ userId, params, set }) => {
          await goalService.delete(userId, params.id)
          set.status = 204
        },
        { params: idParams },
      )

      .post(
        "/goals/:id/completions",
        async ({ userId, params, set }) => {
          const completion = await goalService.complete(userId, params.id)
          set.status = 201
          return completion
        },
        { params: idParams },
      )

      .delete(
        "/completions/:id",
        async ({ userId, params, set }) => {
          await goalService.undo(userId, params.id)
          set.status = 204
        },
        { params: idParams },
      )
  )
}
