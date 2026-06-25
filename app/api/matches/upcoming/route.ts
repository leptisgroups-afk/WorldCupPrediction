import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getDynamicMatchStatus } from '@/lib/matchStatus';

export async function GET(req: NextRequest) {
  try {
    const now = new Date();
    
    // Fetch upcoming matches (kickoff is in the future)
    const matches = await prisma.match.findMany({
      where: {
        matchDateTime: { gte: now }
      },
      orderBy: { matchDateTime: 'asc' },
      take: 10, // Limit to next 10 matches
    });

    const upcomingMatches = matches.map((match) => ({
      ...match,
      computedStatus: getDynamicMatchStatus(match),
    }));

    return NextResponse.json({
      success: true,
      matches: upcomingMatches,
    });
  } catch (error: any) {
    console.error('Fetch upcoming matches error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
