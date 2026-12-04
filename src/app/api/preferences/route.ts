import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: true, authenticated: false, data: null });
    }

    let pref = await prisma.seatPreference.findUnique({
      where: { userId: user.id },
    });

    if (!pref) {
      pref = await prisma.seatPreference.create({
        data: {
          userId: user.id,
          preferredRows: 'middle-back,middle',
          preferredSeatPositions: 'center,center-aisle',
          seatCategory: 'PRIME',
          pricePreference: 'best_value',
          maxTicketPrice: 450,
          preferredFormats: 'IMAX Laser,Dolby Cinema,RealD 3D',
          seatCount: 2,
          mandatoryAdjacent: true,
          preferredCinemaIds: '',
          priorityMode: 'position_first',
        },
      });
    }

    const formatted = {
      ...pref,
      preferredRows: pref.preferredRows ? pref.preferredRows.split(',').filter(Boolean) : ['middle-back', 'middle'],
      preferredSeatPositions: pref.preferredSeatPositions ? pref.preferredSeatPositions.split(',').filter(Boolean) : ['center'],
      preferredFormats: pref.preferredFormats ? pref.preferredFormats.split(',').filter(Boolean) : ['IMAX Laser', 'Dolby Cinema'],
      preferredCinemaIds: pref.preferredCinemaIds ? pref.preferredCinemaIds.split(',').filter(Boolean) : [],
      notifications: {
        browserPush: user.browserPush,
        advanceBookingOpened: user.advanceBookingOpened,
        preferredCinemaAddedShow: user.preferredCinemaAddedShow,
        preferredSeatsAvailable: user.preferredSeatsAvailable,
        soldOutSeatsReleased: user.soldOutSeatsReleased,
        soundChime: user.soundChime,
        frequency: user.frequency,
      },
    };

    return NextResponse.json({ success: true, authenticated: true, data: formatted });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch preferences' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const body = await request.json();

    const {
      preferredRows,
      preferredSeatPositions,
      seatCategory,
      pricePreference,
      maxTicketPrice,
      preferredFormats,
      seatCount,
      mandatoryAdjacent,
      preferredCinemaIds,
      priorityMode,
      notifications,
    } = body;

    const updatedPref = await prisma.seatPreference.upsert({
      where: { userId: user.id },
      update: {
        ...(preferredRows && {
          preferredRows: Array.isArray(preferredRows) ? preferredRows.join(',') : preferredRows,
        }),
        ...(preferredSeatPositions && {
          preferredSeatPositions: Array.isArray(preferredSeatPositions)
            ? preferredSeatPositions.join(',')
            : preferredSeatPositions,
        }),
        ...(seatCategory && { seatCategory }),
        ...(pricePreference && { pricePreference }),
        ...(maxTicketPrice !== undefined && { maxTicketPrice: Number(maxTicketPrice) }),
        ...(preferredFormats && {
          preferredFormats: Array.isArray(preferredFormats) ? preferredFormats.join(',') : preferredFormats,
        }),
        ...(seatCount !== undefined && { seatCount: Number(seatCount) }),
        ...(mandatoryAdjacent !== undefined && { mandatoryAdjacent: Boolean(mandatoryAdjacent) }),
        ...(preferredCinemaIds && {
          preferredCinemaIds: Array.isArray(preferredCinemaIds)
            ? preferredCinemaIds.join(',')
            : preferredCinemaIds,
        }),
        ...(priorityMode && { priorityMode }),
      },
      create: {
        userId: user.id,
        preferredRows: Array.isArray(preferredRows) ? preferredRows.join(',') : preferredRows || 'middle-back,middle',
        preferredSeatPositions: Array.isArray(preferredSeatPositions)
          ? preferredSeatPositions.join(',')
          : preferredSeatPositions || 'center,center-aisle',
        seatCategory: seatCategory || 'PRIME',
        pricePreference: pricePreference || 'best_value',
        maxTicketPrice: maxTicketPrice ? Number(maxTicketPrice) : 450,
        preferredFormats: Array.isArray(preferredFormats)
          ? preferredFormats.join(',')
          : preferredFormats || 'IMAX Laser,Dolby Cinema',
        seatCount: seatCount ? Number(seatCount) : 2,
        mandatoryAdjacent: mandatoryAdjacent !== undefined ? Boolean(mandatoryAdjacent) : true,
        preferredCinemaIds: Array.isArray(preferredCinemaIds)
          ? preferredCinemaIds.join(',')
          : preferredCinemaIds || '',
        priorityMode: priorityMode || 'position_first',
      },
    });

    if (notifications) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(notifications.browserPush !== undefined && { browserPush: Boolean(notifications.browserPush) }),
          ...(notifications.advanceBookingOpened !== undefined && {
            advanceBookingOpened: Boolean(notifications.advanceBookingOpened),
          }),
          ...(notifications.preferredCinemaAddedShow !== undefined && {
            preferredCinemaAddedShow: Boolean(notifications.preferredCinemaAddedShow),
          }),
          ...(notifications.preferredSeatsAvailable !== undefined && {
            preferredSeatsAvailable: Boolean(notifications.preferredSeatsAvailable),
          }),
          ...(notifications.soldOutSeatsReleased !== undefined && {
            soldOutSeatsReleased: Boolean(notifications.soldOutSeatsReleased),
          }),
          ...(notifications.soundChime !== undefined && { soundChime: Boolean(notifications.soundChime) }),
          ...(notifications.frequency && { frequency: notifications.frequency }),
        },
      });
    }

    return NextResponse.json({ success: true, data: updatedPref });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update preferences' },
      { status: 500 }
    );
  }
}
