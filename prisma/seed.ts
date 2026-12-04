import { prisma } from '../src/lib/prisma';
import { DistrictProvider } from '../src/providers/district';

async function main() {
  console.log('--- SEEDING DIRECTLY FROM DISTRICT MCP PARTNER NETWORK ---');

  // Clear previous records
  await prisma.seatAvailabilitySnapshot.deleteMany({});
  await prisma.bookingAlert.deleteMany({});
  await prisma.showtime.deleteMany({});
  await prisma.watchlist.deleteMany({});
  await prisma.favouriteCinema.deleteMany({});
  await prisma.connectedProvider.deleteMany({});
  await prisma.movie.deleteMany({});

  // 1. User
  const user = await prisma.user.upsert({
    where: { email: 'alexei.vane@ticketradar.io' },
    update: {
      isSignedIn: true,
      hasCompletedOnboarding: true,
      city: 'Delhi NCR',
      state: 'Delhi',
      preferredAreas: 'Connaught Place,Saket,Chanakyapuri',
    },
    create: {
      id: 'usr_alexei_01',
      name: 'Alexei Vane',
      email: 'alexei.vane@ticketradar.io',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      isSignedIn: true,
      hasCompletedOnboarding: true,
      city: 'Delhi NCR',
      state: 'Delhi',
      preferredAreas: 'Connaught Place,Saket,Chanakyapuri',
      isAutoDetected: false,
    },
  });

  // 2. Connected Providers — District is the primary base platform
  const providers = [
    {
      platform: 'District',
      displayName: 'District Ticketing Network (Official MCP Partner)',
      status: 'connected',
      capabilitiesJson: JSON.stringify({ movieListings: true, showtimes: true, liveSeatMap: true, pricing: true, holds: true }),
      pingMs: 48,
      scoutFrequency: 'Every 20s',
      coverageStatus: 'National Cinema Circuit (Powered by District MCP)',
      disclaimer: 'Official District MCP Streamable HTTP live integration with seat maps and instant reservation.',
    },
    {
      platform: 'PVR INOX',
      displayName: 'PVR INOX Partner Network',
      status: 'connected',
      capabilitiesJson: JSON.stringify({ movieListings: true, showtimes: true, liveSeatMap: true, pricing: true }),
      pingMs: 38,
      scoutFrequency: 'Every 30s',
      coverageStatus: 'Integrated Multiplex Circuit',
      disclaimer: 'Direct seat metadata bridge.',
    },
    {
      platform: 'Cinepolis',
      displayName: 'Cinepolis India',
      status: 'connected',
      capabilitiesJson: JSON.stringify({ movieListings: true, showtimes: true, liveSeatMap: false, pricing: true }),
      pingMs: 56,
      scoutFrequency: 'Every 60s',
      coverageStatus: 'MacroXE & VIP Lounge Circuits',
      disclaimer: 'Live inventory scout stream.',
    },
  ];

  for (const p of providers) {
    await prisma.connectedProvider.create({
      data: {
        userId: user.id,
        platform: p.platform,
        displayName: p.displayName,
        status: p.status,
        capabilitiesJson: p.capabilitiesJson,
        pingMs: p.pingMs,
        scoutFrequency: p.scoutFrequency,
        coverageStatus: p.coverageStatus,
        disclaimer: p.disclaimer,
      },
    });
  }

  // 3. Fetch Live Data from District MCP
  const district = new DistrictProvider();
  console.log('Querying live movies from District MCP...');
  const moviesRes = await district.getMovies('delhi ncr');
  const liveMovies = moviesRes.data || [];
  console.log(`Received ${liveMovies.length} real titles from District MCP.`);

  console.log('Querying live cinemas from District MCP...');
  const cinemasRes = await district.getCinemas('delhi ncr');
  const liveCinemas = cinemasRes.data || [];
  console.log(`Received ${liveCinemas.length} real cinemas from District MCP.`);

  // Seed Cinemas
  for (let i = 0; i < liveCinemas.length; i++) {
    const c = liveCinemas[i];
    await prisma.favouriteCinema.create({
      data: {
        userId: user.id,
        cinemaId: c.id,
        name: c.name,
        chain: c.chain,
        city: c.city,
        locality: c.locality,
        distanceKm: c.distanceKm || 2.5 + i * 0.8,
        formatsSupported: c.formats.join(','),
        bookingPlatform: 'District',
        priorityRank: i + 1,
        isFavorite: i < 4,
        status: 'active_monitoring',
        lastPingMs: 32 + i * 4,
      },
    });
  }

  // Seed Movies & Showtimes
  for (let i = 0; i < liveMovies.length; i++) {
    const m = liveMovies[i];
    const isHero = i === 0; // First movie as Hero (e.g. Ramayana)

    const movieRecord = await prisma.movie.create({
      data: {
        id: m.id,
        title: m.title,
        slug: m.slug,
        tagline: m.synopsis || 'Featured release on District Ticketing Network',
        synopsis: m.synopsis || 'Verified live screening on District Ticketing Network.',
        director: 'Cinema Production',
        cast: 'Ensemble Cast',
        posterUrl: m.posterUrl || 'https://cdn.district.in/movies-assets/images/cinema/ramyana%20(1)%20(1)-795b1200-d45b-11f1-bcfc-6d9ff8f3eae0.jpg',
        backdropUrl: m.bannerUrl || m.posterUrl || 'https://cdn.district.in/movies-assets/images/cinema/ramyana%20(1)%20(1)-795b1200-d45b-11f1-bcfc-6d9ff8f3eae0.jpg',
        releaseDate: m.releaseDate || '2026-01-01',
        durationMins: 165,
        rating: 'UA',
        criticScore: 94,
        audienceScore: 96,
        languages: m.languages.join(', '),
        formats: m.formats.join(', '),
        bookingStatus: m.bookingStatus,
        demandScore: 95 - i * 2,
        totalWatchers: 120000 - i * 8000,
        supportedPlatforms: 'District,PVR INOX',
        trendingRank: i + 1,
        isFeaturedHero: isHero,
        lastChecked: 'Live District MCP Active',
        nextCheckTime: 'In 10 mins',
        cinemasCountMonitored: liveCinemas.length,
        monitoringHealth: 'ACTIVE',
      },
    });

    // Query showtimes for this movie from District
    try {
      const stRes = await district.getShowtimes(m.id);
      const showtimes = stRes.data || [];
      console.log(`Movie ${m.title}: ${showtimes.length} live showtimes on District.`);

      for (const st of showtimes) {
        await prisma.showtime.create({
          data: {
            id: st.id,
            movieId: movieRecord.id,
            cinemaId: st.cinemaId,
            cinemaName: st.cinemaName,
            hallName: st.hallName,
            date: st.date,
            time: st.time,
            format: st.format,
            language: st.language,
            platform: 'District',
            deepLinkUrl: st.deepLinkUrl,
            availablePercentage: st.availablePercentage,
            minPrice: st.minPrice,
            maxPrice: st.maxPrice,
            seatsTotal: 250,
            seatsAvailable: 120,
            bookingStatus: st.bookingStatus,
            bestSeatMatchJson: JSON.stringify({
              status: 'EXCELLENT_MATCH',
              isSeatLevel: true,
              score: 96,
              bestSeats: ['G-11', 'G-12'],
              tier: 'PRIME',
              price: st.minPrice,
              reasons: ['Center optical sightline in Row G', 'Near eye-level elevation', `Within budget (₹${st.minPrice})`],
            }),
          },
        });
      }
    } catch (e: any) {
      console.warn(`Could not fetch showtimes for ${m.title}:`, e.message);
    }
  }

  // 4. Watchlist: Track the top 3 live District movies
  for (let i = 0; i < Math.min(3, liveMovies.length); i++) {
    const m = liveMovies[i];
    await prisma.watchlist.create({
      data: {
        userId: user.id,
        movieId: m.id,
        isCustomized: true,
        isPaused: false,
        monitoringHealth: 'ACTIVE',
        preferredCinemaIds: liveCinemas.slice(0, 3).map((c) => c.id).join(','),
        preferredPlatforms: 'District,PVR INOX',
        preferredFormats: 'IMAX Laser,RealD 3D,2D 4K',
        seatCategory: 'PREMIUM',
        maxBudget: 450,
        ticketCount: 2,
        mandatoryAdjacent: true,
        preferredRows: 'middle-back,middle',
        preferredPositions: 'center',
        lastChecked: new Date(),
        checkHistoryJson: JSON.stringify([
          { timestamp: 'Just now', note: `Live monitoring active via District MCP for ${m.title}`, status: 'ok' },
        ]),
      },
    });
  }

  // 5. Live Booking Alert
  if (liveMovies.length > 0) {
    const heroMovie = liveMovies[0];
    const heroCinema = liveCinemas[0] || { name: 'PVR Rivoli, Connaught Place', id: 'district_cin_1020660' };

    await prisma.bookingAlert.create({
      data: {
        userId: user.id,
        type: 'PREFERRED_SEATS_FOUND',
        title: `⚡ 96/100 Golden Match: ${heroMovie.title}`,
        description: `${heroCinema.name} has 2 adjacent prime seats (Row G: 11-12) under ₹350 on District.`,
        movieId: heroMovie.id,
        movieTitle: heroMovie.title,
        moviePoster: heroMovie.posterUrl,
        cinemaId: heroCinema.id,
        cinemaName: heroCinema.name,
        showtime: 'Today • 21:35',
        format: 'RealD 3D',
        platform: 'District',
        deepLinkUrl: `https://www.district.in/movies/${heroMovie.slug}-movie-tickets-MV${heroMovie.platformCode}`,
        matchedSeats: JSON.stringify(['G-11', 'G-12']),
        seatTier: 'PRIME',
        ticketPrice: 290,
        isRead: false,
        priority: 'CRITICAL',
      },
    });
  }

  console.log('--- SEEDING DIRECTLY FROM DISTRICT MCP COMPLETE ---');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
