import { PrismaClient } from '../generated/client/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pkg from 'pg';
const { Pool } = pkg;

const globalForPrisma = global as unknown as {
  prisma: PrismaClient | undefined;
  pool: pkg.Pool | undefined;
};

let prisma: PrismaClient;
let pool: pkg.Pool;

const connectionString = process.env.DATABASE_URL;

if (process.env.NODE_ENV === 'production') {
  pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  prisma = new PrismaClient({ adapter });
} else {
  if (!globalForPrisma.prisma || !globalForPrisma.pool) {
    globalForPrisma.pool = new Pool({ connectionString });
    const adapter = new PrismaPg(globalForPrisma.pool);
    globalForPrisma.prisma = new PrismaClient({ adapter });
  }
  prisma = globalForPrisma.prisma;
  pool = globalForPrisma.pool;
}

export { prisma, pool };
