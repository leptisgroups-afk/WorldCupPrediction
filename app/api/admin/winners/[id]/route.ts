import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';
import { DrawStatus } from '@/generated/client/enums';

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
    const { status } = body; // 'active' | 'cancelled' | 'replaced'

    if (!status || !['active', 'cancelled', 'replaced'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status value. Must be active, cancelled, or replaced.' }, { status: 400 });
    }

    const existingWinner = await prisma.winner.findUnique({
      where: { id },
      include: { customer: true }
    });

    if (!existingWinner) {
      return NextResponse.json({ error: 'Winner record not found' }, { status: 404 });
    }

    const updatedWinner = await prisma.$transaction(async (tx) => {
      const updated = await tx.winner.update({
        where: { id },
        data: { status: status as DrawStatus }
      });

      await tx.adminLog.create({
        data: {
          adminId: admin.id,
          action: 'update_winner_status',
          module: 'draw',
          details: `Updated winner status of ${existingWinner.customer.fullName} from ${existingWinner.status} to ${status}`,
          ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
        }
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: 'Winner status updated successfully.',
      winner: updatedWinner
    });
  } catch (error: any) {
    console.error('Admin update winner error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
