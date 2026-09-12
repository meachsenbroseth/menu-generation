import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

@Injectable()
export class MailerService {
  private readonly transporter: Transporter;
  private readonly mailFrom: string;
  private readonly frontendUrl: string;

  constructor(private readonly config: ConfigService) {
    this.mailFrom = config.get<string>('MAIL_FROM') ?? 'MenuGen Pro <noreply@menugen.pro>';
    this.frontendUrl = config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173';

    const host = config.get<string>('SMTP_HOST');
    const user = config.get<string>('SMTP_USER');

    if (host && user) {
      this.transporter = nodemailer.createTransport({
        host,
        port: config.get<number>('SMTP_PORT') ?? 587,
        auth: {
          user,
          pass: config.get<string>('SMTP_PASS') ?? '',
        },
      });
    } else {
      // Local dev fallback: stream transport — output goes to console
      this.transporter = nodemailer.createTransport({ streamTransport: true, newline: 'unix' });
    }
  }

  async sendPasswordResetEmail(to: string, rawToken: string): Promise<void> {
    const resetUrl = `${this.frontendUrl}/reset-password/${rawToken}`;

    await this.transporter.sendMail({
      from: this.mailFrom,
      to,
      subject: 'Reset your MenuGen Pro password',
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
          <h2 style="margin-bottom: 8px; color: #111827;">Reset your password</h2>
          <p style="color: #6b7280; margin-bottom: 24px;">
            Click the button below to set a new password. This link expires in <strong>1 hour</strong>.
          </p>
          <a
            href="${resetUrl}"
            style="display: inline-block; padding: 12px 24px; background-color: #111827; color: #fff;
                   border-radius: 6px; text-decoration: none; font-weight: 600;"
          >
            Reset password
          </a>
          <p style="margin-top: 24px; color: #9ca3af; font-size: 13px;">
            If you did not request a password reset, you can safely ignore this email.
          </p>
          <hr style="margin-top: 32px; border: none; border-top: 1px solid #e5e7eb;" />
          <p style="font-size: 12px; color: #9ca3af;">
            Or copy this link: <a href="${resetUrl}" style="color: #6b7280;">${resetUrl}</a>
          </p>
        </div>
      `,
    });

    // In dev (stream transport) log the reset URL so the developer can use it
    const noSmtp = !this.config.get<string>('SMTP_HOST') || !this.config.get<string>('SMTP_USER');
    if (noSmtp) {
      console.log('\n[MailerService] Password reset URL (dev fallback):', resetUrl, '\n');
    }
  }
}
