import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';
import { syncFixturesFromProvider } from '@/lib/footballApi';

export async function POST(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const count = await syncFixturesFromProvider();

    // Audit Log
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'sync_matches',
        module: 'matches',
        details: `Synchronized ${count} matches from Football API`,
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      }
    });

    return NextResponse.json({
      success: true,
      message: `Successfully synchronized ${count} matches from provider.`,
      count
    });
  } catch (error: any) {
    console.error('Admin sync matches error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
