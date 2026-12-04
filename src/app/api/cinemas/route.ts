import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';
import { districtProvider } from '@/providers';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: true, authenticated: false, data: [], count: 0 });
    }

    const { searchParams } = new URL(request.url);
    const sync = searchParams.get('sync') === 'true';
    const broad = searchParams.get('broad') === 'true';

    let cinemas = await prisma.favouriteCinema.findMany({
      where: { userId: user.id },
      orderBy: { priorityRank: 'asc' },
    });

    if (sync || cinemas.length === 0) {
      const coords = user.lat && user.lng ? { lat: user.lat, lng: user.lng } : undefined;
      const liveRes = await districtProvider.getCinemas(user.city, coords, { broad });
      if (liveRes.success && liveRes.data && liveRes.data.length > 0) {
        if (sync) {
          await prisma.favouriteCinema.deleteMany({ where: { userId: user.id } });
        }
        for (let i = 0; i < liveRes.data.length; i++) {
          const c = liveRes.data[i];
          await prisma.favouriteCinema.create({
            data: {
              userId: user.id,
              cinemaId: c.id,
              name: c.name,
              chain: c.chain,
              city: c.city || user.city,
              locality: c.locality || '',
              distanceKm: c.distanceKm || 3.0,
              formatsSupported: c.formats.join(','),
              bookingPlatform: 'District',
              isFavorite: i < 3,
              priorityRank: i + 1,
              status: 'active_monitoring',
              lastPingMs: 36,
            },
          });
        }
        cinemas = await prisma.favouriteCinema.findMany({
          where: { userId: user.id },
          orderBy: { priorityRank: 'asc' },
        });
      }
    }

    const formatted = cinemas.map((c) => ({
      ...c,
      formatsSupported: c.formatsSupported ? c.formatsSupported.split(',').filter(Boolean) : ['2D 4K'],
    }));

    return NextResponse.json({
      success: true,
      authenticated: true,
      data: formatted,
      count: formatted.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch cinemas' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const body = await request.json();

    const {
      cinemaId,
      name,
      chain,
      city,
      locality,
      distanceKm = 3.5,
      formatsSupported = ['IMAX Laser', 'Dolby Cinema'],
      bookingPlatform = 'District',
      priorityRank = 1,
    } = body;

    const cinema = await prisma.favouriteCinema.create({
      data: {
        userId: user.id,
        cinemaId: cinemaId || `cin_${Date.now()}`,
        name,
        chain: chain || name.split(' ')[0],
        city: city || user.city || 'Delhi NCR',
        locality: locality || '',
        distanceKm: Number(distanceKm),
        formatsSupported: Array.isArray(formatsSupported) ? formatsSupported.join(',') : formatsSupported,
        bookingPlatform,
        priorityRank: Number(priorityRank),
        isFavorite: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...cinema,
        formatsSupported: cinema.formatsSupported.split(',').filter(Boolean),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to add cinema' },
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
    const { id, priorityRank, isFavorite } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Cinema ID is required' }, { status: 400 });
    }

    const updated = await prisma.favouriteCinema.updateMany({
      where: { id, userId: user.id },
      data: {
        ...(priorityRank !== undefined && { priorityRank: Number(priorityRank) }),
        ...(isFavorite !== undefined && { isFavorite: Boolean(isFavorite) }),
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update cinema' },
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
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Cinema ID is required' }, { status: 400 });
    }

    await prisma.favouriteCinema.deleteMany({
      where: { id, userId: user.id },
    });

    return NextResponse.json({ success: true, message: 'Cinema removed' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete cinema' },
      { status: 500 }
    );
  }
}
