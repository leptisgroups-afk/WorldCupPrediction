import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

type Props = {
  params: Promise<{
    matchId: string;
  }>;
};

export async function POST(req: NextRequest, { params }: Props) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { matchId } = await params;
    const body = await req.json();
    const { prize } = body;

    if (!prize) {
      return NextResponse.json({ error: 'Prize description is required' }, { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    // Rule: Match must be completed (final scores entered)
    if (match.teamAScore === null || match.teamBScore === null) {
      return NextResponse.json({ error: 'Cannot run lucky draw. Match scores have not been finalized yet.' }, { status: 400 });
    }

    // Rule: Draw has not already been completed for that match
    const existingActiveWinner = await prisma.winner.findFirst({
      where: {
        matchId,
        status: 'active'
      }
    });

    if (existingActiveWinner) {
      return NextResponse.json({ error: 'A lucky draw winner has already been selected for this match.' }, { status: 400 });
    }

    // Get all correct predictions for this match (isCorrect: true)
    const correctPredictions = await prisma.prediction.findMany({
      where: {
        matchId,
        isCorrect: true,
      },
      include: {
        customer: true,
      }
    });

    if (correctPredictions.length === 0) {
      return NextResponse.json({ error: 'No correct score predictions found for this match. Lucky draw cannot be run.' }, { status: 400 });
    }

    // Random Selection
    const randomIndex = Math.floor(Math.random() * correctPredictions.length);
    const selectedPrediction = correctPredictions[randomIndex];

    // Save Winner in transaction alongside audit log
    const winner = await prisma.$transaction(async (tx) => {
      // If there was a replaced or cancelled winner, we can have multiple winner rows, 
      // but only one can be active.
      const newWinner = await tx.winner.create({
        data: {
          matchId,
          customerId: selectedPrediction.customerId,
          predictionId: selectedPrediction.id,
          selectedByAdmin: admin.name,
          prize,
          status: 'active'
        },
        include: {
          customer: true,
          match: true,
          prediction: true,
        }
      });

      await tx.adminLog.create({
        data: {
          adminId: admin.id,
          action: 'run_lucky_draw',
          module: 'draw',
          details: `Executed lucky draw for match ${matchId}. Winner: ${newWinner.customer.fullName} (${newWinner.customer.mobileNumber}). Pool size: ${correctPredictions.length} correct predictors.`,
          ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
        }
      });

      return newWinner;
    });

    return NextResponse.json({
      success: true,
      message: 'Lucky draw executed successfully!',
      winner: {
        id: winner.id,
        drawDate: winner.drawDate,
        prize: winner.prize,
        selectedByAdmin: winner.selectedByAdmin,
        customerName: winner.customer.fullName,
        customerMobile: winner.customer.mobileNumber,
        customerBill: winner.customer.billNumber,
        prediction: `${winner.prediction.predictedTeamAScore}-${winner.prediction.predictedTeamBScore}`,
        finalScore: `${winner.match.teamAScore}-${winner.match.teamBScore}`,
      }
    });
  } catch (error: any) {
    console.error('Lucky draw execution error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
