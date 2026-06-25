import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { customerId } = body;

    if (!customerId) {
      return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const now = new Date();
    
    // Update customer in transaction alongside admin audit log
    const updatedCustomer = await prisma.$transaction(async (tx) => {
      const c = await tx.customer.update({
        where: { id: customerId },
        data: {
          mobileVerified: true,
          otpVerifiedAt: now,
        }
      });

      await tx.adminLog.create({
        data: {
          adminId: admin.id,
          action: 'manual_verify_customer',
          module: 'customers',
          details: `Manually verified customer: ${customer.fullName} (${customer.mobileNumber})`,
          ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
        }
      });

      return c;
    });

    return NextResponse.json({
      success: true,
      message: `Customer ${updatedCustomer.fullName} has been manually verified successfully.`,
      customer: {
        id: updatedCustomer.id,
        fullName: updatedCustomer.fullName,
        mobileVerified: updatedCustomer.mobileVerified,
        otpVerifiedAt: updatedCustomer.otpVerifiedAt,
      }
    });
  } catch (error: any) {
    console.error('Manual verification error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
