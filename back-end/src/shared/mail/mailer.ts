import type { Logger } from "../logger"

export type PasswordResetEmail = {
  to: string
  name: string
  link: string
  expiresInMinutes: number
}

// Contrato de envio de e-mail; o service de recuperação de senha depende dele, não de um provedor específico
export interface Mailer {
  sendPasswordReset(email: PasswordResetEmail): Promise<void>
}

// Mailer de desenvolvimento: escreve o link no log em vez de enviar. Em produção não expõe o link e avisa que falta um provedor
export class LogMailer implements Mailer {
  constructor(
    private readonly logger: Logger,
    private readonly exposeLinks: boolean,
  ) {}

  async sendPasswordReset(email: PasswordResetEmail): Promise<void> {
    if (!this.exposeLinks) {
      this.logger.warn("nenhum provedor de e-mail configurado: e-mail de recuperação não enviado", { to: email.to })
      return
    }
    this.logger.info("e-mail de recuperação de senha", { to: email.to, link: email.link, expiresInMinutes: email.expiresInMinutes })
  }
}
