import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';
import { getDynamicMatchStatus } from '@/lib/matchStatus';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const matches = await prisma.match.findMany({
      orderBy: { matchDateTime: 'asc' },
    });

    const formattedMatches = matches.map((match) => ({
      ...match,
      computedStatus: getDynamicMatchStatus(match),
    }));

    return NextResponse.json({
      success: true,
      matches: formattedMatches,
    });
  } catch (error: any) {
    console.error('Admin fetch matches error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      teamA,
      teamB,
      teamAFlag,
      teamBFlag,
      matchDateTime,
      groupName,
      stage,
      venue
    } = body;

    if (!teamA || !teamB || !matchDateTime || !stage) {
      return NextResponse.json({ error: 'Team A, Team B, kickoff date/time, and stage are required' }, { status: 400 });
    }

    const kickoff = new Date(matchDateTime);
    if (isNaN(kickoff.getTime())) {
      return NextResponse.json({ error: 'Invalid match date/time format' }, { status: 400 });
    }

    const predictionOpenAt = new Date(kickoff.getTime() - 48 * 60 * 60 * 1000); // 48h before
    const predictionCloseAt = kickoff;

    const newMatch = await prisma.match.create({
      data: {
        teamA,
        teamB,
        teamAFlag: teamAFlag || null,
        teamBFlag: teamBFlag || null,
        matchDateTime: kickoff,
        groupName: groupName || null,
        stage,
        venue: venue || null,
        predictionOpenAt,
        predictionCloseAt,
        status: 'not_open',
      }
    });

    // Audit Log
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'create_match',
        module: 'matches',
        details: `Manually created match: ${teamA} vs ${teamB} on ${kickoff.toISOString()}`,
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Match created successfully.',
      match: newMatch,
    });
  } catch (error: any) {
    console.error('Admin create match error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
