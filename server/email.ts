/**
 * Savora Email Provider Abstraction
 * Supports selectable providers (EmailJS for development/testing without a custom domain,
 * Resend for production/graduation deployment).
 */

export interface EmailOtpPayload {
  to: string;
  otp: string;
  fullName?: string;
  subject?: string;
}

export interface EmailSendResult {
  success: boolean;
  provider: string;
  messageId?: string;
  error?: string;
}

export interface EmailProvider {
  name: string;
  sendOtp(payload: EmailOtpPayload): Promise<EmailSendResult>;
}

/**
 * 1. Resend Email Provider (Production / Graduation)
 * Dispatches HTML transactional emails via Resend API
 */
export class ResendEmailProvider implements EmailProvider {
  public name = 'resend';

  async sendOtp(payload: EmailOtpPayload): Promise<EmailSendResult> {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      const err = 'RESEND_API_KEY environment variable is not configured.';
      if (process.env.NODE_ENV === 'production') {
        throw new Error(err);
      }
      return { success: false, provider: this.name, error: err };
    }

    const greeting = payload.fullName ? `Hello ${payload.fullName},` : 'Hello,';
    const subject = payload.subject || `Your SAVORA Verification Code: ${payload.otp}`;
    const textContent = `${greeting}\n\nYour one-time login verification code for SAVORA is: ${payload.otp}\n\nThis code will expire in 10 minutes.\nIf you did not request this code, please ignore this email.\n\nWarm regards,\nThe SAVORA Team`;

    // Determine valid sender email (avoid unverified public domains on Resend)
    let fromAddress = process.env.EMAIL_FROM || 'SAVORA Dining <onboarding@resend.dev>';
    if (
      fromAddress.includes('@gmail.com') ||
      fromAddress.includes('@yahoo.com') ||
      fromAddress.includes('@hotmail.com')
    ) {
      fromAddress = 'SAVORA Dining <onboarding@resend.dev>';
    }

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [payload.to],
          subject,
          text: textContent,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0c0c0c; color: #ffffff; padding: 40px; border-radius: 16px; max-width: 520px; margin: auto; border: 1px solid rgba(255,255,255,0.1);">
              <div style="text-align: center; margin-bottom: 24px;">
                <h1 style="color: #f59e0b; margin: 0; font-size: 24px; letter-spacing: 2px; text-transform: uppercase;">SAVORA</h1>
                <p style="color: #a1a1aa; font-size: 12px; margin-top: 4px;">Artisanal Culinary Dining</p>
              </div>
              <p style="font-size: 15px; line-height: 1.5; color: #e4e4e7;">${greeting}</p>
              <p style="font-size: 14px; color: #a1a1aa;">Use the single-use verification code below to complete your sign-in to SAVORA:</p>
              <div style="background-color: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
                <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #f59e0b; font-family: monospace;">${payload.otp}</span>
              </div>
              <p style="font-size: 12px; color: #71717a; text-align: center;">This code will expire in <strong>10 minutes</strong>. Never share this code with anyone.</p>
              <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 24px 0;" />
              <p style="font-size: 11px; color: #52525b; text-align: center; margin: 0;">SAVORA Fine Dining & Artisanal Delivery • Lagos, Nigeria</p>
            </div>
          `,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('[Email/Resend] Dispatch error status:', res.status, 'details:', errorData);

        if (res.status === 403 && errorData?.name === 'validation_error') {
          console.warn(
            `[Email/Resend] Sandbox notice: ${errorData.message}`
          );
        } else if (process.env.NODE_ENV === 'production') {
          throw new Error(`Resend email delivery failed: ${errorData?.message || res.statusText}`);
        }
        return {
          success: false,
          provider: this.name,
          error: errorData?.message || `HTTP ${res.status}: ${res.statusText}`,
        };
      }

      const resData = await res.json().catch(() => ({}));
      console.log(`[Email/Resend] Verification email sent to ${payload.to}. ID:`, resData?.id);
      return {
        success: true,
        provider: this.name,
        messageId: resData?.id,
      };
    } catch (err: any) {
      console.error('[Email/Resend] Network/dispatch error:', err?.message || err);
      if (process.env.NODE_ENV === 'production' && !err?.message?.includes('validation_error')) {
        throw err;
      }
      return {
        success: false,
        provider: this.name,
        error: err?.message || 'Network error connecting to Resend API',
      };
    }
  }
}

/**
 * 2. EmailJS Provider (Development / Testing without custom domain)
 * Dispatches verification emails via EmailJS REST API server-side.
 * Private keys and access tokens remain strictly server-side.
 */
export class EmailJSEmailProvider implements EmailProvider {
  public name = 'emailjs';

  async sendOtp(payload: EmailOtpPayload): Promise<EmailSendResult> {
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY || process.env.EMAILJS_USER_ID;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY || process.env.EMAILJS_ACCESS_TOKEN;

    if (!serviceId || !templateId || !publicKey) {
      const missing = [
        !serviceId && 'EMAILJS_SERVICE_ID',
        !templateId && 'EMAILJS_TEMPLATE_ID',
        !publicKey && 'EMAILJS_PUBLIC_KEY',
      ]
        .filter(Boolean)
        .join(', ');

      const errMsg = `EmailJS is selected but missing required configuration: ${missing}`;
      console.warn(`[Email/EmailJS] ${errMsg}`);
      return { success: false, provider: this.name, error: errMsg };
    }

    const greeting = payload.fullName ? `Hello ${payload.fullName},` : 'Hello,';
    const recipientName = payload.fullName || payload.to.split('@')[0];

    const templateParams: Record<string, any> = {
      to_email: payload.to,
      email: payload.to,
      to_name: recipientName,
      user_name: recipientName,
      name: recipientName,
      otp_code: payload.otp,
      otp: payload.otp,
      passcode: payload.otp,
      verification_code: payload.otp,
      greeting,
      message: `Your one-time login verification code for SAVORA is: ${payload.otp}. This code will expire in 10 minutes.`,
      subject: payload.subject || `Your SAVORA Verification Code: ${payload.otp}`,
      expires_in: '10 minutes',
      app_name: 'SAVORA Dining',
    };

    const requestBody: Record<string, any> = {
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: templateParams,
    };

    // If EmailJS accessToken (Private Key) is set, include it for server-side auth
    if (privateKey) {
      requestBody.accessToken = privateKey;
    }

    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: process.env.APP_URL || 'http://localhost:3000',
        },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => '');
        console.error('[Email/EmailJS] Send error status:', res.status, 'details:', errorText);
        // If EmailJS fails, attempt Resend fallback if RESEND_API_KEY is present
        if (process.env.RESEND_API_KEY) {
          console.log('[Email] Falling back to Resend provider after EmailJS error...');
          const resend = new ResendEmailProvider();
          return await resend.sendOtp(payload);
        }
        return {
          success: false,
          provider: this.name,
          error: `EmailJS error ${res.status}: ${errorText}`,
        };
      }

      console.log(`[Email/EmailJS] OTP email dispatched successfully to ${payload.to}`);
      return {
        success: true,
        provider: this.name,
      };
    } catch (err: any) {
      console.error('[Email/EmailJS] Network/dispatch error:', err?.message || err);
      return {
        success: false,
        provider: this.name,
        error: err?.message || 'Network error connecting to EmailJS API',
      };
    }
  }
}

/**
 * Returns the configured active email provider based on EMAIL_PROVIDER env variable.
 * Options: 'emailjs' | 'resend'
 * Defaults to 'emailjs' if EmailJS variables are set, or 'resend' if RESEND_API_KEY is present.
 */
export function getEmailProvider(): EmailProvider {
  const configuredProvider = process.env.EMAIL_PROVIDER?.toLowerCase().trim();

  if (configuredProvider === 'emailjs') {
    return new EmailJSEmailProvider();
  }

  if (configuredProvider === 'resend') {
    return new ResendEmailProvider();
  }

  // Auto-detect based on available credentials
  if (process.env.EMAILJS_SERVICE_ID && process.env.EMAILJS_TEMPLATE_ID) {
    return new EmailJSEmailProvider();
  }

  return new ResendEmailProvider();
}

/**
 * Unified email abstraction for sending OTP codes across the application.
 */
export async function sendOtpEmail(
  email: string,
  otp: string,
  fullName?: string
): Promise<EmailSendResult> {
  const provider = getEmailProvider();
  console.log(`[Email] Dispatching OTP to ${email} via [${provider.name}] provider`);

  const result = await provider.sendOtp({
    to: email,
    otp,
    fullName,
  });

  // Non-production logging for local developer visibility
  if (process.env.NODE_ENV !== 'production' && !result.success) {
    const maskedEmail = email.replace(/(.{2})(.*)(?=@)/, '$1***');
    console.log(`[Auth/OTP Dev Mode] Code for ${maskedEmail}: ${otp} (Expires in 10 mins)`);
  }

  return result;
}
