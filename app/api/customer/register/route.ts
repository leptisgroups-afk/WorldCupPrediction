import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { validateUaeMobile, canonicalizeMobileNumber, isDuplicateRegistration } from '@/lib/validation';
import { hashPassword, comparePassword, signJwt } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      fullName,
      mobileNumber,
      email,
      billNumber,
      emirate,
      city,
      area,
      latitude,
      longitude,
      consentAccepted,
      password
    } = body;

    // Input Validation
    if (!fullName || !mobileNumber || !billNumber || !emirate || !city || !area || consentAccepted === undefined || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!consentAccepted) {
      return NextResponse.json({ error: 'You must accept the terms and conditions' }, { status: 400 });
    }

    if (!validateUaeMobile(mobileNumber)) {
      return NextResponse.json({ error: 'Invalid UAE mobile number format. Must be a valid 9-digit UAE mobile number (e.g. 50XXXXXXX)' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters long' }, { status: 400 });
    }

    const canonicalMobile = canonicalizeMobileNumber(mobileNumber);

    // Check duplicate mobile + bill number
    const duplicate = await isDuplicateRegistration(canonicalMobile, billNumber);
    if (duplicate) {
      return NextResponse.json({ error: 'This bill number is already registered under this mobile number.' }, { status: 409 });
    }

    const ipAddress = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const deviceInfo = req.headers.get('user-agent') || 'unknown';

    // Verify if customer exists
    const existingCustomer = await prisma.customer.findFirst({
      where: { mobileNumber: canonicalMobile }
    });

    let hashedPassword = '';

    if (existingCustomer) {
      if (existingCustomer.passwordHash) {
        // Verify password matches the existing account
        const isMatch = await comparePassword(password, existingCustomer.passwordHash);
        if (!isMatch) {
          return NextResponse.json({ 
            error: 'This mobile number is already registered with a different password. Please enter the correct password to add a new bill, or log in first.' 
          }, { status: 401 });
        }
        hashedPassword = existingCustomer.passwordHash;
      } else {
        // Account exists but has no password (legacy/seed data), set the password now
        hashedPassword = await hashPassword(password);
      }
    } else {
      // New account, hash the password
      hashedPassword = await hashPassword(password);
    }

    let customer;

    // Create or update customer record, activating it immediately
    if (existingCustomer) {
      customer = await prisma.customer.update({
        where: { id: existingCustomer.id },
        data: {
          fullName,
          billNumber,
          email: email || null,
          passwordHash: hashedPassword,
          emirate,
          city,
          area,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
          ipAddress,
          deviceInfo,
          mobileVerified: true,
          otpVerifiedAt: new Date()
        }
      });
    } else {
      customer = await prisma.customer.create({
        data: {
          fullName,
          mobileNumber: canonicalMobile,
          email: email || null,
          billNumber,
          passwordHash: hashedPassword,
          consentAccepted: !!consentAccepted,
          emirate,
          city,
          area,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
          ipAddress,
          deviceInfo,
          mobileVerified: true,
          otpVerifiedAt: new Date()
        }
      });
    }

    // Sign customer session JWT directly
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
      message: 'Registration successful! You are now logged in.',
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
    console.error('Registration error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
