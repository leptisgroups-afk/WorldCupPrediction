import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { canonicalizeMobileNumber, validateUaeMobile } from '@/lib/validation';
import { generateOtpCode, hashOtpCode, checkOtpThrottling } from '@/lib/otp';
import { sendOtpMessage } from '@/lib/sms';
import { sendEmailOtp } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mobileNumber } = body;

    if (!mobileNumber) {
      return NextResponse.json({ error: 'Mobile number is required' }, { status: 400 });
    }

    if (!validateUaeMobile(mobileNumber)) {
      return NextResponse.json({ error: 'Invalid UAE mobile number format' }, { status: 400 });
    }

    const canonicalMobile = canonicalizeMobileNumber(mobileNumber);

    // Verify if customer exists
    const customer = await prisma.customer.findFirst({
      where: { mobileNumber: canonicalMobile }
    });

    if (!customer) {
      return NextResponse.json({ error: 'No customer registered under this mobile number.' }, { status: 404 });
    }

    // Check throttling rules
    const throttleCheck = await checkOtpThrottling(canonicalMobile);
    if (!throttleCheck.allowed) {
      return NextResponse.json({ error: throttleCheck.reason }, { status: 429 });
    }

    // Invalidate previous pending OTPs
    await prisma.otpVerification.updateMany({
      where: {
        mobileNumber: canonicalMobile,
        status: 'pending'
      },
      data: { status: 'expired' }
    });

    // Generate new OTP
    const otpCode = generateOtpCode();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration

    // Save OtpVerification
    await prisma.otpVerification.create({
      data: {
        mobileNumber: canonicalMobile,
        otpCodeHash,
        otpCodePlain: otpCode,
        expiresAt,
        status: 'pending',
      }
    });

    // Log the OTP code (mocking SMS delivery)
    console.log(`[SMS OTP RESEND SIMULATION] To: ${canonicalMobile} | Code: ${otpCode} | Expires at: ${expiresAt.toISOString()}`);

    // Send the real SMS & WhatsApp if Twilio credentials are set
    const delivery = await sendOtpMessage(canonicalMobile, otpCode);

    // Send the email OTP if customer profile has an email registered
    let emailDelivery = null;
    if (customer.email) {
      emailDelivery = await sendEmailOtp(customer.email, otpCode);
    }

    return NextResponse.json({
      success: true,
      message: 'OTP resent successfully. Please check your SMS, WhatsApp, and Email.',
      mobileNumber: canonicalMobile,
      mockOtp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
      delivery,
      emailDelivery
    });
  } catch (error: any) {
    console.error('Resend OTP error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
