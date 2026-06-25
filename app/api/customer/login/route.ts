import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { validateUaeMobile, canonicalizeMobileNumber } from '@/lib/validation';
import { comparePassword, signJwt } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mobileNumber, password } = body;

    if (!mobileNumber || !password) {
      return NextResponse.json({ error: 'Mobile number and password are required' }, { status: 400 });
    }

    if (!validateUaeMobile(mobileNumber)) {
      return NextResponse.json({ error: 'Invalid UAE mobile number format (e.g. 50XXXXXXX)' }, { status: 400 });
    }

    const canonicalMobile = canonicalizeMobileNumber(mobileNumber);

    // Find the customer
    const customer = await prisma.customer.findFirst({
      where: { mobileNumber: canonicalMobile }
    });

    if (!customer) {
      return NextResponse.json({ error: 'No customer found with this mobile number.' }, { status: 404 });
    }

    if (customer.status !== 'active') {
      return NextResponse.json({ error: 'Your account is currently suspended. Please contact support.' }, { status: 403 });
    }

    if (!customer.passwordHash) {
      return NextResponse.json({ 
        error: 'No password has been set for this account. Please use the "Forgot Password" option to set a password.' 
      }, { status: 400 });
    }

    // Verify password
    const isMatch = await comparePassword(password, customer.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid mobile number or password.' }, { status: 401 });
    }

    // Sign customer session JWT
    const tokenPayload = {
      id: customer.id,
      fullName: customer.fullName,
      mobileNumber: customer.mobileNumber,
      billNumber: customer.billNumber,
    };
    
    const token = signJwt(tokenPayload);

    // Create response and set cookie
    const response = NextResponse.json({
      success: true,
      message: 'Logged in successfully.',
      customer: tokenPayload,
    });

    // Set JWT cookie (HTTP-only, secure, samesite)
    response.cookies.set('customer_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Customer login error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
