import { Elysia, t } from "elysia"
import type { PasswordResetService } from "./password-reset.service"

const forgotBody = t.Object({ email: t.String({ format: "email", maxLength: 254 }) })
const token = t.String({ minLength: 1, maxLength: 200 })
const validateBody = t.Object({ token })
const resetBody = t.Object({ token, password: t.String({ minLength: 8, maxLength: 128 }) })

export function passwordResetController(passwordResetService: PasswordResetService) {
  return (
    new Elysia()
      .post(
        "/forgot-password",
        async ({ body }) => {
          await passwordResetService.request(body.email)
          return { message: "if the email is registered, a reset link was sent" }
        },
        { body: forgotBody },
      )

      .post("/reset-password/validate", ({ body }) => passwordResetService.validate(body.token), { body: validateBody })

      .post(
        "/reset-password",
        async ({ body }) => {
          await passwordResetService.reset(body.token, body.password)
          return { message: "password changed" }
        },
        { body: resetBody },
      )
  )
}
