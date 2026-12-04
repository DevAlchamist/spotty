import {
  ITicketProvider,
  ProviderResult,
  ProviderMovie,
  ProviderCinema,
  ProviderShowtime,
  ProviderSeatAvailability,
  BookingUrlParams,
  normalizeMovieFormat,
} from '../types';
import { MovieFormat } from '@/types';

export class CinepolisProvider implements ITicketProvider {
  platform = 'Cinepolis' as const;
  displayName = 'Cinepolis India';
  requiresAuth = false;
  supportsLiveSeatMaps = false;

  private userAgent =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

  async healthCheck(): Promise<ProviderResult<{ pingMs: number; status: string }>> {
    const start = Date.now();
    try {
      const res = await fetch('https://cinepolisindia.com/', {
        method: 'HEAD',
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html',
        },
      });
      const pingMs = Date.now() - start;

      return {
        success: res.ok,
        status: res.ok ? 'supported' : 'error',
        data: { pingMs, status: res.ok ? 'nominal' : `status_${res.status}` },
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'Network connection to Cinepolis failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getMovies(region?: string): Promise<ProviderResult<ProviderMovie[]>> {
    try {
      const res = await fetch('https://cinepolisindia.com/api/getNowShowingMovies', {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        return {
          success: false,
          status: res.status === 403 ? 'blocked_waf' : 'error',
          error: `Cinepolis movie listing endpoint returned HTTP ${res.status}`,
          timestamp: new Date().toISOString(),
        };
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.movies || [];

      const movies: ProviderMovie[] = list.map((m: any) => ({
        id: `cinepolis_${m.MovieId || m.id}`,
        platformCode: String(m.MovieId || m.id),
        title: m.MovieName || m.title,
        slug: (m.MovieName || m.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        posterUrl: m.PosterUrl || m.poster,
        languages: [m.Language || 'Hindi'],
        formats: [normalizeMovieFormat(m.Format)],
        releaseDate: m.ReleaseDate,
        bookingStatus: m.IsAdvanceBooking ? 'PRE_BOOKING' : 'BOOKING_OPEN',
      }));

      return {
        success: true,
        status: 'supported',
        data: movies,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'Cinepolis movie list retrieval failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getMovieDetails(movieId: string): Promise<ProviderResult<ProviderMovie>> {
    return {
      success: false,
      status: 'unsupported',
      error: 'Direct movie detail queries require cinema context on Cinepolis.',
      timestamp: new Date().toISOString(),
    };
  }

  async getCinemas(region?: string): Promise<ProviderResult<ProviderCinema[]>> {
    try {
      const res = await fetch('https://cinepolisindia.com/api/getCinemas', {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        return {
          success: false,
          status: 'error',
          error: `Cinepolis cinema listing returned HTTP ${res.status}`,
          timestamp: new Date().toISOString(),
        };
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.cinemas || [];

      const cinemas: ProviderCinema[] = list.map((c: any) => ({
        id: `cinepolis_${c.CinemaId || c.id}`,
        platformCode: String(c.CinemaId || c.id),
        name: c.CinemaName || c.name,
        chain: 'Cinepolis',
        city: c.City || region || 'Delhi',
        locality: c.Address || '',
        formats: [normalizeMovieFormat('2D'), normalizeMovieFormat('3D'), normalizeMovieFormat('IMAX')],
      }));

      return {
        success: true,
        status: 'supported',
        data: cinemas,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'Cinepolis cinema query failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getShowtimes(
    movieId: string,
    cinemaId?: string,
    date?: string
  ): Promise<ProviderResult<ProviderShowtime[]>> {
    return {
      success: false,
      status: 'unsupported',
      error: 'Cinepolis direct showtimes API requires dynamic session and cinema token.',
      timestamp: new Date().toISOString(),
    };
  }

  async getSeatAvailability(showtimeId: string): Promise<ProviderResult<ProviderSeatAvailability>> {
    return {
      success: false,
      status: 'unsupported',
      error: 'Cinepolis live seat mapping is only available inside active checkout sessions.',
      timestamp: new Date().toISOString(),
    };
  }

  getBookingUrl(params: BookingUrlParams): string {
    const slug = params.movieTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `https://cinepolisindia.com/movie-details/${encodeURIComponent(slug)}`;
  }
}
