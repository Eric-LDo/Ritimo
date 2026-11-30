import type { Mailer, PasswordResetEmail } from "../../src/shared/mail/mailer"

export class MemoryMailer implements Mailer {
  readonly sent: PasswordResetEmail[] = []

  async sendPasswordReset(email: PasswordResetEmail) {
    this.sent.push(email)
  }

  lastToken(): string | null {
    const last = this.sent.at(-1)
    return last ? new URL(last.link).searchParams.get("token") : null
  }
}
