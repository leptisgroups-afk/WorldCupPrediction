import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const admin = getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Group by billNumber to find duplicates (count > 1)
    const duplicateBillGroups = await prisma.customer.groupBy({
      by: ['billNumber'],
      _count: {
        id: true,
      },
      having: {
        billNumber: {
          _count: {
            gt: 1,
          },
        },
      },
    });

    const duplicateBillNumbers = duplicateBillGroups.map((g) => g.billNumber);

    // Retrieve full customer records for these duplicate bills
    const customersWithDuplicateBills = await prisma.customer.findMany({
      where: {
        billNumber: { in: duplicateBillNumbers },
      },
      orderBy: { billNumber: 'asc' },
    });

    // Group by mobileNumber to find duplicates
    const duplicateMobileGroups = await prisma.customer.groupBy({
      by: ['mobileNumber'],
      _count: {
        id: true,
      },
      having: {
        mobileNumber: {
          _count: {
            gt: 1,
          },
        },
      },
    });

    const duplicateMobileNumbers = duplicateMobileGroups.map((g) => g.mobileNumber);

    // Retrieve customer records for duplicate mobile numbers
    const customersWithDuplicateMobiles = await prisma.customer.findMany({
      where: {
        mobileNumber: { in: duplicateMobileNumbers },
      },
      orderBy: { mobileNumber: 'asc' },
    });

    return NextResponse.json({
      success: true,
      duplicateBills: customersWithDuplicateBills,
      duplicateMobiles: customersWithDuplicateMobiles,
    });
  } catch (error: any) {
    console.error('Admin fetch duplicates error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
