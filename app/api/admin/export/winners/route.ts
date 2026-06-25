import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return new Response('Unauthorized', { status: 401 });
    }

    const winners = await prisma.winner.findMany({
      include: {
        customer: true,
        match: true,
        prediction: true,
      },
      orderBy: { drawDate: 'desc' }
    });

    // Generate CSV Content
    const csvHeaders = [
      'Winner ID',
      'Customer Name',
      'Mobile Number',
      'Bill Number',
      'Emirate',
      'City',
      'Area',
      'Match ID',
      'Fixture',
      'Prediction',
      'Final Score',
      'Prize',
      'Status',
      'Draw Date',
      'Selected By Admin'
    ].join(',');

    const csvRows = winners.map((w) => {
      const fixture = `${w.match.teamA} vs ${w.match.teamB}`;
      const prediction = `${w.prediction.predictedTeamAScore}-${w.prediction.predictedTeamBScore}`;
      const finalScore = w.match.teamAScore !== null && w.match.teamBScore !== null
        ? `${w.match.teamAScore}-${w.match.teamBScore}`
        : 'N/A';

      return [
        `"${w.id}"`,
        `"${w.customer.fullName.replace(/"/g, '""')}"`,
        `"${w.customer.mobileNumber}"`,
        `"${w.customer.billNumber.replace(/"/g, '""')}"`,
        `"${w.customer.emirate.replace(/"/g, '""')}"`,
        `"${w.customer.city.replace(/"/g, '""')}"`,
        `"${w.customer.area.replace(/"/g, '""')}"`,
        `"${w.matchId}"`,
        `"${fixture.replace(/"/g, '""')}"`,
        `"${prediction}"`,
        `"${finalScore}"`,
        `"${w.prize.replace(/"/g, '""')}"`,
        `"${w.status}"`,
        `"${w.drawDate.toISOString()}"`,
        `"${w.selectedByAdmin.replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = [csvHeaders, ...csvRows].join('\n');

    // Create Audit Log
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'export_winners',
        module: 'export',
        details: `Exported ${winners.length} lucky draw winner records to CSV`,
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      }
    });

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="leptis_wc_winners.csv"',
      }
    });
  } catch (error: any) {
    console.error('Export winners error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
