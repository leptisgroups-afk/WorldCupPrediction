import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCustomerFromRequest } from '@/lib/auth';
import { getDynamicMatchStatus } from '@/lib/matchStatus';

export async function POST(req: NextRequest) {
  try {
    const customerPayload = getCustomerFromRequest(req);

    if (!customerPayload) {
      return NextResponse.json({ error: 'Unauthorized. Please register or verify OTP.' }, { status: 401 });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerPayload.id }
    });

    if (!customer || !customer.mobileVerified) {
      return NextResponse.json({ error: 'Access denied. You must verify your mobile OTP to submit predictions.' }, { status: 403 });
    }

    const body = await req.json();
    const { matchId, predictedTeamAScore, predictedTeamBScore } = body;

    if (!matchId || predictedTeamAScore === undefined || predictedTeamBScore === undefined) {
      return NextResponse.json({ error: 'Match ID and predicted scores are required' }, { status: 400 });
    }

    const scoreA = parseInt(predictedTeamAScore);
    const scoreB = parseInt(predictedTeamBScore);

    if (isNaN(scoreA) || isNaN(scoreB) || scoreA < 0 || scoreB < 0) {
      return NextResponse.json({ error: 'Invalid score prediction. Scores must be non-negative integers.' }, { status: 400 });
    }

    // Retrieve match
    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
    }

    // Check prediction window (dynamic status must be 'open')
    const currentStatus = getDynamicMatchStatus(match);
    if (currentStatus === 'not_open') {
      return NextResponse.json({ error: 'Prediction window for this match has not opened yet. Predictions open 48 hours before kickoff.' }, { status: 400 });
    }
    if (currentStatus === 'closed' || currentStatus === 'completed') {
      return NextResponse.json({ error: 'Prediction window for this match is locked/closed (kickoff occurred).' }, { status: 400 });
    }

    // Check duplicate prediction (one prediction per customer per match)
    const existingPrediction = await prisma.prediction.findUnique({
      where: {
        customerId_matchId: {
          customerId: customer.id,
          matchId: match.id,
        }
      }
    });

    if (existingPrediction) {
      return NextResponse.json({ error: 'You have already submitted a prediction for this match.' }, { status: 409 });
    }

    const ipAddress = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const deviceInfo = req.headers.get('user-agent') || 'unknown';

    // Save Prediction in transaction alongside log
    const result = await prisma.$transaction(async (tx) => {
      const pred = await tx.prediction.create({
        data: {
          customerId: customer.id,
          matchId: match.id,
          predictedTeamAScore: scoreA,
          predictedTeamBScore: scoreB,
          ipAddress,
          deviceInfo,
          status: 'submitted',
        }
      });

      await tx.predictionLog.create({
        data: {
          customerId: customer.id,
          matchId: match.id,
          action: 'submit',
          ipAddress,
          deviceInfo,
        }
      });

      return pred;
    });

    return NextResponse.json({
      success: true,
      message: 'Prediction submitted successfully!',
      prediction: result,
    });
  } catch (error: any) {
    console.error('Submit prediction error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
