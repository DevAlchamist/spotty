export interface TargetCinemaRecord {
  id: string;
  cinemaId: string;
  name: string;
  isFavorite: boolean;
  priorityRank: number;
}

export interface TargetTheaterMatcher {
  hasExplicitTargets: boolean;
  isTargetTheater: (cinemaId: string, cinemaName: string) => boolean;
}

function normalizeCinemaId(raw: string): string {
  return raw.trim().replace(/^district_cin_/, '').toLowerCase();
}

function normalizeCinemaName(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Resolves the user's mentioned theaters (per-movie or seat preference) and prioritized
 * favorite theaters into a matcher that works across Prisma IDs, District IDs, and names.
 */
export function buildTargetTheaterMatcher(params: {
  userCinemas: TargetCinemaRecord[];
  mentionedMovieCinemaIds?: string[];
  isMovieCustomized?: boolean;
  seatPreferenceCinemaIds?: string[];
}): TargetTheaterMatcher {
  const {
    userCinemas,
    mentionedMovieCinemaIds = [],
    isMovieCustomized = false,
    seatPreferenceCinemaIds = [],
  } = params;

  const targetIds = new Set<string>();
  const targetNames = new Set<string>();

  const registerCinemaRecord = (record: TargetCinemaRecord) => {
    if (record.cinemaId) {
      targetIds.add(record.cinemaId.trim().toLowerCase());
      targetIds.add(normalizeCinemaId(record.cinemaId));
    }
    if (record.id) {
      targetIds.add(record.id.trim().toLowerCase());
    }
    if (record.name) {
      targetNames.add(normalizeCinemaName(record.name));
    }
  };

  const registerToken = (token: string) => {
    const clean = token.trim();
    if (!clean) return;
    targetIds.add(clean.toLowerCase());
    targetIds.add(normalizeCinemaId(clean));

    const match = userCinemas.find(
      (c) =>
        c.id === clean ||
        c.cinemaId === clean ||
        normalizeCinemaId(c.cinemaId) === normalizeCinemaId(clean) ||
        normalizeCinemaName(c.name) === normalizeCinemaName(clean)
    );
    if (match) {
      registerCinemaRecord(match);
    } else if (clean.includes(' ')) {
      targetNames.add(normalizeCinemaName(clean));
    }
  };

  const cleanMentioned = mentionedMovieCinemaIds.map((s) => s.trim()).filter(Boolean);

  if (isMovieCustomized && cleanMentioned.length > 0) {
    // User explicitly mentioned specific theaters for this movie
    cleanMentioned.forEach(registerToken);
  } else {
    // Combine prioritized favourite cinemas + any mentioned cinemas
    cleanMentioned.forEach(registerToken);
    seatPreferenceCinemaIds.forEach(registerToken);
    userCinemas
      .filter((c) => c.isFavorite)
      .forEach(registerCinemaRecord);
  }

  return {
    hasExplicitTargets: targetIds.size > 0 || targetNames.size > 0,
    isTargetTheater: (cinemaId: string, cinemaName: string) => {
      if (cinemaId) {
        const lowerId = cinemaId.trim().toLowerCase();
        const stripped = normalizeCinemaId(cinemaId);
        if (targetIds.has(lowerId) || targetIds.has(stripped)) {
          return true;
        }
      }
      if (cinemaName) {
        if (targetNames.has(normalizeCinemaName(cinemaName))) {
          return true;
        }
      }
      return false;
    },
  };
}
