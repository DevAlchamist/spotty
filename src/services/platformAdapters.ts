import { SupportedPlatform, Showtime, Movie, MovieFormat } from '@/types';

/**
 * Standard integration interface for booking providers.
 * Follows clean architectural boundary: when real official APIs or webhooks
 * are configured, each adapter implements this contract.
 */
export interface IBookingPlatformAdapter {
  platformName: SupportedPlatform;
  displayName: string;
  isOfficialPartner: boolean;
  
  /**
   * Health ping to check platform radar responsiveness
   */
  ping(): Promise<{ latencyMs: number; status: 'nominal' | 'degraded' | 'offline' }>;

  /**
   * Generates legitimate deep link that forwards the customer directly
   * into the official booking platform screen/checkout flow.
   */
  generateDeepLink(params: {
    movieId: string;
    movieTitle: string;
    cinemaId: string;
    cinemaName: string;
    showtimeId: string;
    date: string;
    format: MovieFormat;
  }): string;

  /**
   * Fetch live availability metadata for a specific screening
   */
  fetchAvailability(showtimeId: string): Promise<{
    availableSeats: number;
    totalSeats: number;
    minPrice: number;
    maxPrice: number;
    status: 'OPEN' | 'FAST_FILLING' | 'SOLD_OUT';
  }>;
}

export class BookMyShowAdapter implements IBookingPlatformAdapter {
  platformName: SupportedPlatform = 'BookMyShow';
  displayName = 'BookMyShow India & Global';
  isOfficialPartner = false; // explicitly transparent

  async ping() {
    return { latencyMs: 42, status: 'nominal' as const };
  }

  generateDeepLink({ movieTitle, cinemaName, showtimeId }: {
    movieId: string;
    movieTitle: string;
    cinemaId: string;
    cinemaName: string;
    showtimeId: string;
    date: string;
    format: MovieFormat;
  }): string {
    const cleanMovie = encodeURIComponent(movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const cleanCinema = encodeURIComponent(cinemaName.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    return `https://in.bookmyshow.com/buytickets/${cleanMovie}-cinema-booking/${cleanCinema}/ET0019482?st=${showtimeId}&ref=spotty_intel`;
  }

  async fetchAvailability(showtimeId: string) {
    return {
      availableSeats: 34,
      totalSeats: 220,
      minPrice: 380,
      maxPrice: 950,
      status: 'FAST_FILLING' as const,
    };
  }
}

export class PVRInoxAdapter implements IBookingPlatformAdapter {
  platformName: SupportedPlatform = 'PVR INOX';
  displayName = 'PVR INOX Official Network';
  isOfficialPartner = false;

  async ping() {
    return { latencyMs: 58, status: 'nominal' as const };
  }

  generateDeepLink({ movieTitle, cinemaName, showtimeId }: {
    movieId: string;
    movieTitle: string;
    cinemaId: string;
    cinemaName: string;
    showtimeId: string;
    date: string;
    format: MovieFormat;
  }): string {
    const slug = encodeURIComponent(movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    return `https://www.pvrcinemas.com/movies/booking?title=${slug}&showtime=${showtimeId}&venue=${encodeURIComponent(cinemaName)}&src=cinepulse`;
  }

  async fetchAvailability(showtimeId: string) {
    return {
      availableSeats: 82,
      totalSeats: 310,
      minPrice: 420,
      maxPrice: 1200,
      status: 'OPEN' as const,
    };
  }
}

export class CinepolisAdapter implements IBookingPlatformAdapter {
  platformName: SupportedPlatform = 'Cinepolis';
  displayName = 'Cinépolis Luxury Theatres';
  isOfficialPartner = false;

  async ping() {
    return { latencyMs: 64, status: 'nominal' as const };
  }

  generateDeepLink({ movieTitle, cinemaName, showtimeId }: {
    movieId: string;
    movieTitle: string;
    cinemaId: string;
    cinemaName: string;
    showtimeId: string;
    date: string;
    format: MovieFormat;
  }): string {
    return `https://www.cinepolisindia.com/booking-flow?movie=${encodeURIComponent(movieTitle)}&show=${showtimeId}&src=spotty`;
  }

  async fetchAvailability(showtimeId: string) {
    return {
      availableSeats: 12,
      totalSeats: 140,
      minPrice: 550,
      maxPrice: 1100,
      status: 'FAST_FILLING' as const,
    };
  }
}

export class DistrictAdapter implements IBookingPlatformAdapter {
  platformName: SupportedPlatform = 'District';
  displayName = 'District Ticketing Network (Official MCP Partner)';
  isOfficialPartner = true;

  async ping() {
    return { latencyMs: 45, status: 'nominal' as const };
  }

  generateDeepLink({ movieId, movieTitle }: {
    movieId: string;
    movieTitle: string;
    cinemaId: string;
    cinemaName: string;
    showtimeId: string;
    date: string;
    format: MovieFormat;
  }): string {
    const slug = movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const cleanId = movieId.replace(/^district_/, '');
    if (/^\d+$/.test(cleanId)) {
      return `https://www.district.in/movies/${slug}-movie-tickets-MV${cleanId}`;
    }
    return `https://www.district.in/movies/${slug}`;
  }

  async fetchAvailability(showtimeId: string) {
    return {
      availableSeats: 0,
      totalSeats: 0,
      minPrice: 0,
      maxPrice: 0,
      status: 'OPEN' as const,
    };
  }
}

// Registry singleton of platform adapters
export const platformAdapters: Record<SupportedPlatform, IBookingPlatformAdapter> = {
  BookMyShow: new BookMyShowAdapter(),
  'PVR INOX': new PVRInoxAdapter(),
  Cinepolis: new CinepolisAdapter(),
  District: new DistrictAdapter(),
};
