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
      return NextResponse.json({ error: 'Access denied. You must verify your mobile OTP to view predictions.' }, { status: 403 });
    }

    // Fetch predictions joined with match details
    const predictions = await prisma.prediction.findMany({
      where: { customerId: customer.id },
      include: {
        match: true,
      },
      orderBy: { submittedAt: 'desc' },
    });

    const formattedPredictions = predictions.map((pred) => {
      const matchStatus = getDynamicMatchStatus(pred.match);
      return {
        id: pred.id,
        predictedTeamAScore: pred.predictedTeamAScore,
        predictedTeamBScore: pred.predictedTeamBScore,
        submittedAt: pred.submittedAt,
        isCorrect: pred.isCorrect,
        status: pred.status,
        match: {
          id: pred.match.id,
          teamA: pred.match.teamA,
          teamB: pred.match.teamB,
          teamAFlag: pred.match.teamAFlag,
          teamBFlag: pred.match.teamBFlag,
          matchDateTime: pred.match.matchDateTime,
          stage: pred.match.stage,
          venue: pred.match.venue,
          teamAScore: pred.match.teamAScore,
          teamBScore: pred.match.teamBScore,
          status: matchStatus,
        }
      };
    });

    return NextResponse.json({
      success: true,
      predictions: formattedPredictions,
    });
  } catch (error: any) {
    console.error('Fetch customer predictions error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
