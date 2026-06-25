import { prisma, pool } from './lib/db';
import crypto from 'crypto';

async function main() {
  const otps = await prisma.otpVerification.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5
  });

  if (otps.length === 0) {
    console.log("No OTP records found.");
    await pool.end();
    return;
  }

  console.log(`--- RECENT OTP CODES ---`);
  for (const latestOtp of otps) {
    console.log(`\nMobile: ${latestOtp.mobileNumber}`);
    console.log(`Created At: ${latestOtp.createdAt.toISOString()}`);
    console.log(`Status: ${latestOtp.status}`);

    // Brute-force the 6-digit OTP
    let found = false;
    for (let i = 100000; i <= 999999; i++) {
      const code = i.toString();
      const hash = crypto.createHash('sha256').update(code).digest('hex');
      if (hash === latestOtp.otpCodeHash) {
        console.log(`OTP Code: ${code}`);
        found = true;
        break;
      }
    }

    if (!found) {
      console.log("Failed to reverse hash.");
    }
  }
  console.log(`\n------------------------`);
  await pool.end();
}

main().catch(console.error);
