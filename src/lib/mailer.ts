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

async function sendGenericHtmlEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ sent: boolean; error?: string }> {
  const smtpUser = cleanEnv(process.env.SMTP_USER) || 'hostelconnectuganda@gmail.com';
  const smtpPass = cleanEnv(process.env.SMTP_PASS);
  const smtpHost = cleanEnv(process.env.SMTP_HOST) || 'smtp.gmail.com';
  const smtpPort = Number(cleanEnv(process.env.SMTP_PORT) || '465');

  if (!smtpPass || !params.to) {
    return { sent: false, error: 'SMTP or recipient email not configured.' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: `"Hostel Connect Uganda" <${smtpUser}>`,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return { sent: true };
  } catch (err: any) {
    console.error('Failed to send email:', err);
    return { sent: false, error: err?.message || 'Email delivery failed' };
  }
}

export async function sendBrokerInspectionEmail(params: {
  to: string;
  brokerName: string;
  studentName: string;
  studentPhone?: string;
  hostelName: string;
  campus: string;
  area: string;
  meetingDate: string;
  meetingTime: string;
  meetingLocation: string;
  feeUgx: number;
  paymentStatus: string;
  ref: string;
}) {
  const feeText = `UGX ${params.feeUgx.toLocaleString()}`;
  const payLabel =
    params.paymentStatus === 'paid'
      ? `Paid via Mobile Money (${feeText})`
      : `Pay on Tour (${feeText})`;

  return sendGenericHtmlEmail({
    to: params.to,
    subject: `New Inspection Request: ${params.hostelName} (${params.meetingDate} at ${params.meetingTime})`,
    text: `Hello ${params.brokerName},\n\nYou have a new hostel inspection request on Hostel Connect Uganda!\n\nBooking Ref: ${params.ref}\nHostel: ${params.hostelName} (${params.area}, ${params.campus})\nStudent: ${params.studentName}${params.studentPhone ? ` (${params.studentPhone})` : ''}\nDate & Time: ${params.meetingDate} at ${params.meetingTime}\nMeetup Spot: ${params.meetingLocation}\nPayment: ${payLabel}\n\nOpen your Broker Portal to view and manage this request.\n\n— Hostel Connect Uganda (Support: 0793919128)`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; background: #f8faff; border-radius: 16px; border: 1px solid #e2e8f0;">
        <h2 style="color: #0f3a98; margin: 0 0 6px; font-size: 20px;">New Inspection Request</h2>
        <p style="color: #64748b; font-size: 13px; margin: 0 0 18px;">Ref: <strong>${params.ref}</strong></p>
        <div style="background: #ffffff; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; font-size: 14px; color: #1e293b; line-height: 1.6;">
          <p style="margin-top: 0;">Hello <strong>${params.brokerName}</strong>,</p>
          <p>A student has booked an inspection with you through Hostel Connect Uganda:</p>
          <ul style="padding-left: 18px; color: #334155;">
            <li><strong>Hostel:</strong> ${params.hostelName} (${params.area}, ${params.campus})</li>
            <li><strong>Student:</strong> ${params.studentName}${params.studentPhone ? ` • ${params.studentPhone}` : ''}</li>
            <li><strong>Date &amp; Time:</strong> ${params.meetingDate} at ${params.meetingTime}</li>
            <li><strong>Meetup Location:</strong> ${params.meetingLocation}</li>
            <li><strong>Inspection Fee:</strong> ${payLabel}</li>
          </ul>
          <p style="margin-bottom: 0; color: #475569; font-size: 13px;">Sign in to your <strong>Broker Portal</strong> to confirm the meetup and track your wallet commissions.</p>
        </div>
        <p style="text-align: center; color: #94a3b8; font-size: 11px; margin-top: 16px;">Hostel Connect Uganda • Support: 0793919128</p>
      </div>
    `,
  });
}

export async function sendBrokerWalletCreditEmail(params: {
  to: string;
  brokerName: string;
  amountUgx: number;
  newBalanceUgx: number;
  reference: string;
  note?: string;
}) {
  const amtText = `UGX ${params.amountUgx.toLocaleString()}`;
  const balText = `UGX ${params.newBalanceUgx.toLocaleString()}`;

  return sendGenericHtmlEmail({
    to: params.to,
    subject: `Commission Received: ${amtText} added to your Hostel Connect Wallet`,
    text: `Hello ${params.brokerName},\n\nGood news! Hostel Connect Admin has credited ${amtText} to your Broker Wallet.\n\nReference: ${params.reference}\n${params.note ? `Note: ${params.note}\n` : ''}New Wallet Balance: ${balText}\n\nYou can withdraw your balance anytime to MTN MoMo or Airtel Money from your Broker Portal.\n\n— Hostel Connect Uganda`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; background: #f8faff; border-radius: 16px; border: 1px solid #e2e8f0;">
        <h2 style="color: #0f3a98; margin: 0 0 6px; font-size: 20px;">Commission Credited to Your Wallet</h2>
        <p style="color: #64748b; font-size: 13px; margin: 0 0 18px;">Ref: <strong>${params.reference}</strong></p>
        <div style="background: #ffffff; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; font-size: 14px; color: #1e293b; line-height: 1.6;">
          <p style="margin-top: 0;">Hello <strong>${params.brokerName}</strong>,</p>
          <p>Hostel Connect Admin has sent <strong style="color: #0f3a98;">${amtText}</strong> to your Broker Wallet.</p>
          ${params.note ? `<p style="color: #475569; font-size: 13px;"><strong>Note:</strong> ${params.note}</p>` : ''}
          <div style="background: #e8effc; border: 1px solid #bfdbfe; border-radius: 10px; padding: 12px 16px; margin: 16px 0; text-align: center;">
            <div style="font-size: 12px; color: #475569;">New Available Wallet Balance</div>
            <div style="font-size: 22px; font-weight: 700; color: #0f3a98;">${balText}</div>
          </div>
          <p style="margin-bottom: 0; color: #475569; font-size: 13px;">Open your <strong>Broker Portal → My Wallet</strong> anytime to withdraw to your MTN MoMo or Airtel Money number.</p>
        </div>
        <p style="text-align: center; color: #94a3b8; font-size: 11px; margin-top: 16px;">Hostel Connect Uganda • Support: 0793919128</p>
      </div>
    `,
  });
}

