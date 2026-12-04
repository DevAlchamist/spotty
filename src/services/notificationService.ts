import { prisma } from '@/lib/prisma';
import { FcmPushService } from '@/services/fcmPush';

export interface AlertPayload {
  userId: string;
  type:
    | 'ADVANCE_BOOKING_OPENED'
    | 'PREFERRED_CINEMA_SHOW_ADDED'
    | 'PREFERRED_SEATS_FOUND'
    | 'SOLD_OUT_SEATS_RELEASED'
    | 'LOWER_PRICE_AVAILABLE';
  title: string;
  description: string;
  movieId: string;
  movieTitle: string;
  moviePoster?: string;
  cinemaId: string;
  cinemaName: string;
  showtime: string;
  format: string;
  platform: string;
  deepLinkUrl: string;
  matchedSeats: string[];
  seatTier?: string;
  ticketPrice: number;
  priority?: 'HIGH' | 'MEDIUM' | 'URGENT';
}

export class NotificationService {
  /**
   * Dispatches an alert with theater-level anti-pileup deduplication.
   * Ensures a theater opening or new-theater discovery emits once per cinema rather than per showtime slot.
   */
  static async emitAlert(payload: AlertPayload, deduplicationWindowHours = 24) {
    const windowHours =
      payload.type === 'SOLD_OUT_SEATS_RELEASED'
        ? Math.min(deduplicationWindowHours, 6)
        : payload.type === 'PREFERRED_SEATS_FOUND'
        ? Math.min(deduplicationWindowHours, 12)
        : deduplicationWindowHours;
    const windowStart = new Date(Date.now() - windowHours * 60 * 60 * 1000);
    const matchedSeatsJson = JSON.stringify(payload.matchedSeats);

    const whereClause: Record<string, any> = {
      userId: payload.userId,
      movieId: payload.movieId,
      cinemaId: payload.cinemaId,
      type: payload.type,
      createdAt: { gte: windowStart },
    };

    // Only key on specific showtime/seats for genuine seat cancellation drops
    if (payload.type === 'SOLD_OUT_SEATS_RELEASED') {
      whereClause.showtime = payload.showtime;
      whereClause.matchedSeats = matchedSeatsJson;
    }

    const existingAlert = await prisma.bookingAlert.findFirst({
      where: whereClause,
    });

    if (existingAlert) {
      return { created: false, reason: 'Deduplicated: similar alert recently emitted for this theater.' };
    }

    const alert = await prisma.bookingAlert.create({
      data: {
        userId: payload.userId,
        type: payload.type,
        title: payload.title,
        description: payload.description,
        movieId: payload.movieId,
        movieTitle: payload.movieTitle,
        moviePoster: payload.moviePoster,
        cinemaId: payload.cinemaId,
        cinemaName: payload.cinemaName,
        showtime: payload.showtime,
        format: payload.format,
        platform: payload.platform,
        deepLinkUrl: payload.deepLinkUrl,
        matchedSeats: matchedSeatsJson,
        seatTier: payload.seatTier || 'PRIME',
        ticketPrice: payload.ticketPrice,
        priority: payload.priority || 'HIGH',
        isRead: false,
      },
    });

    // Dispatch background FCM Android push non-blocking if user has registered mobile devices
    const userSettings = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { browserPush: true },
    });
    if (userSettings?.browserPush !== false) {
      await FcmPushService.sendAlertToUserDevices({
        userId: payload.userId,
        alertId: alert.id,
        type: payload.type,
        title: payload.title,
        body: payload.description,
        movieId: payload.movieId,
        cinemaId: payload.cinemaId,
        deepLinkUrl: payload.deepLinkUrl,
        priority: payload.priority,
      }).catch((err) => console.warn('Background push dispatch skipped:', err));
    }

    return { created: true, alert };
  }
}
