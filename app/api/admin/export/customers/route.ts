import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return new Response('Unauthorized', { status: 401 });
    }

    const customers = await prisma.customer.findMany({
      orderBy: { registeredAt: 'desc' }
    });

    // Generate CSV Content
    const csvHeaders = [
      'ID',
      'Full Name',
      'Mobile Number',
      'Email',
      'Bill Number',
      'OTP Verified',
      'OTP Verified At',
      'Emirate',
      'City',
      'Area',
      'Latitude',
      'Longitude',
      'IP Address',
      'Device Info',
      'Registered At'
    ].join(',');

    const csvRows = customers.map((c) => {
      return [
        `"${c.id}"`,
        `"${c.fullName.replace(/"/g, '""')}"`,
        `"${c.mobileNumber}"`,
        `"${c.email ? c.email.replace(/"/g, '""') : ''}"`,
        `"${c.billNumber.replace(/"/g, '""')}"`,
        `"${c.mobileVerified ? 'Yes' : 'No'}"`,
        `"${c.otpVerifiedAt ? c.otpVerifiedAt.toISOString() : ''}"`,
        `"${c.emirate.replace(/"/g, '""')}"`,
        `"${c.city.replace(/"/g, '""')}"`,
        `"${c.area.replace(/"/g, '""')}"`,
        `"${c.latitude || ''}"`,
        `"${c.longitude || ''}"`,
        `"${c.ipAddress}"`,
        `"${c.deviceInfo.replace(/"/g, '""').substring(0, 50)}"`,
        `"${c.registeredAt.toISOString()}"`
      ].join(',');
    });

    const csvContent = [csvHeaders, ...csvRows].join('\n');

    // Create Audit Log
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'export_customers',
        module: 'export',
        details: `Exported ${customers.length} customer records to CSV`,
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      }
    });

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="leptis_wc_customers.csv"',
      }
    });
  } catch (error: any) {
    console.error('Export customers error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
