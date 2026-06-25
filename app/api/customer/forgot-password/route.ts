import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { generateOtpCode, hashOtpCode, checkOtpThrottling } from '@/lib/otp';
import { sendEmailOtp } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email address is required' }, { status: 400 });
    }

    // Find customer by email (case-insensitive)
    const customer = await prisma.customer.findFirst({
      where: {
        email: {
          equals: email.trim(),
          mode: 'insensitive'
        }
      }
    });

    if (!customer) {
      return NextResponse.json({ error: 'No account registered with this email address.' }, { status: 404 });
    }

    if (customer.status !== 'active') {
      return NextResponse.json({ error: 'This account is currently suspended. Please contact support.' }, { status: 403 });
    }

    // Check OTP throttling on customer's mobile number
    const throttleCheck = await checkOtpThrottling(customer.mobileNumber);
    if (!throttleCheck.allowed) {
      return NextResponse.json({ error: throttleCheck.reason }, { status: 429 });
    }

    // Invalidate previous pending OTPs
    await prisma.otpVerification.updateMany({
      where: {
        mobileNumber: customer.mobileNumber,
        status: 'pending'
      },
      data: { status: 'expired' }
    });

    // Generate new OTP
    const otpCode = generateOtpCode();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration

    // Save OtpVerification mapping it to customer's mobile number
    await prisma.otpVerification.create({
      data: {
        mobileNumber: customer.mobileNumber,
        otpCodeHash,
        otpCodePlain: otpCode,
        expiresAt,
        status: 'pending',
      }
    });

    // Log simulated verification
    console.log(`[FORGOT PASSWORD EMAIL OTP SIMULATION] To: ${email} | Code: ${otpCode} | Expires at: ${expiresAt.toISOString()}`);

    // Send the email OTP
    const emailDelivery = await sendEmailOtp(email.trim(), otpCode);

    if (!emailDelivery.success) {
      return NextResponse.json({ error: `Failed to send email OTP: ${emailDelivery.error || 'SMTP delivery failure'}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Password reset OTP has been sent to your email.',
      email: email.trim(),
      mockOtp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
      emailDelivery
    });
  } catch (error: any) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
