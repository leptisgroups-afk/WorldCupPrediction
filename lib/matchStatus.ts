import { MatchStatus } from '../generated/client/enums';

export function getDynamicMatchStatus(match: {
  matchDateTime: Date;
  predictionOpenAt: Date;
  predictionCloseAt: Date;
  teamAScore: number | null;
  teamBScore: number | null;
}): MatchStatus {
  if (match.teamAScore !== null && match.teamBScore !== null) {
    return 'completed';
  }

  const now = new Date();
  if (now < match.predictionOpenAt) {
    return 'not_open';
  } else if (now >= match.predictionOpenAt && now < match.predictionCloseAt) {
    return 'open';
  } else {
    return 'closed';
  }
}
