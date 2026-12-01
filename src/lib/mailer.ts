import nodemailer from 'nodemailer';

function cleanEnv(val?: string): string {
  return (val || '').trim().replace(/^["']|["']$/g, '').trim();
}

export async function sendPasswordResetEmail(params: {
  to: string;
  userName: string;
  code: string;
}): Promise<{ sent: boolean; error?: string }> {
  const smtpUser = cleanEnv(process.env.SMTP_USER) || 'hostelconnectuganda@gmail.com';
  const smtpPass = cleanEnv(process.env.SMTP_PASS);
  const smtpHost = cleanEnv(process.env.SMTP_HOST) || 'smtp.gmail.com';
  const smtpPort = Number(cleanEnv(process.env.SMTP_PORT) || '465');

  if (!smtpPass) {
    return {
      sent: false,
      error: 'Email delivery is not configured yet. Add SMTP_USER and SMTP_PASS (Gmail App Password) in environment variables.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"Hostel Connect Uganda" <${smtpUser}>`,
      to: params.to,
      subject: `${params.code} is your Hostel Connect Uganda recovery code`,
      text: `Hello ${params.userName},\n\nYour Hostel Connect Uganda password reset code is: ${params.code}\n\nThis code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.\n\n— Hostel Connect Uganda\nNeed help? Call or WhatsApp 0793919128`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #f8faff; border-radius: 16px; border: 1px solid #e2e8f0;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #0f3a98; margin: 0; font-size: 20px;">Hostel Connect Uganda</h2>
            <p style="color: #64748b; font-size: 13px; margin: 4px 0 0;">Account Password Recovery</p>
          </div>
          <div style="background: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0;">
            <p style="color: #1e293b; font-size: 14px; margin-top: 0;">Hello <strong>${params.userName}</strong>,</p>
            <p style="color: #475569; font-size: 14px; line-height: 1.5;">
              Use the 6-digit verification code below to reset your Hostel Connect Uganda password:
            </p>
            <div style="text-align: center; margin: 24px 0;">
              <span style="display: inline-block; font-size: 30px; font-weight: 700; letter-spacing: 8px; color: #0f3a98; background: #e8effc; padding: 14px 26px; border-radius: 12px; border: 1px solid #bfdbfe;">
                ${params.code}
              </span>
            </div>
            <p style="color: #64748b; font-size: 12px; margin-bottom: 0;">
              This code expires in <strong>15 minutes</strong>. If you didn&apos;t request this, you can safely ignore this email.
            </p>
          </div>
          <p style="text-align: center; color: #94a3b8; font-size: 11px; margin-top: 16px;">
            Hostel Connect Uganda • Support: 0793919128
          </p>
        </div>
      `,
    });

    return { sent: true };
  } catch (err: any) {
    console.error('Failed to send password reset email:', err);
    return {
      sent: false,
      error: err?.message || 'Failed to send recovery email. Check SMTP_USER and SMTP_PASS.',
    };
  }
}

