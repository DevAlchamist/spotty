import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';
import { districtProvider } from '@/providers';
import {
  analyzeCenterAndTierAvailability,
  evaluateProviderSeatAvailability,
} from '@/services/seatIntelligence';
import { UserSeatPreferences } from '@/types';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const showtimeId = searchParams.get('showtimeId');
    let cinemaId = searchParams.get('cinemaId') || undefined;

    if (!showtimeId) {
      return NextResponse.json({ success: false, error: 'showtimeId is required' }, { status: 400 });
    }

    if (!cinemaId) {
      const dbShowtime = await prisma.showtime.findUnique({ where: { id: showtimeId } });
      cinemaId = dbShowtime?.cinemaId;
    }

    const seatRes = await districtProvider.getSeatAvailability(showtimeId, cinemaId);
    if (!seatRes.success || !seatRes.data) {
      return NextResponse.json(
        { success: false, error: seatRes.error || 'Could not retrieve live seat layout' },
        { status: 502 }
      );
    }

    const user = await getCurrentUser();
    const pref = user?.seatPreference;
    const seatPrefs: UserSeatPreferences = {
      preferredRows: (pref?.preferredRows.split(',') as any) || ['middle-back', 'middle'],
      preferredSeatPositions: (pref?.preferredSeatPositions.split(',') as any) || ['center', 'center-aisle'],
      seatCategory: (pref?.seatCategory as any) || 'PRIME',
      pricePreference: (pref?.pricePreference as any) || 'best_value',
      maxTicketPrice: pref?.maxTicketPrice || 450,
      preferredFormats: (pref?.preferredFormats.split(',') as any) || ['IMAX Laser', 'RealD 3D'],
      seatCount: pref?.seatCount || 2,
      mandatoryAdjacent: pref?.mandatoryAdjacent ?? true,
      preferredCinemaIds: user?.favouriteCinemas.map((c) => c.cinemaId) || [],
      priorityMode: (pref?.priorityMode as any) || 'position_first',
    };

    const evaluation = evaluateProviderSeatAvailability(seatRes.data, seatPrefs);
    const centerMetrics = analyzeCenterAndTierAvailability(seatRes.data);

    return NextResponse.json({
      success: true,
      data: {
        ...seatRes.data,
        evaluation,
        centerMetrics,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Live seat fetch error' },
      { status: 500 }
    );
  }
}
