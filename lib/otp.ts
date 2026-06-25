import crypto from 'crypto';
import { prisma } from './db';
import { OtpStatus } from '../generated/client/enums';

export function generateOtpCode(): string {
  // Generate 6 digit secure code
  return crypto.randomInt(100000, 999999).toString();
}

export function hashOtpCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export interface OtpCheckResult {
  allowed: boolean;
  reason?: string;
  cooldownRemaining?: number;
}

/**
 * Checks if a mobile number is allowed to request a new OTP.
 * Rules:
 * - Resend allowed only after 60 seconds.
 * - Block if there are too many pending requests (e.g. rate limit of 5 OTPs within 15 minutes to prevent spam).
 */
export async function checkOtpThrottling(mobileNumber: string): Promise<OtpCheckResult> {
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
  
  // Find the last OTP requested for this mobile number
  const lastOtp = await prisma.otpVerification.findFirst({
    where: { mobileNumber },
    orderBy: { createdAt: 'desc' }
  });

  if (lastOtp) {
    const elapsedSeconds = Math.floor((Date.now() - lastOtp.createdAt.getTime()) / 1000);
    if (elapsedSeconds < 60) {
      return {
        allowed: false,
        reason: `Please wait ${60 - elapsedSeconds} seconds before requesting a new OTP.`,
        cooldownRemaining: 60 - elapsedSeconds
      };
    }
  }

  // Count recent requests to prevent spam
  const recentOtpCount = await prisma.otpVerification.count({
    where: {
      mobileNumber,
      createdAt: { gte: fifteenMinutesAgo }
    }
  });

  if (recentOtpCount >= 5) {
    return {
      allowed: false,
      reason: 'Too many OTP requests. Please try again in 15 minutes.'
    };
  }

  return { allowed: true };
}
