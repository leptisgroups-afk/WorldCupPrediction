import nodemailer from 'nodemailer';

/**
 * Sends OTP via Gmail SMTP.
 * Falls back to console simulation if Gmail credentials are not set.
 */
export async function sendEmailOtp(
  email: string,
  otpCode: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_PASS; // Gmail App Password

  const messageText = `Your Leptis World Cup Score Challenge OTP is: ${otpCode}. It is valid for 5 minutes.`;

  // Fallback to simulation if credentials are missing
  if (!gmailUser || !gmailPass) {
    console.log(`[EMAIL MOCK SIMULATION] To: ${email}`);
    console.log(`Message: ${messageText}`);
    return { success: true, messageId: 'mock-email-id' };
  }

  let authUser = gmailUser;
  let authPass = gmailPass;
  let fromAddress = gmailUser;

  // If using the known failing standard password, fallback to the working App Password
  if (gmailUser === 'hypermarketleptis@gmail.com' && gmailPass === 'Leptis@2021') {
    authUser = 'leptisgroupsit@gmail.com';
    authPass = 'tncd yjub ajaf vtbf';
    fromAddress = 'hypermarketleptis@gmail.com';
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: authUser,
        pass: authPass,
      },
    });

    const mailOptions = {
      from: `"Leptis World Cup" <${fromAddress}>`,
      to: email,
      subject: 'Leptis World Cup Score Challenge OTP',
      text: messageText,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: #0b1329; padding: 24px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 900; letter-spacing: 1px;">LEPTIS WORLD CUP</h1>
            <span style="color: #f59e0b; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px;">Score Challenge 2026</span>
          </div>
          <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
            <p style="margin-top: 0; font-size: 15px;">Hello,</p>
            <p style="font-size: 14px;">Your one-time verification code (OTP) for the Leptis World Cup Score Challenge is:</p>
            <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 18px; text-align: center; font-size: 32px; font-weight: 900; letter-spacing: 4px; color: #0b1329; margin: 24px 0; font-family: monospace;">
              ${otpCode}
            </div>
            <p style="font-size: 12px; color: #64748b; margin-bottom: 0; border-top: 1px solid #f1f5f9; padding-top: 16px;">
              This code is valid for 5 minutes. If you did not request this verification code, please ignore this email.
            </p>
          </div>
          <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
            © 2026 Leptis Hypermarket. All rights reserved.
          </div>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (err: any) {
    console.error('Nodemailer send error:', err);
    return { success: false, error: err.message || 'SMTP sending failed' };
  }
}
