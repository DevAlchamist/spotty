import { prisma } from '@/lib/prisma';
import { getProvider } from '@/providers';
import { DistrictProvider } from '@/providers/district';
import { evaluateProviderSeatAvailability } from '@/services/seatIntelligence';
import { NotificationService } from '@/services/notificationService';
import { buildTargetTheaterMatcher } from '@/services/alertTargeting';
import { SupportedPlatform, UserSeatPreferences } from '@/types';

export interface MonitorUserResult {
  userId: string;
  activeTrackersChecked: number;
  alertsTriggered: number;
  details: any[];
}

export async function runMonitorCycleForUser(user: {
  id: string;
  city: string;
  lat: number | null;
  lng: number | null;
}): Promise<MonitorUserResult> {
  const userId = user.id;
  const userCoords = user.lat && user.lng ? { lat: user.lat, lng: user.lng } : undefined;

  const activeWatchlist = await prisma.watchlist.findMany({
    where: {
      userId,
      isPaused: false,
    },
    include: {
      movie: {
        include: {
          showtimes: true,
        },
      },
    },
  });

  const userCinemas = await prisma.favouriteCinema.findMany({
    where: { userId },
    orderBy: { priorityRank: 'asc' },
  });

  const userPref = await prisma.seatPreference.findUnique({
    where: { userId },
  });

  const seatPrefCinemaIds = (userPref?.preferredCinemaIds || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const effectivePrefs: UserSeatPreferences = {
    preferredRows: (userPref?.preferredRows.split(',') as any) || ['middle-back', 'middle'],
    preferredSeatPositions: (userPref?.preferredSeatPositions.split(',') as any) || ['center', 'center-aisle'],
    seatCategory: (userPref?.seatCategory as any) || 'PRIME',
    pricePreference: (userPref?.pricePreference as any) || 'best_value',
    maxTicketPrice: userPref?.maxTicketPrice || 450,
    preferredFormats: (userPref?.preferredFormats.split(',') as any) || ['IMAX Laser', 'Dolby Cinema', 'RealD 3D'],
    seatCount: userPref?.seatCount || 2,
    mandatoryAdjacent: userPref?.mandatoryAdjacent ?? true,
    preferredCinemaIds: userCinemas.filter((c) => c.isFavorite).map((c) => c.cinemaId),
    priorityMode: (userPref?.priorityMode as any) || 'position_first',
  };

  const monitoringResults: any[] = [];
  let alertsTriggered = 0;

  for (const item of activeWatchlist) {
    const movie = item.movie;
    const targetPlatforms = (item.preferredPlatforms || 'District,PVR INOX')
      .split(',')
      .map((p) => p.trim()) as SupportedPlatform[];

    const mentionedMovieIds = (item.preferredCinemaIds || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const targetMatcher = buildTargetTheaterMatcher({
      userCinemas,
      mentionedMovieCinemaIds: mentionedMovieIds,
      isMovieCustomized: item.isCustomized,
      seatPreferenceCinemaIds: seatPrefCinemaIds,
    });

    const knownCinemaIds = new Set(movie.showtimes.map((s) => s.cinemaId.toLowerCase()));
    const knownCinemaNames = new Set(movie.showtimes.map((s) => s.cinemaName.trim().toLowerCase()));
    const hasBaselineForMovie = movie.showtimes.length > 0;
    const newlyPoppedCinemasThisScan = new Set<string>();

    const checkLog: any = {
      movieId: movie.id,
      movieTitle: movie.title,
      timestamp: new Date().toISOString(),
      checkedPlatforms: targetPlatforms,
      status: 'completed',
      newShowtimesFound: 0,
      alertsCreated: [],
    };

    for (const platform of targetPlatforms) {
      try {
        const provider = getProvider(platform);
        const showtimeResult =
          provider instanceof DistrictProvider
            ? await provider.getShowtimes(movie.id, undefined, undefined, userCoords, user.city)
            : await provider.getShowtimes(movie.id);

        if (showtimeResult.success && showtimeResult.data && showtimeResult.data.length > 0) {
          const sortedShowtimes = [...showtimeResult.data].sort((a, b) => {
            const aTarget = targetMatcher.isTargetTheater(a.cinemaId, a.cinemaName) ? 0 : 1;
            const bTarget = targetMatcher.isTargetTheater(b.cinemaId, b.cinemaName) ? 0 : 1;
            return aTarget - bTarget;
          });

          let targetSeatChecks = 0;

          for (let i = 0; i < sortedShowtimes.length; i++) {
            const st = sortedShowtimes[i];
            const isTargetTheater = targetMatcher.isTargetTheater(st.cinemaId, st.cinemaName);
            const lowerCinemaId = st.cinemaId.toLowerCase();
            const lowerCinemaName = st.cinemaName.trim().toLowerCase();
            const wasKnownCinemaBefore =
              knownCinemaIds.has(lowerCinemaId) || knownCinemaNames.has(lowerCinemaName);

            let dbShowtime = await prisma.showtime.findFirst({
              where: {
                movieId: movie.id,
                cinemaName: st.cinemaName,
                date: st.date,
                time: st.time,
              },
              include: {
                snapshots: {
                  orderBy: { timestamp: 'desc' },
                  take: 1,
                },
              },
            });

            const isNewShowtime = !dbShowtime;

            if (!dbShowtime) {
              dbShowtime = await prisma.showtime.create({
                data: {
                  id: st.id,
                  movieId: movie.id,
                  cinemaId: st.cinemaId,
                  cinemaName: st.cinemaName,
                  hallName: st.hallName,
                  date: st.date,
                  time: st.time,
                  format: st.format,
                  language: st.language,
                  platform: platform,
                  deepLinkUrl: st.deepLinkUrl,
                  availablePercentage: st.availablePercentage || 50,
                  minPrice: st.minPrice,
                  maxPrice: st.maxPrice,
                  bookingStatus: st.bookingStatus,
                },
                include: { snapshots: true },
              });
              checkLog.newShowtimesFound++;
            }

            // RULE A: Mentioned or prioritized theater updates
            if (isTargetTheater && targetSeatChecks < 6) {
              targetSeatChecks++;
              const prevSnapshot = dbShowtime.snapshots?.[0];
              const seatRes = await provider.getSeatAvailability(st.id, st.cinemaId);
              if (seatRes.success && seatRes.data) {
                const availability = seatRes.data;

                const newlyReleasedSeats: string[] = [];
                if (prevSnapshot?.seatMapJson && availability.seatMap) {
                  try {
                    const prevSeats: Array<{ id: string; status: string }> = JSON.parse(
                      prevSnapshot.seatMapJson
                    );
                    const prevStatusMap = new Map(prevSeats.map((s) => [s.id, s.status]));
                    for (const curSeat of availability.seatMap) {
                      const oldStatus = prevStatusMap.get(curSeat.id);
                      if (
                        curSeat.status === 'available' &&
                        (oldStatus === 'booked' || oldStatus === 'held')
                      ) {
                        newlyReleasedSeats.push(curSeat.id);
                      }
                    }
                  } catch {}
                }

                await prisma.seatAvailabilitySnapshot.create({
                  data: {
                    showtimeId: dbShowtime.id,
                    categoryAvailabilityJson: JSON.stringify(availability.categories),
                    seatMapJson: availability.seatMap ? JSON.stringify(availability.seatMap) : null,
                    isSeatLevelVerified: availability.isSeatMapSupported,
                  },
                });

                const matchResult = evaluateProviderSeatAvailability(availability, effectivePrefs);

                await prisma.showtime.update({
                  where: { id: dbShowtime.id },
                  data: {
                    bestSeatMatchJson: JSON.stringify({
                      status: matchResult.status,
                      isSeatLevel: matchResult.isSeatLevel,
                      score: matchResult.score,
                      seatIds: matchResult.bestSeats,
                      bestSeats: matchResult.bestSeats,
                      tier: matchResult.tier,
                      pricePerSeat: matchResult.price,
                      price: matchResult.price,
                      explanation: matchResult.reasons.join(' • '),
                      reasons: matchResult.reasons,
                    }),
                    verifiedAt: new Date(),
                  },
                });

                if (newlyReleasedSeats.length > 0) {
                  const releasedSample = newlyReleasedSeats.slice(0, 4);
                  const releasedEmit = await NotificationService.emitAlert({
                    userId,
                    type: 'SOLD_OUT_SEATS_RELEASED',
                    title: `New Seats Released: ${movie.title}`,
                    description: `${st.cinemaName} • ${st.format} • ${st.time} — ${newlyReleasedSeats.length} seat(s) opened: ${releasedSample.join(', ')}`,
                    movieId: movie.id,
                    movieTitle: movie.title,
                    moviePoster: movie.posterUrl || undefined,
                    cinemaId: st.cinemaId,
                    cinemaName: st.cinemaName,
                    showtime: `${st.date} • ${st.time}`,
                    format: st.format,
                    platform,
                    deepLinkUrl: st.deepLinkUrl,
                    matchedSeats: releasedSample,
                    seatTier: matchResult.tier,
                    ticketPrice: matchResult.price,
                    priority: 'URGENT',
                  });
                  if (releasedEmit.created) {
                    alertsTriggered++;
                    checkLog.alertsCreated.push('SOLD_OUT_SEATS_RELEASED');
                  }
                }

                if (
                  matchResult.status === 'EXCELLENT_MATCH' ||
                  matchResult.status === 'GOOD_MATCH' ||
                  (hasBaselineForMovie && isNewShowtime)
                ) {
                  const alertType =
                    hasBaselineForMovie && isNewShowtime
                      ? 'PREFERRED_CINEMA_SHOW_ADDED'
                      : 'PREFERRED_SEATS_FOUND';

                  const emitted = await NotificationService.emitAlert({
                    userId,
                    type: alertType,
                    title:
                      hasBaselineForMovie && isNewShowtime
                        ? `Priority Theater Updated: ${st.cinemaName}`
                        : `Priority Theater Match (${matchResult.score}%): ${movie.title}`,
                    description: `${st.cinemaName} • ${st.format} • ${st.time} — ${matchResult.bestSeats.join(', ') || matchResult.reasons.join(', ')}`,
                    movieId: movie.id,
                    movieTitle: movie.title,
                    moviePoster: movie.posterUrl || undefined,
                    cinemaId: st.cinemaId,
                    cinemaName: st.cinemaName,
                    showtime: `${st.date} • ${st.time}`,
                    format: st.format,
                    platform,
                    deepLinkUrl: st.deepLinkUrl,
                    matchedSeats: matchResult.bestSeats,
                    seatTier: matchResult.tier,
                    ticketPrice: matchResult.price,
                  });

                  if (emitted.created) {
                    alertsTriggered++;
                    checkLog.alertsCreated.push(alertType);
                  }
                }
              }
            } else if (
              !isTargetTheater &&
              hasBaselineForMovie &&
              !wasKnownCinemaBefore &&
              !newlyPoppedCinemasThisScan.has(lowerCinemaId)
            ) {
              // RULE B: Entirely a new theater popped out for this movie
              newlyPoppedCinemasThisScan.add(lowerCinemaId);
              knownCinemaIds.add(lowerCinemaId);
              knownCinemaNames.add(lowerCinemaName);

              const emitted = await NotificationService.emitAlert({
                userId,
                type: 'ADVANCE_BOOKING_OPENED',
                title: `New Theater Added: ${st.cinemaName}`,
                description: `${movie.title} newly opened at ${st.cinemaName} (${st.format}${st.minPrice ? `, ₹${st.minPrice}+` : ''})`,
                movieId: movie.id,
                movieTitle: movie.title,
                moviePoster: movie.posterUrl || undefined,
                cinemaId: st.cinemaId,
                cinemaName: st.cinemaName,
                showtime: `${st.date} • ${st.time}`,
                format: st.format,
                platform,
                deepLinkUrl: st.deepLinkUrl,
                matchedSeats: [],
                seatTier: 'PRIME',
                ticketPrice: st.minPrice || 0,
              });
              if (emitted.created) {
                alertsTriggered++;
                checkLog.alertsCreated.push('ADVANCE_BOOKING_OPENED');
              }
            }
          }
        }
      } catch (providerError: any) {
        console.warn(`Provider error checking ${platform} for ${movie.title}:`, providerError.message);
      }
    }

    const history = item.checkHistoryJson ? JSON.parse(item.checkHistoryJson) : [];
    history.unshift({
      timestamp: 'Just now',
      note: `Checked ${targetPlatforms.join(', ')} in ${user.city}: ${checkLog.newShowtimesFound} new sessions`,
      status: 'ok',
    });

    await prisma.watchlist.update({
      where: { id: item.id },
      data: {
        lastChecked: new Date(),
        nextScheduledCheck: new Date(Date.now() + 30 * 60 * 1000),
        checkHistoryJson: JSON.stringify(history.slice(0, 10)),
      },
    });

    monitoringResults.push(checkLog);
  }

  return {
    userId,
    activeTrackersChecked: activeWatchlist.length,
    alertsTriggered,
    details: monitoringResults,
  };
}
