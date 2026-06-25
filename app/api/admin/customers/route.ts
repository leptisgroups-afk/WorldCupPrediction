import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const emirate = searchParams.get('emirate');
    const city = searchParams.get('city');
    const area = searchParams.get('area');
    const verified = searchParams.get('verified');

    // Build Prisma query filter
    const whereClause: any = {};

    if (emirate) {
      whereClause.emirate = { contains: emirate, mode: 'insensitive' };
    }
    if (city) {
      whereClause.city = { contains: city, mode: 'insensitive' };
    }
    if (area) {
      whereClause.area = { contains: area, mode: 'insensitive' };
    }
    if (verified) {
      whereClause.mobileVerified = verified === 'true';
    }

    const customers = await prisma.customer.findMany({
      where: whereClause,
      orderBy: { registeredAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      customers,
    });
  } catch (error: any) {
    console.error('Admin fetch customers error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 });
    }

    // Delete customer (Prisma will cascade delete predictions, winners and logs)
    const deletedCustomer = await prisma.customer.delete({
      where: { id }
    });

    // Log the admin activity
    const ipAddress = req.headers.get('x-forwarded-for') || '127.0.0.1';
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'DELETE_CUSTOMER',
        module: 'CUSTOMERS',
        details: `Deleted customer profile: ${deletedCustomer.fullName} (${deletedCustomer.mobileNumber})`,
        ipAddress
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Customer deleted successfully'
    });
  } catch (error: any) {
    console.error('Admin delete customer error:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete customer' }, { status: 500 });
  }
}
