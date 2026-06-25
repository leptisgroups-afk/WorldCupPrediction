import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCustomerFromRequest } from '@/lib/auth';
import { getDynamicMatchStatus } from '@/lib/matchStatus';

export async function GET(req: NextRequest) {
  try {
    const customerPayload = getCustomerFromRequest(req);

    if (!customerPayload) {
      return NextResponse.json({ error: 'Unauthorized. Please register or verify OTP.' }, { status: 401 });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerPayload.id }
    });

    if (!customer || !customer.mobileVerified) {
      return NextResponse.json({ error: 'Access denied. Prediction features require successful OTP verification.' }, { status: 403 });
    }

    // Fetch matches that are not completed yet
    const matches = await prisma.match.findMany({
      where: {
        status: { not: 'completed' },
      },
      orderBy: { matchDateTime: 'asc' },
    });

    // Dynamically calculate status and filter for open ones
    const openMatches = matches
      .map((match) => ({
        ...match,
        computedStatus: getDynamicMatchStatus(match),
      }))
      .filter((match) => match.computedStatus === 'open');

    return NextResponse.json({
      success: true,
      matches: openMatches,
    });
  } catch (error: any) {
    console.error('Fetch open matches error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
