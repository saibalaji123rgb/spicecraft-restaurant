import nodemailer from "nodemailer";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: {
    filename: string;
    content: Buffer;
  }[];
}

export interface EmailProvider {
  send(options: SendEmailOptions): Promise<boolean>;
}

/**
 * Gmail (SMTP) Nodemailer Provider
 * Used for development and testing using standard Gmail SMTP and an App Password.
 */
class GmailProvider implements EmailProvider {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    const host = process.env.SMTP_HOST || "smtp.gmail.com";
    const port = parseInt(process.env.SMTP_PORT || "587", 10);
    const secure = port === 465; // true for port 465, false for 587 or other ports

    if (!user || !pass) {
      console.warn(
        "[EmailService] ⚠️ Gmail credentials (EMAIL_USER/EMAIL_PASS) are not set. " +
        "Emails will be logged to the console instead of sending."
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  async send(options: SendEmailOptions): Promise<boolean> {
    const fromName = process.env.EMAIL_FROM_NAME || "SpiceCraft";
    const fromEmail = process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_USER || "no-reply@spicecraft.com";

    // Fallback to console logger if transporter is not initialized (no credentials)
    if (!this.transporter) {
      console.log("\n" + "=".repeat(60));
      console.log(`📧 [MOCK GMAIL DISPATCH] TO: ${options.to}`);
      console.log(`FROM: "${fromName}" <${fromEmail}>`);
      console.log(`SUBJECT: ${options.subject}`);
      console.log(`ATTACHMENTS: ${options.attachments?.map((att) => att.filename).join(", ") || "None"}`);
      console.log("-".repeat(60));
      console.log(options.text || "HTML Content (see HTML details)");
      console.log("=" + "=".repeat(59) + "\n");
      return true;
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: options.to,
        subject: options.subject,
        text: options.text || "",
        html: options.html,
        attachments: options.attachments,
      });
      console.log(`[EmailService] ✅ Email sent via Gmail SMTP to ${options.to}. MessageId: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error(`[EmailService] ❌ Failed to send email via Gmail SMTP to ${options.to}:`, error);
      return false;
    }
  }
}

/**
 * Brevo (Sendinblue) HTTP API Provider
 */
class BrevoProvider implements EmailProvider {
  async send(options: SendEmailOptions): Promise<boolean> {
    const apiKey = process.env.BREVO_API_KEY;
    const fromName = process.env.EMAIL_FROM_NAME || "SpiceCraft";
    const fromEmail = process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_FROM_ADDRESS || "saibalajidasari123@gmail.com";

    if (!apiKey) {
      console.error("[EmailService] ❌ Brevo API key (BREVO_API_KEY) is not configured.");
      return false;
    }

    try {
      const bodyPayload: any = {
        sender: { name: fromName, email: fromEmail },
        to: [{ email: options.to }],
        subject: options.subject,
        htmlContent: options.html,
        textContent: options.text,
      };

      if (options.attachments && options.attachments.length > 0) {
        bodyPayload.attachment = options.attachments.map((att) => ({
          name: att.filename,
          content: att.content.toString("base64"),
        }));
      }

      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "content-type": "application/json",
          "accept": "application/json",
        },
        body: JSON.stringify(bodyPayload),
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`[EmailService] ✅ Email sent via Brevo to ${options.to}. MessageId: ${result.messageId}`);
        return true;
      } else {
        const errorText = await response.text();
        console.error(`[EmailService] ❌ Brevo API error (${response.status}):`, errorText);
        return false;
      }
    } catch (error) {
      console.error(`[EmailService] ❌ Brevo email dispatch failed to ${options.to}:`, error);
      return false;
    }
  }
}

/**
 * Resend HTTP API Provider
 */
class ResendProvider implements EmailProvider {
  async send(options: SendEmailOptions): Promise<boolean> {
    const apiKey = process.env.RESEND_API_KEY;
    const fromName = process.env.EMAIL_FROM_NAME || "SpiceCraft";
    const fromEmail = "onboarding@resend.dev";

    if (!apiKey) {
      console.error("[EmailService] ❌ Resend API key (RESEND_API_KEY) is not configured.");
      return false;
    }

    try {
      const bodyPayload: any = {
        from: `${fromName} <${fromEmail}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      };

      if (options.attachments && options.attachments.length > 0) {
        bodyPayload.attachments = options.attachments.map((att) => ({
          filename: att.filename,
          content: att.content.toString("base64"),
        }));
      }

      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`[EmailService] ✅ Email sent via Resend to ${options.to}. ID: ${result.id}`);
        return true;
      } else {
        const errorText = await response.text();
        console.error(`[EmailService] ❌ Resend API error (${response.status}):`, errorText);
        return false;
      }
    } catch (error) {
      console.error(`[EmailService] ❌ Resend email dispatch failed to ${options.to}:`, error);
      return false;
    }
  }
}

/**
 * Email Service Router Factory
 */
class EmailService {
  private getProvider(): EmailProvider {
    const providerType = (process.env.EMAIL_PROVIDER || "gmail").toLowerCase();
    switch (providerType) {
      case "brevo":
        return new BrevoProvider();
      case "resend":
        return new ResendProvider();
      case "gmail":
      default:
        return new GmailProvider();
    }
  }

  async sendEmail(options: SendEmailOptions): Promise<boolean> {
    const provider = this.getProvider();
    return provider.send(options);
  }
}

export const emailService = new EmailService();
