import "dotenv/config";
import { PrismaClient } from '../generated/client/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pkg from 'pg';
import bcrypt from 'bcryptjs';
const { Pool } = pkg;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set in environment.");
  process.exit(1);
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding started...");
  
  // Seed admin
  const email = "admin@leptis.ae";
  const passwordHash = await bcrypt.hash("leptisadmin2026", 10);
  
  const admin = await prisma.admin.upsert({
    where: { email },
    update: {
      passwordHash,
    },
    create: {
      name: "Leptis Admin",
      email,
      passwordHash,
      role: "superadmin",
      status: "active"
    }
  });
  console.log("Admin seeded:", admin.email);

  // Clear existing matches to avoid duplicate runs
  await prisma.match.deleteMany({});
  console.log("Cleared existing matches.");

  // Seed some initial World Cup 2026 matches
  const now = new Date();
  
  // Match 1: Opens in future (e.g. kickoff in 36 hours - open for prediction)
  const m1Date = new Date(now.getTime() + 36 * 60 * 60 * 1000); 
  const m1Open = new Date(m1Date.getTime() - 48 * 60 * 60 * 1000); 
  const m1Close = m1Date;

  // Match 2: Already closed (started 2 hours ago - closed, mock final scores entered)
  const m2Date = new Date(now.getTime() - 2 * 60 * 60 * 1000); 
  const m2Open = new Date(m2Date.getTime() - 48 * 60 * 60 * 1000);
  const m2Close = m2Date;

  // Match 3: Opens later (kickoff in 72 hours - not open yet)
  const m3Date = new Date(now.getTime() + 72 * 60 * 60 * 1000); 
  const m3Open = new Date(m3Date.getTime() - 48 * 60 * 60 * 1000); 
  const m3Close = m3Date;

  // Let's create matches
  const createdMatches = await prisma.match.createMany({
    data: [
      {
        teamA: "Argentina",
        teamB: "Portugal",
        teamAFlag: "https://flagcdn.com/w160/ar.png",
        teamBFlag: "https://flagcdn.com/w160/pt.png",
        matchDateTime: m1Date,
        groupName: "Group A",
        stage: "Group Stage",
        venue: "Lusail Stadium",
        status: "open",
        predictionOpenAt: m1Open,
        predictionCloseAt: m1Close,
      },
      {
        teamA: "Brazil",
        teamB: "Germany",
        teamAFlag: "https://flagcdn.com/w160/br.png",
        teamBFlag: "https://flagcdn.com/w160/de.png",
        matchDateTime: m2Date,
        groupName: "Group B",
        stage: "Group Stage",
        venue: "Al Bayt Stadium",
        status: "completed",
        predictionOpenAt: m2Open,
        predictionCloseAt: m2Close,
        teamAScore: 2,
        teamBScore: 1,
      },
      {
        teamA: "France",
        teamB: "Spain",
        teamAFlag: "https://flagcdn.com/w160/fr.png",
        teamBFlag: "https://flagcdn.com/w160/es.png",
        matchDateTime: m3Date,
        groupName: "Group C",
        stage: "Group Stage",
        venue: "Education City Stadium",
        status: "not_open",
        predictionOpenAt: m3Open,
        predictionCloseAt: m3Close,
      }
    ]
  });

  console.log("Matches seeded successfully:", createdMatches.count);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
