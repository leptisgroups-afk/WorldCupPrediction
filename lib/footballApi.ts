import { prisma } from './db';

const FOOTBALL_API_PROVIDER = process.env.FOOTBALL_API_PROVIDER || 'mock';
const FOOTBALL_API_KEY = process.env.FOOTBALL_API_KEY;

export interface ExternalMatch {
  apiMatchId: string;
  teamA: string;
  teamB: string;
  teamAFlag: string;
  teamBFlag: string;
  matchDateTime: Date;
  groupName: string;
  stage: string;
  venue: string;
  teamAScore?: number;
  teamBScore?: number;
}

/**
 * Synchronizes fixtures and match schedules from the football API.
 */
export async function syncFixturesFromProvider(): Promise<number> {
  let matches: ExternalMatch[] = [];
  
  if (FOOTBALL_API_PROVIDER === 'mock' || !FOOTBALL_API_KEY) {
    // Generate mock World Cup 2026 matches for local development
    const now = new Date();
    matches = [
      {
        apiMatchId: "wc-104",
        teamA: "USA",
        teamB: "Mexico",
        teamAFlag: "https://flagcdn.com/w160/us.png",
        teamBFlag: "https://flagcdn.com/w160/mx.png",
        matchDateTime: new Date(now.getTime() + 24 * 60 * 60 * 1000), // Kickoff in 24 hours
        groupName: "Group D",
        stage: "Group Stage",
        venue: "MetLife Stadium",
      },
      {
        apiMatchId: "wc-105",
        teamA: "England",
        teamB: "Italy",
        teamAFlag: "https://flagcdn.com/w160/gb.png",
        teamBFlag: "https://flagcdn.com/w160/it.png",
        matchDateTime: new Date(now.getTime() + 48 * 60 * 60 * 1000), // Kickoff in 48 hours
        groupName: "Group E",
        stage: "Group Stage",
        venue: "SoFi Stadium",
      },
      {
        apiMatchId: "wc-106",
        teamA: "Japan",
        teamB: "South Korea",
        teamAFlag: "https://flagcdn.com/w160/jp.png",
        teamBFlag: "https://flagcdn.com/w160/kr.png",
        matchDateTime: new Date(now.getTime() + 12 * 60 * 60 * 1000), // Kickoff in 12 hours
        groupName: "Group F",
        stage: "Group Stage",
        venue: "AT&T Stadium",
      }
    ];
  } else {
    // Standard integration with football-data.org
    try {
      const response = await fetch('https://api.football-data.org/v4/competitions/WC/matches', {
        headers: { 'X-Auth-Token': FOOTBALL_API_KEY }
      });
      if (response.ok) {
        const data = await response.json();
        matches = data.matches.map((m: any) => ({
          apiMatchId: m.id.toString(),
          teamA: m.homeTeam.name,
          teamB: m.awayTeam.name,
          teamAFlag: m.homeTeam.crest || `https://flagcdn.com/w160/${m.homeTeam.tla?.toLowerCase() || 'un'}.png`,
          teamBFlag: m.awayTeam.crest || `https://flagcdn.com/w160/${m.awayTeam.tla?.toLowerCase() || 'un'}.png`,
          matchDateTime: new Date(m.utcDate),
          groupName: m.group || 'Group Stage',
          stage: m.stage,
          venue: m.venue || 'TBD',
          teamAScore: m.score?.fullTime?.home ?? undefined,
          teamBScore: m.score?.fullTime?.away ?? undefined,
        }));
      } else {
        console.warn(`Football API responded with status ${response.status}. Using mock fallback.`);
      }
    } catch (e) {
      console.error("Failed to connect to Football API. Using mock fallback.", e);
    }
  }

  // Insert or update matches into the database
  let count = 0;
  for (const m of matches) {
    const predictionOpenAt = new Date(m.matchDateTime.getTime() - 48 * 60 * 60 * 1000);
    const predictionCloseAt = m.matchDateTime;

    await prisma.match.upsert({
      where: { id: m.apiMatchId },
      create: {
        id: m.apiMatchId,
        apiMatchId: m.apiMatchId,
        teamA: m.teamA,
        teamB: m.teamB,
        teamAFlag: m.teamAFlag,
        teamBFlag: m.teamBFlag,
        matchDateTime: m.matchDateTime,
        groupName: m.groupName,
        stage: m.stage,
        venue: m.venue,
        predictionOpenAt,
        predictionCloseAt,
        status: 'not_open',
      },
      update: {
        matchDateTime: m.matchDateTime,
        predictionOpenAt,
        predictionCloseAt,
        venue: m.venue,
      }
    });
    count++;
  }

  return count;
}

/**
 * Periodically checks and updates live scores for matches.
 * Returns the count of matches whose scores were updated.
 */
export async function syncScoresFromProvider(): Promise<number> {
  if (FOOTBALL_API_PROVIDER === 'mock' || !FOOTBALL_API_KEY) {
    // Mock score sync: Find any closed matches that don't have scores and mock enter them.
    const now = new Date();
    const activeClosedMatches = await prisma.match.findMany({
      where: {
        matchDateTime: { lte: now },
        teamAScore: null,
        teamBScore: null
      }
    });

    let count = 0;
    for (const match of activeClosedMatches) {
      const scoreA = Math.floor(Math.random() * 4);
      const scoreB = Math.floor(Math.random() * 4);
      
      await prisma.match.update({
        where: { id: match.id },
        data: {
          teamAScore: scoreA,
          teamBScore: scoreB,
          status: 'completed'
        }
      });

      // Update predictions for this match
      await updatePredictionExactScores(match.id, scoreA, scoreB);
      count++;
    }
    return count;
  }

  // Real API Sync
  let updatedCount = 0;
  try {
    const response = await fetch('https://api.football-data.org/v4/competitions/WC/matches?status=FINISHED', {
      headers: { 'X-Auth-Token': FOOTBALL_API_KEY }
    });
    if (response.ok) {
      const data = await response.json();
      for (const m of data.matches) {
        const dbMatch = await prisma.match.findFirst({
          where: { apiMatchId: m.id.toString() }
        });

        if (dbMatch && dbMatch.teamAScore === null && m.score?.fullTime?.home !== null) {
          const scoreA = m.score.fullTime.home;
          const scoreB = m.score.fullTime.away;

          await prisma.match.update({
            where: { id: dbMatch.id },
            data: {
              teamAScore: scoreA,
              teamBScore: scoreB,
              status: 'completed'
            }
          });

          await updatePredictionExactScores(dbMatch.id, scoreA, scoreB);
          updatedCount++;
        }
      }
    }
  } catch (e) {
    console.error("Score sync error:", e);
  }
  return updatedCount;
}

/**
 * Checks all predictions for a match, labels them as correct/incorrect, and marks calculated.
 */
export async function updatePredictionExactScores(matchId: string, finalScoreA: number, finalScoreB: number): Promise<void> {
  const predictions = await prisma.prediction.findMany({
    where: { matchId }
  });

  for (const pred of predictions) {
    const isCorrect = pred.predictedTeamAScore === finalScoreA && pred.predictedTeamBScore === finalScoreB;
    await prisma.prediction.update({
      where: { id: pred.id },
      data: {
        isCorrect,
        status: 'calculated'
      }
    });
  }
}
