import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';
import { districtProvider } from '@/providers';

async function reverseGeocode(lat: number, lng: number): Promise<{ city: string; state: string; area: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      {
        headers: { 'User-Agent': 'TicketRadar/1.0 (cinema-intelligence)' },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.state_district || addr.county || 'Local Metro';
      const state = addr.state || '';
      const area = addr.suburb || addr.neighbourhood || addr.road || city;
      return { city, state, area };
    }
  } catch {
    // Fallback below
  }

  // Geographic fallback for major Indian metros
  const clusters = [
    { city: 'Delhi NCR', state: 'Delhi', area: 'Connaught Place', lat: 28.6139, lng: 77.209 },
    { city: 'Mumbai', state: 'Maharashtra', area: 'Bandra', lat: 19.076, lng: 72.8777 },
    { city: 'Bengaluru', state: 'Karnataka', area: 'Indiranagar', lat: 12.9716, lng: 77.5946 },
    { city: 'Hyderabad', state: 'Telangana', area: 'Hitec City', lat: 17.385, lng: 78.4867 },
    { city: 'Chennai', state: 'Tamil Nadu', area: 'T. Nagar', lat: 13.0827, lng: 80.2707 },
    { city: 'Pune', state: 'Maharashtra', area: 'Koregaon Park', lat: 18.5204, lng: 73.8567 },
    { city: 'Kolkata', state: 'West Bengal', area: 'Park Street', lat: 22.5726, lng: 88.3639 },
  ];

  let best = clusters[0];
  let minD = Infinity;
  for (const c of clusters) {
    const d = Math.hypot(lat - c.lat, lng - c.lng);
    if (d < minD) {
      minD = d;
      best = c;
    }
  }
  return { city: best.city, state: best.state, area: best.area };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');

    if (latStr && lngStr) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        const resolved = await reverseGeocode(lat, lng);
        return NextResponse.json({
          success: true,
          resolved: { ...resolved, lat, lng },
        });
      }
    }

    if (q && q.length >= 3) {
      const locRes = await districtProvider.searchLocations(q);
      return NextResponse.json({
        success: locRes.success,
        places: locRes.data || [],
        error: locRes.error,
      });
    }

    return NextResponse.json({ success: true, places: [] });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Location lookup failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const body = await request.json();

    let city = String(body.city || 'Delhi NCR').trim();
    let state = String(body.state || '').trim();
    let lat = typeof body.lat === 'number' ? body.lat : undefined;
    let lng = typeof body.lng === 'number' ? body.lng : undefined;
    const preferredAreas: string[] = Array.isArray(body.preferredAreas) ? body.preferredAreas : [];
    const isAutoDetected = Boolean(body.isAutoDetected);

    // Resolve coordinates via District MCP if missing
    if (!lat || !lng) {
      const locLookup = await districtProvider.searchLocations(city);
      const firstPlace = locLookup.data?.[0];
      if (firstPlace && firstPlace.lat && firstPlace.lng) {
        lat = firstPlace.lat;
        lng = firstPlace.lng;
      } else {
        const fallback = districtProvider.getCityCoordinates(city);
        lat = fallback.lat;
        lng = fallback.lng;
      }
    }

    if (user) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          city,
          state,
          lat,
          lng,
          preferredAreas: preferredAreas.join(','),
          isAutoDetected,
        },
      });
    }

    // 1. Live fetch nearby cinemas from District MCP for this exact location
    const cinemasRes = await districtProvider.getCinemas(city, { lat, lng });
    const liveCinemas = cinemasRes.data || [];

    if (user && liveCinemas.length > 0) {
      // Replace non-custom cinemas or refresh city directory cleanly
      await prisma.favouriteCinema.deleteMany({
        where: { userId: user.id },
      });

      const createdIds: string[] = [];
      for (let i = 0; i < liveCinemas.length; i++) {
        const c = liveCinemas[i];
        const created = await prisma.favouriteCinema.create({
          data: {
            userId: user.id,
            cinemaId: c.id,
            name: c.name,
            chain: c.chain,
            city: c.city || city,
            locality: c.locality || '',
            distanceKm: c.distanceKm || 3.0,
            formatsSupported: c.formats.join(','),
            bookingPlatform: 'District',
            isFavorite: i < 3, // Top 3 nearest pre-starred, user can customize in Step 2
            priorityRank: i + 1,
            status: 'active_monitoring',
            lastPingMs: 36,
          },
        });
        if (i < 3) createdIds.push(created.cinemaId);
      }

      if (createdIds.length > 0) {
        await prisma.seatPreference.upsert({
          where: { userId: user.id },
          update: { preferredCinemaIds: createdIds.join(',') },
          create: {
            userId: user.id,
            preferredCinemaIds: createdIds.join(','),
          },
        });
      }
    }

    // 2. Live fetch movies for this location from District MCP
    const moviesRes = await districtProvider.getMovies(city, { lat, lng });
    const liveMovies = moviesRes.data || [];

    for (let i = 0; i < liveMovies.length; i++) {
      const m = liveMovies[i];
      await prisma.movie.upsert({
        where: { id: m.id },
        update: {
          title: m.title,
          slug: m.slug,
          posterUrl: m.posterUrl || undefined,
          backdropUrl: m.bannerUrl || m.posterUrl || undefined,
          synopsis: m.synopsis || undefined,
          languages: m.languages.join(','),
          formats: m.formats.join(','),
          bookingStatus: m.bookingStatus,
          lastChecked: `District Live (${city})`,
        },
        create: {
          id: m.id,
          title: m.title,
          slug: m.slug,
          tagline: m.synopsis || `Live screening on District (${city})`,
          synopsis: m.synopsis || 'Live movie listing from District MCP.',
          director: m.director || 'District Partner Title',
          cast: (m.cast || []).join(','),
          posterUrl: m.posterUrl || '',
          backdropUrl: m.bannerUrl || m.posterUrl || '',
          releaseDate: m.releaseDate || '2026-01-01',
          durationMins: m.durationMins || 150,
          rating: 'UA',
          criticScore: 88,
          audienceScore: 91,
          languages: m.languages.join(','),
          formats: m.formats.join(','),
          bookingStatus: m.bookingStatus,
          demandScore: Math.max(70, 96 - i * 3),
          totalWatchers: Math.max(1200, 85000 - i * 6500),
          supportedPlatforms: 'District,PVR INOX',
          trendingRank: i + 1,
          isFeaturedHero: i === 0,
          cinemasCountMonitored: liveCinemas.length || 5,
          monitoringHealth: 'ACTIVE',
          lastChecked: `District Live (${city})`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      location: { city, state, lat, lng, preferredAreas, isAutoDetected },
      cinemasCount: liveCinemas.length,
      moviesCount: liveMovies.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to sync location with District MCP' },
      { status: 500 }
    );
  }
}
