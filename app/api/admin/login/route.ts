import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { comparePassword, signJwt } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const admin = await prisma.admin.findUnique({
      where: { email },
    });

    if (!admin || admin.status !== 'active') {
      return NextResponse.json({ error: 'Invalid credentials or inactive admin account.' }, { status: 401 });
    }

    const match = await comparePassword(password, admin.passwordHash);
    if (!match) {
      // Log failed login attempt
      await prisma.adminLog.create({
        data: {
          adminId: admin.id,
          action: 'login_fail',
          module: 'auth',
          details: `Failed login attempt for email: ${email}`,
          ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
        }
      });
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    // Sign admin token
    const tokenPayload = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };
    const token = signJwt(tokenPayload);

    // Audit Log success
    const ipAddress = req.headers.get('x-forwarded-for') || '127.0.0.1';
    await prisma.adminLog.create({
      data: {
        adminId: admin.id,
        action: 'login_success',
        module: 'auth',
        details: 'Admin logged in successfully',
        ipAddress,
      }
    });

    const response = NextResponse.json({
      success: true,
      message: 'Admin logged in successfully.',
      admin: tokenPayload,
    });

    // Set cookie
    response.cookies.set('admin_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60, // 24 hours
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
