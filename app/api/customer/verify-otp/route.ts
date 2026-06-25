import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashOtpCode } from '@/lib/otp';
import { signJwt } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mobileNumber, otpCode } = body;

    if (!mobileNumber || !otpCode) {
      return NextResponse.json({ error: 'Mobile number and OTP code are required' }, { status: 400 });
    }

    // Find the latest pending OTP verification for this number
    const pendingVerification = await prisma.otpVerification.findFirst({
      where: {
        mobileNumber,
        status: 'pending',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!pendingVerification) {
      return NextResponse.json({ error: 'No pending OTP verification found. Please request a new OTP.' }, { status: 404 });
    }

    // Check expiration
    if (new Date() > pendingVerification.expiresAt) {
      await prisma.otpVerification.update({
        where: { id: pendingVerification.id },
        data: { status: 'expired' },
      });
      return NextResponse.json({ error: 'OTP has expired. Please request a new OTP.' }, { status: 400 });
    }

    // Check attempts limit
    if (pendingVerification.attempts >= 3) {
      await prisma.otpVerification.update({
        where: { id: pendingVerification.id },
        data: { status: 'blocked' },
      });
      return NextResponse.json({ error: 'Too many incorrect attempts. This OTP has been blocked. Please request a new OTP.' }, { status: 400 });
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

      // Activate customer
      const customer = await prisma.customer.findFirst({
        where: { mobileNumber },
      });

      if (!customer) {
        return NextResponse.json({ error: 'Customer record not found.' }, { status: 404 });
      }

      const updatedCustomer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          mobileVerified: true,
          otpVerifiedAt: now,
        },
      });

      // Sign customer session JWT
      const tokenPayload = {
        id: updatedCustomer.id,
        fullName: updatedCustomer.fullName,
        mobileNumber: updatedCustomer.mobileNumber,
        billNumber: updatedCustomer.billNumber,
      };
      
      const token = signJwt(tokenPayload);

      // Create response and set cookie
      const response = NextResponse.json({
        success: true,
        message: 'OTP verified successfully. Your account is now active.',
        customer: tokenPayload,
      });

      // Set JWT cookie (HTTP-only, secure, samesite)
      response.cookies.set('customer_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60, // 7 days
        path: '/',
      });

      return response;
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
    console.error('OTP Verification error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
