import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const winners = await prisma.winner.findMany({
      include: {
        customer: true,
        match: true,
        prediction: true,
      },
      orderBy: { drawDate: 'desc' },
    });

    const formattedWinners = winners.map((w) => ({
      id: w.id,
      drawDate: w.drawDate,
      prize: w.prize,
      status: w.status,
      selectedByAdmin: w.selectedByAdmin,
      createdAt: w.createdAt,
      customer: {
        id: w.customer.id,
        fullName: w.customer.fullName,
        mobileNumber: w.customer.mobileNumber,
        billNumber: w.customer.billNumber,
        emirate: w.customer.emirate,
        city: w.customer.city,
        area: w.customer.area,
      },
      match: {
        id: w.match.id,
        teamA: w.match.teamA,
        teamB: w.match.teamB,
        matchDateTime: w.match.matchDateTime,
        teamAScore: w.match.teamAScore,
        teamBScore: w.match.teamBScore,
      },
      prediction: {
        id: w.prediction.id,
        predictedTeamAScore: w.prediction.predictedTeamAScore,
        predictedTeamBScore: w.prediction.predictedTeamBScore,
      }
    }));

    return NextResponse.json({
      success: true,
      winners: formattedWinners,
    });
  } catch (error: any) {
    console.error('Admin fetch winners error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
