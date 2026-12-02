export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

export interface EmailProvider {
  send(payload: EmailPayload): Promise<void>;
}

export class ConsoleEmailProvider implements EmailProvider {
  public readonly sent: EmailPayload[] = [];

  async send(payload: EmailPayload): Promise<void> {
    this.sent.push(payload);
    if (process.env.NODE_ENV !== 'test') {
      console.info(`[Email] To=${payload.to} Subject="${payload.subject}"`);
      // Hanya untuk pengembangan lokal: tampilkan isi email (tautan verifikasi/reset) di log.
      if (process.env.EMAIL_LOG_BODY === 'true') {
        console.info(`[Email] Body:\n${payload.text}`);
      }
    }
  }
}
