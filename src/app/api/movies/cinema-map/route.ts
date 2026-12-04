import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/userSession';
import { districtProvider } from '@/providers';
import { calculateDistanceKm } from '@/providers/district';
import { analyzeCenterAndTierAvailability } from '@/services/seatIntelligence';
import {
  CinemaAvailabilityLevel,
  MovieCinemaCenterSeatInfo,
  MovieCinemaMapNode,
  MovieCinemaPriceCategory,
  TheaterFitTier,
} from '@/types';

function extractAudioFormats(
  sessions: Array<{ rawFormat: string; screen: string; premiumLabel?: string }>,
  amenities: string[]
): string[] {
  const combined = [
    ...sessions.map((s) => `${s.rawFormat} ${s.screen} ${s.premiumLabel || ''}`),
    ...amenities,
  ]
    .join(' ')
    .toLowerCase();

  const found: string[] = [];
  if (combined.includes('atmos')) found.push('Dolby Atmos');
  else if (combined.includes('dolby')) found.push('Dolby Audio');
  if (combined.includes('dts')) found.push('DTS:X');
  if (combined.includes('imax')) found.push('IMAX Sound');
  return Array.from(new Set(found));
}

function buildCompactPriceCategories(
  sessions: Array<{ minPrice?: number; maxPrice?: number; availableSeats?: number }>
): {
  categories: MovieCinemaPriceCategory[];
  overallAvailabilityPercent: number;
  classicPrice?: number;
  reclinerPrice?: number;
} {
  const mins = sessions
    .map((s) => s.minPrice)
    .filter((p): p is number => typeof p === 'number' && p > 0);
  const maxs = sessions
    .map((s) => s.maxPrice)
    .filter((p): p is number => typeof p === 'number' && p > 0);

  const seatCounts = sessions
    .map((s) => s.availableSeats)
    .filter((n): n is number => typeof n === 'number');
  const maxAvail = seatCounts.length > 0 ? Math.max(...seatCounts) : 0;
  const avgAvail =
    seatCounts.length > 0
      ? seatCounts.reduce((a, b) => a + b, 0) / seatCounts.length
      : 0;
  const overallAvailabilityPercent =
    seatCounts.length > 0
      ? maxAvail === 0
        ? 0
        : Math.max(6, Math.min(96, Math.round((avgAvail / 160) * 100)))
      : 0;

  if (mins.length === 0) {
    return { categories: [], overallAvailabilityPercent };
  }

  const minP = Math.min(...mins);
  const maxP = maxs.length > 0 ? Math.max(...maxs) : minP;
  const distinctMins = Array.from(new Set(mins)).sort((a, b) => a - b);
  const midP =
    distinctMins.length >= 3
      ? distinctMins[Math.floor(distinctMins.length / 2)]
      : Math.round((minP + maxP) / 2);

  if (minP === maxP) {
    return {
      classicPrice: minP,
      overallAvailabilityPercent,
      categories: [
        {
          label: 'Classic',
          tierRole: 'CLASSIC',
          isCenterCategory: true,
          price: minP,
          availabilityPercent: overallAvailabilityPercent,
          source: 'session_estimate',
        },
      ],
    };
  }

  return {
    classicPrice: minP,
    reclinerPrice: maxP,
    overallAvailabilityPercent,
    categories: [
      {
        label: 'Classic',
        tierRole: 'CLASSIC',
        isCenterCategory: false,
        price: minP,
        availabilityPercent: overallAvailabilityPercent,
        source: 'session_estimate',
      },
      {
        label: 'Center • Prime',
        tierRole: 'PRIME',
        isCenterCategory: true,
        price: midP,
        availabilityPercent: Math.max(0, Math.min(100, Math.round(overallAvailabilityPercent * 0.9))),
        source: 'session_estimate',
      },
      {
        label: 'Recliner',
        tierRole: 'RECLINER',
        isCenterCategory: false,
        price: maxP,
        availabilityPercent: Math.max(0, Math.min(100, Math.round(overallAvailabilityPercent * 0.72))),
        source: 'session_estimate',
      },
    ],
  };
}

function deriveCinemaAvailability(
  sessions: Array<{ availableSeats?: number }>
): { level: CinemaAvailabilityLevel; label: string; totalAvailableSeats?: number } {
  if (sessions.length === 0) {
    return { level: 'GREY', label: 'No shows on selected date' };
  }

  const seatCounts = sessions
    .map((s) => s.availableSeats)
    .filter((n): n is number => typeof n === 'number');

  if (seatCounts.length === 0) {
    return { level: 'GREY', label: 'Availability unknown' };
  }

  const maxAvail = Math.max(...seatCounts);
  const sumAvail = seatCounts.reduce((a, b) => a + b, 0);

  if (maxAvail === 0) {
    return { level: 'RED', label: 'Sold out', totalAvailableSeats: 0 };
  }
  if (maxAvail <= 25) {
    return {
      level: 'YELLOW',
      label: `Limited (${maxAvail} max / show)`,
      totalAvailableSeats: sumAvail,
    };
  }
  return {
    level: 'GREEN',
    label: `${sumAvail} seats across ${sessions.length} shows`,
    totalAvailableSeats: sumAvail,
  };
}

function evaluateTheaterFit(params: {
  distanceKm?: number;
  isFavorite: boolean;
  centerOrStartPrice?: number;
  availabilityLevel: CinemaAvailabilityLevel;
  overallAvailabilityPercent: number;
  centerAvailabilityPercent?: number;
  isTooFull: boolean;
  screenFormats: string[];
  audioFormats: string[];
  preferredFormats: string[];
  maxPricePerSeat?: number;
}): {
  fitTier: TheaterFitTier;
  fitScore: number;
  isNearUser: boolean;
  fitReasons: string[];
} {
  const {
    distanceKm,
    isFavorite,
    centerOrStartPrice,
    availabilityLevel,
    overallAvailabilityPercent,
    centerAvailabilityPercent,
    isTooFull,
    screenFormats,
    audioFormats,
    preferredFormats,
    maxPricePerSeat,
  } = params;

  let score = 20;
  const reasons: string[] = [];
  const isNearUser = typeof distanceKm === 'number' ? distanceKm <= 8.0 : false;

  if (typeof distanceKm === 'number') {
    if (distanceKm <= 5) {
      score += 36;
      reasons.push(`Near you (${distanceKm.toFixed(1)} km)`);
    } else if (distanceKm <= 9) {
      score += 24;
      reasons.push(`Close reach (${distanceKm.toFixed(1)} km)`);
    } else if (distanceKm <= 16) {
      score += 10;
      reasons.push(`Moderate distance (${distanceKm.toFixed(1)} km)`);
    } else {
      score -= 14;
      reasons.push(`Far (${distanceKm.toFixed(1)} km)`);
    }
  }

  if (isFavorite) {
    score += 20;
    reasons.push('Favourite cinema');
  }

  // Heavy weighting on actual seat & center availability
  if (isTooFull || availabilityLevel === 'RED') {
    score = 15;
    reasons.unshift(`Too full (${overallAvailabilityPercent}% open)`);
  } else if (overallAvailabilityPercent < 30 || (centerAvailabilityPercent !== undefined && centerAvailabilityPercent < 25)) {
    score -= 12;
    reasons.unshift(`Filling fast (${overallAvailabilityPercent}% seats left)`);
  } else if (overallAvailabilityPercent >= 45) {
    score += 14;
    reasons.unshift(`${overallAvailabilityPercent}% seats open`);
  }

  if (preferredFormats.length > 0) {
    const theaterTokens = [...screenFormats, ...audioFormats]
      .join(' ')
      .toLowerCase();
    const matched = preferredFormats.find((fmt) => {
      const normalized = fmt.toLowerCase().replace('2d 4k', '2d').replace('reald 3d', '3d');
      return theaterTokens.includes(normalized.split(' ')[0]);
    });
    if (matched) {
      score += 12;
      reasons.push(matched);
    }
  }

  if (
    typeof centerOrStartPrice === 'number' &&
    typeof maxPricePerSeat === 'number' &&
    maxPricePerSeat > 0
  ) {
    if (centerOrStartPrice <= maxPricePerSeat) {
      score += 10;
      reasons.push(`Within ₹${maxPricePerSeat} budget`);
    } else {
      score -= 14;
      reasons.push(`₹${centerOrStartPrice} exceeds ₹${maxPricePerSeat}`);
    }
  }

  const clamped = Math.max(0, Math.min(100, score));

  // Gate gradient strictly by occupancy as well as proximity/preferences
  let fitTier: TheaterFitTier = 'MODERATE_FIT';
  const hasGoodCenterSeats =
    centerAvailabilityPercent === undefined || centerAvailabilityPercent >= 25;

  if (
    !isTooFull &&
    availabilityLevel !== 'RED' &&
    overallAvailabilityPercent >= 40 &&
    hasGoodCenterSeats &&
    clamped >= 62 &&
    (isNearUser || isFavorite)
  ) {
    fitTier = 'PERFECT_FIT';
  } else if (
    isTooFull ||
    availabilityLevel === 'RED' ||
    overallAvailabilityPercent < 20 ||
    clamped < 42
  ) {
    fitTier = 'POOR_FIT';
  }

  return {
    fitTier,
    fitScore: clamped,
    isNearUser,
    fitReasons: reasons.slice(0, 3),
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const movieId = searchParams.get('movieId');
    const date = searchParams.get('date') || undefined;

    if (!movieId) {
      return NextResponse.json(
        { success: false, error: 'movieId is required' },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const region = searchParams.get('city') || user?.city || 'Delhi NCR';
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const focusLatParam = searchParams.get('focusLat');
    const focusLngParam = searchParams.get('focusLng');
    const zoomParam = searchParams.get('zoom');
    const broadParam = searchParams.get('broad');

    const explicitCoords =
      latParam &&
      lngParam &&
      Number.isFinite(parseFloat(latParam)) &&
      Number.isFinite(parseFloat(lngParam))
        ? { lat: parseFloat(latParam), lng: parseFloat(lngParam) }
        : user?.lat && user?.lng
        ? { lat: user.lat, lng: user.lng }
        : undefined;

    const userCenter = districtProvider.getCityCoordinates(region, explicitCoords);

    const queryCenter =
      focusLatParam &&
      focusLngParam &&
      Number.isFinite(parseFloat(focusLatParam)) &&
      Number.isFinite(parseFloat(focusLngParam))
        ? { lat: parseFloat(focusLatParam), lng: parseFloat(focusLngParam) }
        : userCenter;

    const parsedZoom = zoomParam && Number.isFinite(parseFloat(zoomParam)) ? parseFloat(zoomParam) : undefined;
    const isBroadMetro = broadParam === 'true' || (parsedZoom !== undefined && parsedZoom < 12.2);

    const matrixRes = isBroadMetro
      ? await districtProvider.getBroadMovieShowtimeMatrix(
          movieId,
          date,
          queryCenter,
          region
        )
      : await districtProvider.getMovieShowtimeMatrix(
          movieId,
          date,
          queryCenter,
          region
        );
    if (!matrixRes.success || !matrixRes.data) {
      return NextResponse.json(
        {
          success: false,
          error:
            matrixRes.error || 'Failed to retrieve showtimes from District MCP.',
        },
        { status: 502 }
      );
    }

    const favCinemaIds = new Set(
      (user?.favouriteCinemas || [])
        .filter((c) => c.isFavorite)
        .map((c) => c.cinemaId)
    );
    const favCinemaNames = new Set(
      (user?.favouriteCinemas || [])
        .filter((c) => c.isFavorite)
        .map((c) => c.name.toLowerCase())
    );

    let preferredFormats: string[] = [];
    if (user?.seatPreference?.preferredFormats) {
      try {
        const parsed = JSON.parse(user.seatPreference.preferredFormats);
        if (Array.isArray(parsed)) preferredFormats = parsed;
      } catch {}
    }

    const rawCinemas = [...matrixRes.data.cinemas].sort((a, b) => {
      const aFav =
        favCinemaIds.has(a.cinemaId) || favCinemaNames.has(a.name.toLowerCase())
          ? 0
          : 1;
      const bFav =
        favCinemaIds.has(b.cinemaId) || favCinemaNames.has(b.name.toLowerCase())
          ? 0
          : 1;
      if (aFav !== bFav) return aFav - bFav;
      return (a.distanceKm ?? 99) - (b.distanceKm ?? 99);
    });

    // Return ALL discovered cinemas (all chains + single-screen & independent halls) paced in chunks of 5
    const nodes: MovieCinemaMapNode[] = [];
    const batchSize = 5;
    for (let offset = 0; offset < rawCinemas.length; offset += batchSize) {
      const chunk = rawCinemas.slice(offset, offset + batchSize);
      const chunkNodes = await Promise.all(
        chunk.map(async (c, chunkIdx): Promise<MovieCinemaMapNode> => {
          const idx = offset + chunkIdx;
          const detRes = await districtProvider.getCinemaDetails(c.cinemaId);
          const detail = detRes.success ? detRes.data : undefined;

          const resolvedDistanceKm =
            detail?.lat !== undefined && detail?.lng !== undefined
              ? calculateDistanceKm(userCenter.lat, userCenter.lng, detail.lat, detail.lng)
              : c.distanceKm;

          const { level, label, totalAvailableSeats } = deriveCinemaAvailability(
            c.sessions
          );
          const mins = c.sessions
            .map((s) => s.minPrice)
            .filter((p): p is number => typeof p === 'number' && p > 0);
          const startingPrice = mins.length > 0 ? Math.min(...mins) : undefined;

          const screenFormats = Array.from(
            new Set(c.sessions.map((s) => s.rawFormat || s.format).filter(Boolean))
          );
          const audioFormats = extractAudioFormats(
            c.sessions,
            detail?.amenities || []
          );
          const isFav =
            favCinemaIds.has(c.cinemaId) ||
            favCinemaNames.has(c.name.toLowerCase());

          const fallback = buildCompactPriceCategories(c.sessions);
          let priceCategories = fallback.categories;
          let overallAvailabilityPercent = fallback.overallAvailabilityPercent;
          let classicPrice = fallback.classicPrice;
          let reclinerPrice = fallback.reclinerPrice;
          let centerSeatInfo: MovieCinemaCenterSeatInfo | undefined;
          let resolvedAvailableSeats = totalAvailableSeats;

          // Pre-fetch live seat layout for top 5 nearest cinemas cleanly; others lazy-load on selection
          if (idx < 5) {
            const openSess =
              c.sessions.find((s) => (s.availableSeats ?? 0) > 0) || c.sessions[0];
            if (openSess) {
              try {
                const seatRes = await districtProvider.getSeatAvailability(
                  openSess.id,
                  c.cinemaId
                );
                if (seatRes.success && seatRes.data) {
                  const metrics = analyzeCenterAndTierAvailability(seatRes.data);
                  if (metrics.priceCategories.length > 0) {
                    priceCategories = metrics.priceCategories;
                  }
                  overallAvailabilityPercent = metrics.overallAvailabilityPercent;
                  classicPrice = metrics.classicPrice ?? classicPrice;
                  reclinerPrice = metrics.reclinerPrice ?? reclinerPrice;
                  centerSeatInfo = metrics.centerSeatInfo;
                  if (resolvedAvailableSeats === undefined) {
                    resolvedAvailableSeats = metrics.totalAvailableSeats;
                  }
                }
              } catch {
                // Keep compact price categories if seat layout call fails
              }
            }
          }

          const isTooFull =
            level === 'RED' ||
            resolvedAvailableSeats === 0 ||
            overallAvailabilityPercent <= 15 ||
            (centerSeatInfo !== undefined &&
              centerSeatInfo.totalSeats > 0 &&
              centerSeatInfo.availableSeats === 0);

          const fit = evaluateTheaterFit({
            distanceKm: resolvedDistanceKm,
            isFavorite: isFav,
            centerOrStartPrice: centerSeatInfo?.price ?? classicPrice ?? startingPrice,
            availabilityLevel: level,
            overallAvailabilityPercent,
            centerAvailabilityPercent: centerSeatInfo?.availabilityPercent,
            isTooFull,
            screenFormats,
            audioFormats,
            preferredFormats,
            maxPricePerSeat: user?.seatPreference?.maxTicketPrice,
          });

          return {
            cinemaId: c.cinemaId,
            platformCode: c.platformCode,
            name: c.name,
            address: detail?.address || c.address || '',
            city: detail?.city || c.city || region,
            distanceKm: resolvedDistanceKm,
            lat: detail?.lat,
            lng: detail?.lng,
            isFavorite: isFav,
            availabilityLevel: level,
            availabilityLabel: label,
            totalAvailableSeats: resolvedAvailableSeats,
            overallAvailabilityPercent,
            overallOccupancyPercent: 100 - overallAvailabilityPercent,
            isTooFull,
            fitTier: fit.fitTier,
            fitScore: fit.fitScore,
            isNearUser: fit.isNearUser,
            fitReasons: fit.fitReasons,
            startingPrice,
            classicPrice,
            reclinerPrice,
            centerSeatInfo,
            priceCategories,
            screenFormats,
            audioFormats,
            sessions: c.sessions.map((s) => ({
              id: s.id,
              cinemaId: c.cinemaId,
              cinemaName: c.name,
              hallName: s.screen,
              date: s.date,
              time: s.time,
              rawFormat: s.rawFormat,
              format: s.format,
              language: s.language,
              minPrice: s.minPrice,
              maxPrice: s.maxPrice,
              availableSeats: s.availableSeats,
              deepLinkUrl: s.deepLinkUrl,
              bookingStatus:
                s.availableSeats === 0
                  ? 'SOLD_OUT'
                  : typeof s.availableSeats === 'number' && s.availableSeats < 25
                  ? 'FEW_SEATS'
                  : 'BOOKING_OPEN',
            })),
          };
        })
      );
      nodes.push(...chunkNodes);
    }

    return NextResponse.json({
      success: true,
      data: {
        movieId,
        movieName: matrixRes.data.movieName,
        date: matrixRes.data.date,
        availableDates: matrixRes.data.availableDates,
        userCenter,
        queryCenter,
        queryMode: isBroadMetro ? 'metro' : 'area',
        cinemas: nodes,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Cinema map query failed.' },
      { status: 500 }
    );
  }
}
