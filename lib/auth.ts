import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'leptis_world_cup_lucky_draw_secret_2026';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface AdminPayload {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface CustomerPayload {
  id: string;
  fullName: string;
  mobileNumber: string;
  billNumber: string;
}

export function signJwt(payload: any, expiresIn: any = '7d'): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyJwt(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Helpers to read token from cookies or authorization header
export function getAdminFromRequest(req: NextRequest): AdminPayload | null {
  // Check cookie first
  const cookieToken = req.cookies.get('admin_token')?.value;
  if (cookieToken) {
    const payload = verifyJwt(cookieToken);
    if (payload && payload.role) return payload as AdminPayload;
  }

  // Check auth header
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const payload = verifyJwt(token);
    if (payload && payload.role) return payload as AdminPayload;
  }

  return null;
}

export function getCustomerFromRequest(req: NextRequest): CustomerPayload | null {
  // Check cookie first
  const cookieToken = req.cookies.get('customer_token')?.value;
  if (cookieToken) {
    const payload = verifyJwt(cookieToken);
    if (payload && !payload.role) return payload as CustomerPayload;
  }

  // Check auth header
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const payload = verifyJwt(token);
    if (payload && !payload.role) return payload as CustomerPayload;
  }

  return null;
}
