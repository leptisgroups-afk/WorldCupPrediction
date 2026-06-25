import { Buffer } from 'buffer';

export interface SendMessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Sends OTP via SMS and WhatsApp using Twilio API.
 * Falls back to console simulation if Twilio credentials are not set.
 */
export async function sendOtpMessage(
  mobileNumber: string,
  otpCode: string
): Promise<{ sms: SendMessageResult; whatsapp: SendMessageResult }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromSms = process.env.TWILIO_FROM_SMS;
  const fromWhatsApp = process.env.TWILIO_FROM_WHATSAPP; // e.g., "whatsapp:+14155238886"

  const messageText = `Your Leptis World Cup Score Challenge OTP is: ${otpCode}. It is valid for 5 minutes.`;

  const results = {
    sms: { success: false, error: 'Not attempted' } as SendMessageResult,
    whatsapp: { success: false, error: 'Not attempted' } as SendMessageResult
  };

  // If credentials are missing, run in mock simulation mode
  if (!accountSid || !authToken) {
    console.log(`[SMS & WHATSAPP MOCK SIMULATION]`);
    console.log(`To: ${mobileNumber}`);
    console.log(`Message: ${messageText}`);
    results.sms = { success: true, messageId: 'mock-sms-id' };
    results.whatsapp = { success: true, messageId: 'mock-whatsapp-id' };
    return results;
  }

  // Helper to send request to Twilio API
  const sendTwilioMessage = async (
    to: string,
    from: string,
    body: string
  ): Promise<SendMessageResult> => {
    try {
      const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          To: to,
          From: from,
          Body: body
        })
      });

      const data = await response.json();
      if (!response.ok) {
        return { success: false, error: data.message || `Twilio error ${response.status}` };
      }
      return { success: true, messageId: data.sid };
    } catch (err: any) {
      return { success: false, error: err.message || 'Unknown network error' };
    }
  };

  // 1. Send SMS Text Message
  if (fromSms) {
    results.sms = await sendTwilioMessage(mobileNumber, fromSms, messageText);
  } else {
    results.sms = { success: false, error: 'TWILIO_FROM_SMS env variable not configured' };
  }

  // 2. Send WhatsApp Message
  if (fromWhatsApp) {
    // Format to check if prefixed with "whatsapp:"
    const formattedFrom = fromWhatsApp.startsWith('whatsapp:') ? fromWhatsApp : `whatsapp:${fromWhatsApp}`;
    const formattedTo = mobileNumber.startsWith('whatsapp:') ? mobileNumber : `whatsapp:${mobileNumber}`;
    results.whatsapp = await sendTwilioMessage(formattedTo, formattedFrom, messageText);
  } else {
    results.whatsapp = { success: false, error: 'TWILIO_FROM_WHATSAPP env variable not configured' };
  }

  return results;
}
