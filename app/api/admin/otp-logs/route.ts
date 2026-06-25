import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const otpLogs = await prisma.otpVerification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100, // Limit to recent 100 entries for efficiency
    });

    return NextResponse.json({
      success: true,
      otpLogs,
    });
  } catch (error: any) {
    console.error('Admin fetch OTP logs error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
