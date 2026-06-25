import { prisma } from './db';

// UAE Phone Number regex pattern
// Supports standard formats: +9715x..., 009715x..., 05x..., 5x... with 7 digits following.
const UAE_MOBILE_REGEX = /^(?:\+971|00971|0)?(?:50|51|52|54|55|56|58|59)\d{7}$/;

/**
 * Validates if the given string matches UAE mobile format rules.
 */
export function validateUaeMobile(mobile: string): boolean {
  // Strip all non-digit and non-plus characters
  const cleanMobile = mobile.replace(/[^0-9+]/g, '');
  return UAE_MOBILE_REGEX.test(cleanMobile);
}

/**
 * Normalizes UAE mobile numbers to a canonical format (+9715XXXXXXXX).
 * This ensures consistency and prevents duplicate evasion.
 */
export function canonicalizeMobileNumber(mobile: string): string {
  // Strip everything except digits and plus
  let clean = mobile.replace(/[^0-9+]/g, '');
  
  if (clean.startsWith('00971')) {
    clean = '+' + clean.substring(2);
  } else if (clean.startsWith('05')) {
    clean = '+971' + clean.substring(1);
  } else if (/^5\d{8}$/.test(clean)) {
    clean = '+971' + clean;
  } else if (clean.startsWith('971')) {
    clean = '+' + clean;
  }
  
  return clean;
}

/**
 * Checks if a customer is already registered with the same mobile number and bill number.
 */
export async function isDuplicateRegistration(mobileNumber: string, billNumber: string): Promise<boolean> {
  const canonicalMobile = canonicalizeMobileNumber(mobileNumber);
  const existing = await prisma.customer.findFirst({
    where: {
      mobileNumber: canonicalMobile,
      billNumber: billNumber.trim()
    }
  });
  return !!existing;
}
