import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashOtpCode } from '@/lib/otp';
import { hashPassword } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, otpCode, newPassword } = body;

    if (!email || !otpCode || !newPassword) {
      return NextResponse.json({ error: 'Email, OTP code, and new password are required' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters long' }, { status: 400 });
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

    // Find the latest pending OTP verification for the customer's mobile number
    const pendingVerification = await prisma.otpVerification.findFirst({
      where: {
        mobileNumber: customer.mobileNumber,
        status: 'pending',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!pendingVerification) {
      return NextResponse.json({ error: 'No pending OTP verification found. Please request a new code.' }, { status: 404 });
    }

    // Check expiration
    if (new Date() > pendingVerification.expiresAt) {
      await prisma.otpVerification.update({
        where: { id: pendingVerification.id },
        data: { status: 'expired' },
      });
      return NextResponse.json({ error: 'OTP has expired. Please request a new code.' }, { status: 400 });
    }

    // Check attempts limit
    if (pendingVerification.attempts >= 3) {
      await prisma.otpVerification.update({
        where: { id: pendingVerification.id },
        data: { status: 'blocked' },
      });
      return NextResponse.json({ error: 'Too many incorrect attempts. This OTP has been blocked. Please request a new code.' }, { status: 400 });
    }

    const hashedInput = hashOtpCode(otpCode);

    if (pendingVerification.otpCodeHash === hashedInput) {
      const now = new Date();
      
      // Update OTP status
      await prisma.otpVerification.update({
        where: { id: pendingVerification.id },
        data: {
          status: 'verified',
          verifiedAt: now,
        },
      });

      // Hash and update customer password
      const hashedPassword = await hashPassword(newPassword);

      await prisma.customer.update({
        where: { id: customer.id },
        data: {
          passwordHash: hashedPassword,
          mobileVerified: true,
          otpVerifiedAt: now,
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Password reset successful! You can now log in with your new password.',
      });
    } else {
      // Increment attempts
      const newAttempts = pendingVerification.attempts + 1;
      const willBeBlocked = newAttempts >= 3;
      
      await prisma.otpVerification.update({
        where: { id: pendingVerification.id },
        data: {
          attempts: newAttempts,
          status: willBeBlocked ? 'blocked' : 'pending',
        },
      });

      const remainingAttempts = 3 - newAttempts;
      
      return NextResponse.json({
        error: willBeBlocked 
          ? 'Incorrect OTP. You have reached the maximum attempts. This OTP has been blocked.'
          : `Incorrect OTP. You have ${remainingAttempts} attempts remaining.`,
        remainingAttempts
      }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
