import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(req: NextRequest, { params }: Props) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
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

    const existingMatch = await prisma.match.findUnique({
      where: { id }
    });

    if (!existingMatch) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    const updateData: any = {};
    if (teamA) updateData.teamA = teamA;
    if (teamB) updateData.teamB = teamB;
    if (teamAFlag !== undefined) updateData.teamAFlag = teamAFlag;
    if (teamBFlag !== undefined) updateData.teamBFlag = teamBFlag;
    if (groupName !== undefined) updateData.groupName = groupName;
    if (stage) updateData.stage = stage;
    if (venue !== undefined) updateData.venue = venue;

    if (matchDateTime) {
      const kickoff = new Date(matchDateTime);
      if (isNaN(kickoff.getTime())) {
        return NextResponse.json({ error: 'Invalid match date/time format' }, { status: 400 });
      }
      updateData.matchDateTime = kickoff;
      updateData.predictionOpenAt = new Date(kickoff.getTime() - 48 * 60 * 60 * 1000);
      updateData.predictionCloseAt = kickoff;
    }

    const updatedMatch = await prisma.match.update({
      where: { id },
      data: updateData
    });

    // Audit Log
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'edit_match',
        module: 'matches',
        details: `Edited match ${id}: updated fields.`,
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Match updated successfully.',
      match: updatedMatch
    });
  } catch (error: any) {
    console.error('Admin edit match error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Props) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const existingMatch = await prisma.match.findUnique({
      where: { id }
    });

    if (!existingMatch) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    await prisma.match.delete({
      where: { id }
    });

    // Audit Log
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'delete_match',
        module: 'matches',
        details: `Deleted match ${id}: ${existingMatch.teamA} vs ${existingMatch.teamB}`,
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Match deleted successfully.'
    });
  } catch (error: any) {
    console.error('Admin delete match error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
