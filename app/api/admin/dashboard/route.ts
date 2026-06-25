import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const totalCustomers = await prisma.customer.count();
    const verifiedCustomers = await prisma.customer.count({
      where: { mobileVerified: true }
    });

    const verificationPercentage = totalCustomers > 0 
      ? Math.round((verifiedCustomers / totalCustomers) * 100) 
      : 0;

    const totalPredictions = await prisma.prediction.count();
    const totalWinners = await prisma.winner.count();

    const matchesCount = await prisma.match.count();
    const completedMatchesCount = await prisma.match.count({
      where: { status: 'completed' }
    });

    // Recent activity log list
    const recentLogs = await prisma.adminLog.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        admin: {
          select: { name: true, email: true }
        }
      }
    });

    return NextResponse.json({
      success: true,
      stats: {
        totalCustomers,
        verifiedCustomers,
        verificationPercentage,
        totalPredictions,
        totalWinners,
        matchesCount,
        completedMatchesCount,
      },
      recentLogs,
    });
  } catch (error: any) {
    console.error('Admin dashboard stats error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
