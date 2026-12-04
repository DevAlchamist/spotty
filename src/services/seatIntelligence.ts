import { Seat, SeatTier, UserSeatPreferences, RowZone, SeatZone } from '@/types';
import { ProviderSeatAvailability } from '@/providers/types';

export interface HallLayoutConfig {
  rows: string[]; // e.g. ['J', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A']
  cols: number; // e.g. 18
  aisleAfterCols: number[]; // e.g. [4, 14]
  tierMap: Record<string, SeatTier>; // row -> tier
  priceMap: Record<SeatTier, number>;
}

export const DEFAULT_HALL_CONFIG: HallLayoutConfig = {
  rows: ['K', 'J', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A'], // K is back (Recliner), A is front (Classic)
  cols: 18,
  aisleAfterCols: [4, 14],
  tierMap: {
    K: 'RECLINER',
    J: 'RECLINER',
    H: 'PRIME',
    G: 'PRIME',
    F: 'PRIME',
    E: 'PRIME',
    D: 'CLASSIC',
    C: 'CLASSIC',
    B: 'CLASSIC',
    A: 'CLASSIC',
  },
  priceMap: {
    RECLINER: 850,
    PRIME: 520,
    CLASSIC: 360,
  },
};

/**
 * Maps a row letter to its vertical zone.
 */
export function getRowZone(row: string, totalRows: string[]): RowZone {
  const indexFromBack = totalRows.indexOf(row);
  const ratio = indexFromBack / (totalRows.length - 1);
  if (ratio <= 0.25) return 'back';
  if (ratio <= 0.55) return 'middle-back';
  if (ratio <= 0.8) return 'middle';
  return 'front';
}

/**
 * Maps a column index to its horizontal zone.
 */
export function getSeatZone(col: number, totalCols: number): SeatZone {
  const centerCol = (totalCols + 1) / 2;
  const distFromCenter = Math.abs(col - centerCol);
  const normalizedDist = distFromCenter / (totalCols / 2);

  if (normalizedDist <= 0.3) return 'center';
  if (normalizedDist <= 0.6) return 'center-aisle';
  if (normalizedDist <= 0.85) return 'aisle';
  return 'wings';
}

/**
 * Calculates a match score (0-100) for a seat or contiguous group of seats
 * based on user preferences: Row zone, Horizontal alignment, Price ceiling, and Mode.
 */
export function calculateSeatScore(
  seat: Seat,
  prefs: UserSeatPreferences,
  totalRows: string[],
  totalCols: number
): { score: number; reasons: string[] } {
  let score = 50;
  const reasons: string[] = [];

  const rowZone = getRowZone(seat.row, totalRows);
  const colZone = getSeatZone(seat.col, totalCols);

  // 1. Row Zone Scoring (Max 35 points)
  if (prefs.preferredRows.includes(rowZone)) {
    score += 30;
    reasons.push(`Optimal row elevation (${rowZone.toUpperCase()})`);
  } else if (
    (rowZone === 'middle-back' && prefs.preferredRows.includes('middle')) ||
    (rowZone === 'middle' && prefs.preferredRows.includes('middle-back'))
  ) {
    score += 15;
    reasons.push('Adjacent to preferred elevation');
  } else {
    score -= 15;
    reasons.push('Suboptimal vertical angle');
  }

  // 2. Horizontal Zone / Eye-line Center Scoring (Max 35 points)
  if (prefs.preferredSeatPositions.includes(colZone)) {
    score += 30;
    reasons.push(`Centered acoustic & optical axis (${colZone})`);
  } else if (colZone === 'center-aisle' && prefs.preferredSeatPositions.includes('center')) {
    score += 15;
    reasons.push('Near-center sightline');
  } else {
    score -= 10;
    reasons.push('Peripheral screen angle');
  }

  // 3. Price Ceiling Evaluation (Max 30 points)
  if (seat.price <= prefs.maxTicketPrice) {
    const savings = prefs.maxTicketPrice - seat.price;
    const priceBonus = Math.min(25, Math.round((savings / prefs.maxTicketPrice) * 20) + 10);
    score += priceBonus;
    reasons.push(`Within budget: ₹${seat.price} (Limit ₹${prefs.maxTicketPrice})`);
  } else {
    const overBudget = seat.price - prefs.maxTicketPrice;
    score -= Math.min(30, Math.round((overBudget / prefs.maxTicketPrice) * 25) + 10);
    reasons.push(`Exceeds budget threshold by ₹${overBudget}`);
  }

  // Priority Mode Adjustments
  if (prefs.priorityMode === 'position_first') {
    if (colZone === 'center' && (rowZone === 'middle-back' || rowZone === 'middle')) {
      score += 10;
    }
  } else if (prefs.priorityMode === 'price_first') {
    if (seat.price <= prefs.maxTicketPrice * 0.75) {
      score += 15;
      reasons.push('High value-to-cost ratio');
    }
  }

  const finalScore = Math.max(5, Math.min(99, Math.round(score)));
  return { score: finalScore, reasons };
}

/**
 * Evaluates real provider seat inventory against user seat preferences.
 * Differentiates between physical seat maps and category/tier inventory.
 */
export function evaluateProviderSeatAvailability(
  availability: ProviderSeatAvailability,
  prefs: UserSeatPreferences
): {
  status: 'EXCELLENT_MATCH' | 'GOOD_MATCH' | 'BUDGET_EXCEEDED' | 'SOLD_OUT';
  isSeatLevel: boolean;
  score: number;
  bestSeats: string[];
  tier: SeatTier;
  price: number;
  reasons: string[];
  alternative?: {
    seats: string[];
    price: number;
    reason: string;
  };
} {
  // Case A: Real Seat Coordinates Available from Provider
  if (availability.isSeatMapSupported && availability.seatMap && availability.seatMap.length > 0) {
    const totalRows = Array.from(new Set(availability.seatMap.map((s) => s.row))).sort().reverse();
    const totalCols = Math.max(...availability.seatMap.map((s) => s.col));

    const availableSeats = availability.seatMap.filter((s) => s.status === 'available');
    if (availableSeats.length === 0) {
      return {
        status: 'SOLD_OUT',
        isSeatLevel: true,
        score: 0,
        bestSeats: [],
        tier: 'CLASSIC',
        price: 0,
        reasons: ['No seats available on real seat map'],
      };
    }

    // Convert to Seat objects
    const mappedSeats: Seat[] = availableSeats.map((s) => {
      const seatObj: Seat = {
        id: s.id,
        row: s.row,
        col: s.col,
        tier: s.tier,
        price: s.price,
        status: 'available',
      };
      const { score, reasons } = calculateSeatScore(seatObj, prefs, totalRows, totalCols);
      seatObj.score = score;
      seatObj.matchReasons = reasons;
      return seatObj;
    });

    // Group seats by row and try to find adjacent group if mandatoryAdjacent is enabled
    let topSeats: Seat[] = [];
    if (prefs.mandatoryAdjacent && prefs.seatCount > 1) {
      const byRow = new Map<string, Seat[]>();
      for (const s of mappedSeats) {
        const list = byRow.get(s.row) || [];
        list.push(s);
        byRow.set(s.row, list);
      }

      const candidateGroups: { group: Seat[]; avgScore: number }[] = [];
      for (const [, rowSeats] of Array.from(byRow.entries())) {
        rowSeats.sort((a, b) => a.col - b.col);
        for (let i = 0; i <= rowSeats.length - prefs.seatCount; i++) {
          const slice = rowSeats.slice(i, i + prefs.seatCount);
          const isAdjacent = slice.every((s, idx) => idx === 0 || s.col === slice[idx - 1].col + 1);
          if (isAdjacent) {
            const avg = slice.reduce((acc, s) => acc + (s.score || 0), 0) / slice.length;
            candidateGroups.push({ group: slice, avgScore: avg });
          }
        }
      }

      if (candidateGroups.length > 0) {
        candidateGroups.sort((a, b) => b.avgScore - a.avgScore);
        topSeats = candidateGroups[0].group;
      }
    }

    if (topSeats.length === 0) {
      mappedSeats.sort((a, b) => (b.score || 0) - (a.score || 0));
      topSeats = mappedSeats.slice(0, prefs.seatCount);
    }

    const avgScore = topSeats.reduce((acc, s) => acc + (s.score || 0), 0) / topSeats.length;

    const bestSeatIds = topSeats.map((s) => s.id);
    const topTier = topSeats[0]?.tier || 'PRIME';
    const topPrice = topSeats[0]?.price || 450;

    return {
      status: avgScore >= 80 ? 'EXCELLENT_MATCH' : 'GOOD_MATCH',
      isSeatLevel: true,
      score: Math.round(avgScore),
      bestSeats: bestSeatIds,
      tier: topTier,
      price: topPrice,
      reasons: topSeats[0]?.matchReasons || ['Real seat map match'],
    };
  }

  // Case B: Category / Tier-Level Inventory (Standard BMS / Multiplex Web)
  const availableCategories = availability.categories.filter((c) => c.status !== 'SOLD_OUT');
  if (availableCategories.length === 0) {
    return {
      status: 'SOLD_OUT',
      isSeatLevel: false,
      score: 0,
      bestSeats: [],
      tier: 'CLASSIC',
      price: 0,
      reasons: ['All ticket categories currently sold out for this show'],
    };
  }

  // Find preferred tier or closest match within budget
  const preferredTierCategory = availableCategories.find(
    (c) => c.tier === prefs.seatCategory && c.price <= prefs.maxTicketPrice
  );

  if (preferredTierCategory) {
    return {
      status: 'EXCELLENT_MATCH',
      isSeatLevel: false,
      score: 92,
      bestSeats: [`${preferredTierCategory.categoryName} (${prefs.seatCount} Tickets Available)`],
      tier: preferredTierCategory.tier,
      price: preferredTierCategory.price,
      reasons: [
        `Matches preferred tier (${preferredTierCategory.tier})`,
        `Within budget ceiling (₹${preferredTierCategory.price} <= ₹${prefs.maxTicketPrice})`,
      ],
    };
  }

  // Alternative within budget
  const budgetCategory = availableCategories.find((c) => c.price <= prefs.maxTicketPrice);
  if (budgetCategory) {
    return {
      status: 'GOOD_MATCH',
      isSeatLevel: false,
      score: 78,
      bestSeats: [`${budgetCategory.categoryName} (${prefs.seatCount} Tickets Available)`],
      tier: budgetCategory.tier,
      price: budgetCategory.price,
      reasons: [
        `Alternative available within budget at ₹${budgetCategory.price}`,
        `Preferred tier ${prefs.seatCategory} sold out or above budget`,
      ],
    };
  }

  // Cheapest available (exceeds budget)
  const cheapest = [...availableCategories].sort((a, b) => a.price - b.price)[0];
  return {
    status: 'BUDGET_EXCEEDED',
    isSeatLevel: false,
    score: 55,
    bestSeats: [`${cheapest.categoryName}`],
    tier: cheapest.tier,
    price: cheapest.price,
    reasons: [`Available category ₹${cheapest.price} exceeds max budget ceiling ₹${prefs.maxTicketPrice}`],
  };
}

/**
 * Generates a full cinema hall layout with simulated booked seats,
 * and executes the intelligence ranking algorithm.
 */
export function generateCinemaHall(
  seed: string,
  prefs: UserSeatPreferences,
  config: HallLayoutConfig = DEFAULT_HALL_CONFIG
): {
  seats: Seat[];
  bestMatches: Seat[][];
  closestAlternative: Seat[] | null;
} {
  const seats: Seat[] = [];
  const rows = config.rows;
  const cols = config.cols;

  // Pseudo-random deterministic generator based on seed
  let pseudoNum = 42;
  for (let i = 0; i < seed.length; i++) {
    pseudoNum = (pseudoNum * 31 + seed.charCodeAt(i)) % 100000;
  }
  const random = () => {
    pseudoNum = (pseudoNum * 16807) % 2147483647;
    return (pseudoNum - 1) / 2147483646;
  };

  rows.forEach((row) => {
    const tier = config.tierMap[row] || 'CLASSIC';
    const basePrice = config.priceMap[tier] || 400;

    for (let c = 1; c <= cols; c++) {
      const seatId = `${row}-${c}`;
      const centerDist = Math.abs(c - (cols + 1) / 2);

      const rowIdx = rows.indexOf(row);
      const isPrimeCenter = (row === 'F' || row === 'G' || row === 'H') && centerDist <= 4;

      const bookedProbability = isPrimeCenter ? 0.72 : rowIdx < 4 ? 0.55 : 0.35;
      const isBooked = random() < bookedProbability;
      const isHeld = !isBooked && random() < 0.08;

      const initialStatus = isBooked ? 'booked' : isHeld ? 'held' : 'available';

      const seat: Seat = {
        id: seatId,
        row,
        col: c,
        tier,
        price: basePrice,
        status: initialStatus,
      };

      const { score, reasons } = calculateSeatScore(seat, prefs, rows, cols);
      seat.score = score;
      seat.matchReasons = reasons;

      seats.push(seat);
    }
  });

  const groupSize = Math.max(1, prefs.seatCount);
  const candidateGroups: { seats: Seat[]; avgScore: number }[] = [];

  rows.forEach((row) => {
    const rowSeats = seats.filter((s) => s.row === row);
    for (let start = 0; start <= rowSeats.length - groupSize; start++) {
      const slice = rowSeats.slice(start, start + groupSize);

      const crossesAisle = slice.some((s, idx) => {
        if (idx === slice.length - 1) return false;
        return config.aisleAfterCols.includes(s.col);
      });

      if (crossesAisle) continue;

      const allAvailable = slice.every((s) => s.status === 'available');
      if (allAvailable) {
        const avgScore = slice.reduce((sum, s) => sum + (s.score || 0), 0) / groupSize;
        candidateGroups.push({ seats: slice, avgScore });
      }
    }
  });

  candidateGroups.sort((a, b) => b.avgScore - a.avgScore);

  const bestGroups = candidateGroups.slice(0, 3).map((g) => g.seats);

  if (bestGroups.length > 0) {
    const topIds = new Set(bestGroups[0].map((s) => s.id));
    seats.forEach((s) => {
      if (topIds.has(s.id)) {
        s.status = 'recommended';
      }
    });
  }

  let closestAlternative: Seat[] | null = null;
  if (candidateGroups.length > 1) {
    closestAlternative = candidateGroups[1].seats;
  }

  return {
    seats,
    bestMatches: bestGroups,
    closestAlternative,
  };
}

export interface CenterSeatMetrics {
  overallAvailabilityPercent: number;
  overallOccupancyPercent: number;
  totalAvailableSeats: number;
  totalSeatsCount: number;
  classicPrice?: number;
  reclinerPrice?: number;
  centerSeatInfo?: {
    price: number;
    tier: SeatTier;
    tierLabel: string;
    availableSeats: number;
    totalSeats: number;
    availabilityPercent: number;
    bestSeats: string[];
  };
  priceCategories: Array<{
    label: string;
    tierRole: SeatTier;
    isCenterCategory: boolean;
    price: number;
    availableSeats?: number;
    totalSeats?: number;
    availabilityPercent: number;
    source: 'seat_map';
  }>;
}

function formatReadableTierLabel(tier: SeatTier, rawName: string, isCenter: boolean): string {
  const base =
    tier === 'CLASSIC' ? 'Classic' : tier === 'RECLINER' ? 'Recliner' : 'Prime';
  const cleanedRaw = rawName.trim();
  const isCrypticCode = cleanedRaw.length <= 3 && cleanedRaw === cleanedRaw.toUpperCase();
  const namePart = isCrypticCode || cleanedRaw.toUpperCase() === tier ? base : `${base} (${cleanedRaw})`;
  return isCenter ? `Center • ${namePart}` : namePart;
}

/**
 * Analyzes real seat-map and category inventory to extract true occupancy,
 * classic vs recliner prices, and exact center-section sightline seat metrics.
 */
export function analyzeCenterAndTierAvailability(
  availability: ProviderSeatAvailability
): CenterSeatMetrics {
  const cats = [...availability.categories]
    .filter((c) => c.price > 0)
    .sort((a, b) => a.price - b.price);

  const catAvailTotal = cats.reduce((s, c) => s + c.availableSeats, 0);
  const catSeatTotal = cats.reduce((s, c) => s + (c.totalSeats || c.availableSeats), 0);

  let totalAvailableSeats = catAvailTotal;
  let totalSeatsCount = catSeatTotal;
  let centerSeatInfo: CenterSeatMetrics['centerSeatInfo'];
  let centerDominantTier: SeatTier | undefined;
  let centerDominantPrice: number | undefined;

  if (availability.isSeatMapSupported && availability.seatMap && availability.seatMap.length > 0) {
    const seats = availability.seatMap;
    totalSeatsCount = seats.length;
    totalAvailableSeats = seats.filter((s) => s.status === 'available').length;

    // Preserved row order in hall; symmetric slice captures physical center regardless of A->Z or Z->A numbering
    const uniqueRows = Array.from(new Set(seats.map((s) => s.row)));
    const rowStart = Math.floor(uniqueRows.length * 0.28);
    const rowEnd = Math.max(rowStart + 1, Math.ceil(uniqueRows.length * 0.72));
    const centerRowSet = new Set(uniqueRows.slice(rowStart, rowEnd));
    const midRowIdx = (rowStart + rowEnd - 1) / 2;
    const rowIndexMap = new Map(uniqueRows.map((r, idx) => [r, idx]));

    const allCols = seats.map((s) => s.col);
    const minCol = Math.min(...allCols);
    const maxCol = Math.max(...allCols);
    const colSpan = Math.max(1, maxCol - minCol);
    const midCol = (minCol + maxCol) / 2;

    const centerZoneSeats = seats.filter((s) => {
      if (!centerRowSet.has(s.row)) return false;
      const distRatio = Math.abs(s.col - midCol) / (colSpan / 2);
      return distRatio <= 0.45;
    });

    if (centerZoneSeats.length > 0) {
      const openCenter = centerZoneSeats.filter((s) => s.status === 'available');
      const sourcePool = openCenter.length > 0 ? openCenter : centerZoneSeats;

      // Pick dominant (modal) price in the center section
      const priceFreq = new Map<number, { count: number; tier: SeatTier }>();
      for (const s of sourcePool) {
        const entry = priceFreq.get(s.price) || { count: 0, tier: s.tier };
        entry.count += 1;
        priceFreq.set(s.price, entry);
      }
      const dominant = Array.from(priceFreq.entries()).sort((a, b) => b[1].count - a[1].count)[0];
      centerDominantPrice = dominant?.[0];
      centerDominantTier = dominant?.[1]?.tier;

      // Sort open center seats closest to geometric screen sweet-spot center
      const rankedCenter = [...openCenter].sort((a, b) => {
        const rA = Math.abs((rowIndexMap.get(a.row) ?? midRowIdx) - midRowIdx);
        const rB = Math.abs((rowIndexMap.get(b.row) ?? midRowIdx) - midRowIdx);
        const cA = Math.abs(a.col - midCol);
        const cB = Math.abs(b.col - midCol);
        return rA * 1.4 + cA - (rB * 1.4 + cB);
      });

      const pct = Math.round((openCenter.length / centerZoneSeats.length) * 100);
      const matchingCat = cats.find((c) => c.price === centerDominantPrice);
      const tierLabel = matchingCat
        ? formatReadableTierLabel(matchingCat.tier, matchingCat.categoryName, false)
        : centerDominantTier === 'CLASSIC'
        ? 'Classic'
        : centerDominantTier === 'RECLINER'
        ? 'Recliner'
        : 'Prime';

      centerSeatInfo = {
        price: centerDominantPrice || 0,
        tier: centerDominantTier || 'PRIME',
        tierLabel,
        availableSeats: openCenter.length,
        totalSeats: centerZoneSeats.length,
        availabilityPercent: pct,
        bestSeats: rankedCenter.slice(0, 3).map((s) => s.id),
      };
    }
  }

  const overallAvailabilityPercent =
    totalSeatsCount > 0 ? Math.max(0, Math.min(100, Math.round((totalAvailableSeats / totalSeatsCount) * 100))) : 0;

  // Pick up to 3 representative tiers ensuring Classic, Center-covering tier, and Recliner/top are represented
  let picked = cats;
  if (cats.length > 3) {
    const first = cats[0];
    const last = cats[cats.length - 1];
    const centerCat =
      cats.find((c) => c.price === centerDominantPrice && c !== first && c !== last) ||
      cats[Math.floor(cats.length / 2)];
    picked = Array.from(new Set([first, centerCat, last])).sort((a, b) => a.price - b.price);
  }

  const classicCat = cats.find((c) => c.tier === 'CLASSIC') || cats[0];
  const reclinerCat = cats.find((c) => c.tier === 'RECLINER') || (cats.length >= 3 ? cats[cats.length - 1] : undefined);

  const priceCategories = picked.map((cat) => {
    const total = cat.totalSeats && cat.totalSeats > 0 ? cat.totalSeats : undefined;
    const pct = total
      ? Math.max(0, Math.min(100, Math.round((cat.availableSeats / total) * 100)))
      : cat.availableSeats > 0
      ? Math.min(100, Math.max(8, Math.round((cat.availableSeats / 60) * 100)))
      : 0;
    const isCenterCategory =
      (centerDominantPrice !== undefined && cat.price === centerDominantPrice) ||
      (centerDominantPrice === undefined && cat.tier === 'PRIME');

    return {
      label: formatReadableTierLabel(cat.tier, cat.categoryName, isCenterCategory),
      tierRole: cat.tier,
      isCenterCategory,
      price: cat.price,
      availableSeats: cat.availableSeats,
      totalSeats: total,
      availabilityPercent: pct,
      source: 'seat_map' as const,
    };
  });

  return {
    overallAvailabilityPercent,
    overallOccupancyPercent: 100 - overallAvailabilityPercent,
    totalAvailableSeats,
    totalSeatsCount,
    classicPrice: classicCat?.price,
    reclinerPrice: reclinerCat?.price,
    centerSeatInfo,
    priceCategories,
  };
}
