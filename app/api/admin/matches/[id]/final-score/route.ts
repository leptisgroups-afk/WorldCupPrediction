import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';
import { updatePredictionExactScores } from '@/lib/footballApi';

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(req: NextRequest, { params }: Props) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { teamAScore, teamBScore } = body;

    if (teamAScore === undefined || teamBScore === undefined) {
      return NextResponse.json({ error: 'Team A score and Team B score are required' }, { status: 400 });
    }

    const scoreA = parseInt(teamAScore);
    const scoreB = parseInt(teamBScore);

    if (isNaN(scoreA) || isNaN(scoreB) || scoreA < 0 || scoreB < 0) {
      return NextResponse.json({ error: 'Scores must be non-negative integers' }, { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id }
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    // Update match score in transaction alongside prediction updates & admin log
    const updatedMatch = await prisma.$transaction(async (tx) => {
      const updated = await tx.match.update({
        where: { id },
        data: {
          teamAScore: scoreA,
          teamBScore: scoreB,
          status: 'completed',
        }
      });

      // Fetch predictions and update their correct/incorrect status
      const predictions = await tx.prediction.findMany({
        where: { matchId: id }
      });

      for (const pred of predictions) {
        const isCorrect = pred.predictedTeamAScore === scoreA && pred.predictedTeamBScore === scoreB;
        await tx.prediction.update({
          where: { id: pred.id },
          data: {
            isCorrect,
            status: 'calculated'
          }
        });
      }

      await tx.adminLog.create({
        data: {
          adminId: admin.id,
          action: 'enter_match_score',
          module: 'matches',
          details: `Entered final score for match ${id} (${match.teamA} vs ${match.teamB}): ${scoreA}-${scoreB}`,
          ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
        }
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: 'Scores updated and predictions calculated successfully.',
      match: updatedMatch,
    });
  } catch (error: any) {
    console.error('Admin enter final score error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
