import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const predictions = await prisma.prediction.findMany({
      include: {
        customer: {
          select: {
            emirate: true,
            city: true,
            area: true,
          }
        }
      }
    });

    const reportMap: Record<string, { emirate: string; city: string; area: string; count: number }> = {};

    for (const pred of predictions) {
      if (!pred.customer) continue;
      
      const key = `${pred.customer.emirate}-${pred.customer.city}-${pred.customer.area}`;
      if (!reportMap[key]) {
        reportMap[key] = {
          emirate: pred.customer.emirate,
          city: pred.customer.city,
          area: pred.customer.area,
          count: 0
        };
      }
      reportMap[key].count++;
    }

    const report = Object.values(reportMap).sort((a, b) => b.count - a.count);

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error('Admin location report error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
