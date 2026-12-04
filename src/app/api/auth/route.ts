import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, SESSION_COOKIE_NAME } from '@/lib/userSession';

function formatUserResponse(user: any) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl:
      user.avatarUrl ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=C6FF3D&color=101010&bold=true`,
    isSignedIn: Boolean(user.isSignedIn),
    hasCompletedOnboarding: Boolean(user.hasCompletedOnboarding),
    location: {
      city: user.city,
      state: user.state,
      lat: user.lat ?? undefined,
      lng: user.lng ?? undefined,
      preferredAreas: user.preferredAreas ? user.preferredAreas.split(',').filter(Boolean) : [],
      isAutoDetected: Boolean(user.isAutoDetected),
    },
    notificationSettings: {
      browserPush: user.browserPush,
      telegramWebhook: false,
      advanceBookingOpened: user.advanceBookingOpened,
      preferredCinemaAddedShow: user.preferredCinemaAddedShow,
      preferredSeatsAvailable: user.preferredSeatsAvailable,
      soldOutSeatsReleased: user.soldOutSeatsReleased,
      lowerPriceOptionAppeared: user.lowerPriceOptionAppeared,
      opportunityExpiringSoon: user.opportunityExpiringSoon,
      soundChime: user.soundChime,
      frequency: user.frequency || 'realtime',
    },
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        user: null,
      });
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      user: formatUserResponse(user),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Session verification failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawEmail = String(body.email || '').trim().toLowerCase();
    const rawName = String(body.name || '').trim();
    const provider = String(body.provider || 'email');

    if (!rawEmail || !rawEmail.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'A valid email address is required to sign in.' },
        { status: 400 }
      );
    }

    const derivedName =
      rawName ||
      rawEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    let user = await prisma.user.findUnique({
      where: { email: rawEmail },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: derivedName,
          email: rawEmail,
          avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(derivedName)}&background=C6FF3D&color=101010&bold=true`,
          isSignedIn: true,
          hasCompletedOnboarding: false,
          city: 'Delhi NCR',
          state: 'Delhi',
          preferredAreas: '',
          isAutoDetected: false,
        },
      });

      // Initialize default SeatPreference & ConnectedProvider rows for the new user
      await prisma.seatPreference.create({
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

      await prisma.connectedProvider.createMany({
        data: [
          {
            userId: user.id,
            platform: 'District',
            displayName: 'District Ticketing Network (Official MCP Partner)',
            status: 'connected',
            pingMs: 42,
            scoutFrequency: 'Every 20s',
            coverageStatus: 'National Cinema Circuit (Powered by District MCP)',
            disclaimer: 'Official District MCP Streamable HTTP live integration.',
          },
          {
            userId: user.id,
            platform: 'PVR INOX',
            displayName: 'PVR INOX Partner Network',
            status: 'connected',
            pingMs: 54,
            scoutFrequency: 'Every 30s',
            coverageStatus: 'Integrated Multiplex Circuit',
            disclaimer: 'Direct seat metadata bridge.',
          },
          {
            userId: user.id,
            platform: 'Cinepolis',
            displayName: 'Cinepolis India',
            status: 'connected',
            pingMs: 68,
            scoutFrequency: 'Every 60s',
            coverageStatus: 'MacroXE & VIP Lounge Circuits',
            disclaimer: 'Live inventory scout stream.',
          },
        ],
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          isSignedIn: true,
          ...(rawName ? { name: rawName } : {}),
        },
      });
    }

    const res = NextResponse.json({
      success: true,
      authenticated: true,
      authMethod: provider,
      user: formatUserResponse(user),
    });

    res.cookies.set(SESSION_COOKIE_NAME, user.id, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    return res;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Authentication failed' },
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
    const updateData: any = {};

    if (typeof body.hasCompletedOnboarding === 'boolean') {
      updateData.hasCompletedOnboarding = body.hasCompletedOnboarding;
    }
    if (body.name) {
      updateData.name = String(body.name);
    }
    if (body.location) {
      if (body.location.city) updateData.city = String(body.location.city);
      if (body.location.state !== undefined) updateData.state = String(body.location.state);
      if (typeof body.location.lat === 'number') updateData.lat = body.location.lat;
      if (typeof body.location.lng === 'number') updateData.lng = body.location.lng;
      if (Array.isArray(body.location.preferredAreas)) {
        updateData.preferredAreas = body.location.preferredAreas.join(',');
      }
      if (typeof body.location.isAutoDetected === 'boolean') {
        updateData.isAutoDetected = body.location.isAutoDetected;
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      user: formatUserResponse(updated),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Profile update failed' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, message: 'Signed out' });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
