import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCustomerFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const customerPayload = getCustomerFromRequest(req);

    if (!customerPayload) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerPayload.id }
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer profile not found.' }, { status: 404 });
    }

    if (!customer.mobileVerified) {
      return NextResponse.json({ error: 'Customer must be OTP verified first. Prediction is allowed only after successful OTP verification.' }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        fullName: customer.fullName,
        mobileNumber: customer.mobileNumber,
        email: customer.email,
        billNumber: customer.billNumber,
        mobileVerified: customer.mobileVerified,
        otpVerifiedAt: customer.otpVerifiedAt,
        emirate: customer.emirate,
        city: customer.city,
        area: customer.area,
        latitude: customer.latitude,
        longitude: customer.longitude,
        registeredAt: customer.registeredAt,
        status: customer.status,
      }
    });
  } catch (error: any) {
    console.error('Fetch profile error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
