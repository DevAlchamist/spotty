import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';
import { districtProvider } from '@/providers';
import { evaluateProviderSeatAvailability } from '@/services/seatIntelligence';
import { NotificationService } from '@/services/notificationService';
import { buildTargetTheaterMatcher } from '@/services/alertTargeting';
import { UserSeatPreferences } from '@/types';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        data: [],
        count: 0,
      });
    }

    const watchlist = await prisma.watchlist.findMany({
      where: { userId: user.id },
      include: {
        movie: {
          include: {
            showtimes: {
              take: 20,
              orderBy: { time: 'asc' },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = watchlist.map((w) => ({
      ...w,
      preferredCinemaIds: w.preferredCinemaIds ? w.preferredCinemaIds.split(',').filter(Boolean) : [],
      preferredPlatforms: w.preferredPlatforms ? w.preferredPlatforms.split(',').filter(Boolean) : [],
      preferredFormats: w.preferredFormats ? w.preferredFormats.split(',').filter(Boolean) : [],
      preferredRows: w.preferredRows ? w.preferredRows.split(',').filter(Boolean) : [],
      preferredPositions: w.preferredPositions ? w.preferredPositions.split(',').filter(Boolean) : [],
      checkHistory: w.checkHistoryJson ? JSON.parse(w.checkHistoryJson) : [],
      movie: {
        ...w.movie,
        languages: w.movie.languages ? w.movie.languages.split(',').filter(Boolean) : [],
        formats: w.movie.formats ? w.movie.formats.split(',').filter(Boolean) : [],
        cast: w.movie.cast ? w.movie.cast.split(',').filter(Boolean) : [],
        supportedPlatforms: w.movie.supportedPlatforms ? w.movie.supportedPlatforms.split(',').filter(Boolean) : [],
        showtimes: w.movie.showtimes.map((st) => ({
          ...st,
          bestSeatMatch: st.bestSeatMatchJson ? JSON.parse(st.bestSeatMatchJson) : null,
        })),
      },
    }));

    return NextResponse.json({
      success: true,
      authenticated: true,
      data: formatted,
      count: formatted.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch watchlist' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required to track movies.' }, { status: 401 });
    }

    const body = await request.json();
    const {
      movieId,
      movie: moviePayload,
      isCustomized = false,
      preferredCinemaIds = [],
      preferredPlatforms = ['District', 'PVR INOX', 'Cinepolis'],
      preferredFormats = ['IMAX Laser', 'Dolby Cinema', 'RealD 3D'],
      seatCategory = 'PRIME',
      maxBudget = 450,
      ticketCount = 2,
      mandatoryAdjacent = true,
      preferredRows = ['middle-back', 'middle'],
      preferredPositions = ['center'],
    } = body;

    if (!movieId) {
      return NextResponse.json({ success: false, error: 'movieId is required' }, { status: 400 });
    }

    // Ensure movie exists in DB (or upsert from payload / District details)
    let dbMovie = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!dbMovie) {
      const detRes = await districtProvider.getMovieDetails(
        movieId,
        user.lat && user.lng ? { lat: user.lat, lng: user.lng } : undefined
      );
      const src = detRes.success && detRes.data ? detRes.data : moviePayload;
      if (!src) {
        return NextResponse.json({ success: false, error: 'Movie metadata not found' }, { status: 404 });
      }
      dbMovie = await prisma.movie.create({
        data: {
          id: movieId,
          title: src.title || 'UNTITLED',
          slug: src.slug || movieId,
          tagline: src.synopsis || 'Tracked movie on District Network',
          synopsis: src.synopsis || '',
          director: src.director || 'District Partner Production',
          cast: Array.isArray(src.cast) ? src.cast.join(',') : '',
          posterUrl: src.posterUrl || '',
          backdropUrl: src.bannerUrl || src.backdropUrl || src.posterUrl || '',
          releaseDate: src.releaseDate || '2026-01-01',
          durationMins: src.durationMins || 150,
          languages: Array.isArray(src.languages) ? src.languages.join(',') : 'Hindi,English',
          formats: Array.isArray(src.formats) ? src.formats.join(',') : '2D 4K',
          bookingStatus: src.bookingStatus || 'BOOKING_OPEN',
          supportedPlatforms: 'District,PVR INOX',
        },
      });
    }

    // Fetch live District showtimes for this movie in user's city/coordinates RIGHT NOW
    const userCoords = user.lat && user.lng ? { lat: user.lat, lng: user.lng } : undefined;
    const liveShowtimesRes = await districtProvider.getShowtimes(movieId, undefined, undefined, userCoords, user.city);
    const liveShowtimes = liveShowtimesRes.success && liveShowtimesRes.data ? liveShowtimesRes.data : [];

    const savedShowtimes: any[] = [];
    const pref = user.seatPreference;
    const seatPrefs: UserSeatPreferences = {
      preferredRows: (pref?.preferredRows.split(',') as any) || ['middle-back', 'middle'],
      preferredSeatPositions: (pref?.preferredSeatPositions.split(',') as any) || ['center', 'center-aisle'],
      seatCategory: (seatCategory as any) || (pref?.seatCategory as any) || 'PRIME',
      pricePreference: (pref?.pricePreference as any) || 'best_value',
      maxTicketPrice: Number(maxBudget) || pref?.maxTicketPrice || 450,
      preferredFormats: Array.isArray(preferredFormats) ? preferredFormats : ['IMAX Laser', 'RealD 3D'],
      seatCount: Number(ticketCount) || pref?.seatCount || 2,
      mandatoryAdjacent: Boolean(mandatoryAdjacent),
      preferredCinemaIds: Array.isArray(preferredCinemaIds) ? preferredCinemaIds : [],
      priorityMode: (pref?.priorityMode as any) || 'position_first',
    };

    const targetMatcher = buildTargetTheaterMatcher({
      userCinemas: user.favouriteCinemas,
      mentionedMovieCinemaIds: Array.isArray(preferredCinemaIds) ? preferredCinemaIds : [],
      isMovieCustomized: Boolean(isCustomized),
      seatPreferenceCinemaIds: (pref?.preferredCinemaIds || '').split(',').filter(Boolean),
    });

    // Sort so mentioned / prioritized cinemas come first for seat evaluation
    const orderedShowtimes = [...liveShowtimes].sort((a, b) => {
      const aTarget = targetMatcher.isTargetTheater(a.cinemaId, a.cinemaName) ? 0 : 1;
      const bTarget = targetMatcher.isTargetTheater(b.cinemaId, b.cinemaName) ? 0 : 1;
      return aTarget - bTarget;
    });

    let topAlertEmitted = false;
    for (let i = 0; i < orderedShowtimes.length; i++) {
      const st = orderedShowtimes[i];
      const isTargetTheater = targetMatcher.isTargetTheater(st.cinemaId, st.cinemaName);
      let bestSeatMatchJson: string | undefined = undefined;

      // Evaluate live seat map for top 2 showtimes; only notify if in user's mentioned/prioritized theaters
      if (i < 2) {
        const seatRes = await districtProvider.getSeatAvailability(st.id, st.cinemaId);
        if (seatRes.success && seatRes.data) {
          const match = evaluateProviderSeatAvailability(seatRes.data, seatPrefs);
          bestSeatMatchJson = JSON.stringify({
            status: match.status,
            isSeatLevel: match.isSeatLevel,
            score: match.score,
            seatIds: match.bestSeats,
            bestSeats: match.bestSeats,
            tier: match.tier,
            pricePerSeat: match.price,
            price: match.price,
            explanation: match.reasons.join(' • '),
            reasons: match.reasons,
          });

          if (
            isTargetTheater &&
            !topAlertEmitted &&
            (match.status === 'EXCELLENT_MATCH' || match.status === 'GOOD_MATCH')
          ) {
            await NotificationService.emitAlert({
              userId: user.id,
              type: 'PREFERRED_SEATS_FOUND',
              title: `${match.score}/100 Priority Match: ${dbMovie.title}`,
              description: `${st.cinemaName} • ${st.date} ${st.time} (${st.format}) — ${match.bestSeats.join(', ')} at ₹${match.price}`,
              movieId: dbMovie.id,
              movieTitle: dbMovie.title,
              moviePoster: dbMovie.posterUrl || undefined,
              cinemaId: st.cinemaId,
              cinemaName: st.cinemaName,
              showtime: `${st.date} • ${st.time}`,
              format: st.format,
              platform: 'District',
              deepLinkUrl: st.deepLinkUrl,
              matchedSeats: match.bestSeats,
              seatTier: match.tier,
              ticketPrice: match.price,
            });
            topAlertEmitted = true;
          }
        }
      }

      const savedSt = await prisma.showtime.upsert({
        where: { id: st.id },
        update: {
          availablePercentage: st.availablePercentage,
          bookingStatus: st.bookingStatus,
          minPrice: st.minPrice,
          maxPrice: st.maxPrice,
          ...(bestSeatMatchJson ? { bestSeatMatchJson } : {}),
          verifiedAt: new Date(),
        },
        create: {
          id: st.id,
          movieId: dbMovie.id,
          cinemaId: st.cinemaId,
          cinemaName: st.cinemaName,
          hallName: st.hallName,
          date: st.date,
          time: st.time,
          format: st.format,
          language: st.language,
          platform: 'District',
          deepLinkUrl: st.deepLinkUrl,
          availablePercentage: st.availablePercentage || 50,
          minPrice: st.minPrice,
          maxPrice: st.maxPrice,
          seatsTotal: 220,
          seatsAvailable: Math.round(((st.availablePercentage || 50) / 100) * 220),
          bookingStatus: st.bookingStatus,
          bestSeatMatchJson,
        },
      });
      savedShowtimes.push({
        ...savedSt,
        bestSeatMatch: savedSt.bestSeatMatchJson ? JSON.parse(savedSt.bestSeatMatchJson) : null,
      });
    }

    const historyEntry = {
      timestamp: 'Just now',
      note:
        savedShowtimes.length > 0
          ? `Live District scan found ${savedShowtimes.length} active showtimes in ${user.city}`
          : `Monitoring activated for ${dbMovie.title} in ${user.city} (watching for bookings to open)`,
      status: 'ok',
    };

    const entry = await prisma.watchlist.upsert({
      where: {
        userId_movieId: {
          userId: user.id,
          movieId,
        },
      },
      update: {
        isCustomized,
        isPaused: false,
        monitoringHealth: 'ACTIVE',
        preferredCinemaIds: Array.isArray(preferredCinemaIds) ? preferredCinemaIds.join(',') : preferredCinemaIds,
        preferredPlatforms: Array.isArray(preferredPlatforms) ? preferredPlatforms.join(',') : preferredPlatforms,
        preferredFormats: Array.isArray(preferredFormats) ? preferredFormats.join(',') : preferredFormats,
        seatCategory,
        maxBudget,
        ticketCount,
        mandatoryAdjacent,
        preferredRows: Array.isArray(preferredRows) ? preferredRows.join(',') : preferredRows,
        preferredPositions: Array.isArray(preferredPositions) ? preferredPositions.join(',') : preferredPositions,
        lastChecked: new Date(),
        checkHistoryJson: JSON.stringify([historyEntry]),
      },
      create: {
        userId: user.id,
        movieId,
        isCustomized,
        isPaused: false,
        monitoringHealth: 'ACTIVE',
        preferredCinemaIds: Array.isArray(preferredCinemaIds) ? preferredCinemaIds.join(',') : preferredCinemaIds,
        preferredPlatforms: Array.isArray(preferredPlatforms) ? preferredPlatforms.join(',') : preferredPlatforms,
        preferredFormats: Array.isArray(preferredFormats) ? preferredFormats.join(',') : preferredFormats,
        seatCategory,
        maxBudget,
        ticketCount,
        mandatoryAdjacent,
        preferredRows: Array.isArray(preferredRows) ? preferredRows.join(',') : preferredRows,
        preferredPositions: Array.isArray(preferredPositions) ? preferredPositions.join(',') : preferredPositions,
        checkHistoryJson: JSON.stringify([historyEntry]),
      },
      include: {
        movie: true,
      },
    });

    await prisma.movie.update({
      where: { id: movieId },
      data: {
        lastChecked: `District Live (${savedShowtimes.length} shows)`,
      },
    });

    return NextResponse.json({
      success: true,
      data: entry,
      showtimesCount: savedShowtimes.length,
      showtimes: savedShowtimes,
      message: `Tracked and synced ${savedShowtimes.length} live District showtimes.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save watchlist entry' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const body = await request.json();
    const { movieId, isPaused, ...customFields } = body;

    if (!movieId) {
      return NextResponse.json({ success: false, error: 'movieId is required' }, { status: 400 });
    }

    const updateData: any = {};
    if (typeof isPaused === 'boolean') {
      updateData.isPaused = isPaused;
      updateData.monitoringHealth = isPaused ? 'PAUSED' : 'ACTIVE';
    }
    if (customFields.preferredCinemaIds) {
      updateData.preferredCinemaIds = Array.isArray(customFields.preferredCinemaIds)
        ? customFields.preferredCinemaIds.join(',')
        : customFields.preferredCinemaIds;
    }
    if (customFields.preferredPlatforms) {
      updateData.preferredPlatforms = Array.isArray(customFields.preferredPlatforms)
        ? customFields.preferredPlatforms.join(',')
        : customFields.preferredPlatforms;
    }
    if (customFields.preferredFormats) {
      updateData.preferredFormats = Array.isArray(customFields.preferredFormats)
        ? customFields.preferredFormats.join(',')
        : customFields.preferredFormats;
    }
    if (customFields.maxBudget !== undefined) updateData.maxBudget = customFields.maxBudget;
    if (customFields.ticketCount !== undefined) updateData.ticketCount = customFields.ticketCount;
    if (customFields.seatCategory !== undefined) updateData.seatCategory = customFields.seatCategory;

    const updated = await prisma.watchlist.update({
      where: {
        userId_movieId: {
          userId: user.id,
          movieId,
        },
      },
      data: updateData,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update watchlist' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const movieId = searchParams.get('movieId');

    if (!movieId) {
      return NextResponse.json({ success: false, error: 'movieId parameter is required' }, { status: 400 });
    }

    await prisma.watchlist.deleteMany({
      where: {
        userId: user.id,
        movieId,
      },
    });

    return NextResponse.json({ success: true, message: 'Movie removed from watchlist' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to remove watchlist entry' },
      { status: 500 }
    );
  }
}
