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

export class PvrInoxProvider implements ITicketProvider {
  platform = 'PVR INOX' as const;
  displayName = 'PVR INOX Multiplex Network';
  requiresAuth = false;
  supportsLiveSeatMaps = false;

  private userAgent =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

  async healthCheck(): Promise<ProviderResult<{ pingMs: number; status: string }>> {
    const start = Date.now();
    try {
      const res = await fetch('https://www.pvrcinemas.com/', {
        method: 'HEAD',
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html',
        },
      });
      const pingMs = Date.now() - start;

      if (res.status === 403 || res.status === 429) {
        return {
          success: false,
          status: 'blocked_waf',
          error: 'PVR INOX edge protection (Akamai/Cloudflare) blocked unauthenticated ping.',
          timestamp: new Date().toISOString(),
          data: { pingMs, status: 'blocked_waf' },
        };
      }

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
        error: err.message || 'Network connection to PVR INOX failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getMovies(region?: string): Promise<ProviderResult<ProviderMovie[]>> {
    try {
      // PVR INOX web public movie listing endpoint
      const city = region || 'DELHI-NCR';
      const res = await fetch(`https://api.pvrcinemas.com/v1/movies/now-showing?city=${encodeURIComponent(city)}`, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'application/json',
        },
      });

      if (res.status === 403 || res.status === 401) {
        return {
          success: false,
          status: 'blocked_waf',
          error: 'PVR INOX API access requires Akamai bot verification or official partner API key.',
          timestamp: new Date().toISOString(),
        };
      }

      if (!res.ok) {
        return {
          success: false,
          status: 'error',
          error: `PVR INOX returned HTTP status ${res.status}`,
          timestamp: new Date().toISOString(),
        };
      }

      const data = await res.json();
      const movies: ProviderMovie[] = (data?.output?.movies || []).map((m: any) => ({
        id: `pvr_${m.id || m.filmId}`,
        platformCode: String(m.id || m.filmId),
        title: m.name || m.filmName,
        slug: (m.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        posterUrl: m.posterUrl || m.imageUrl,
        languages: m.languages || [m.language || 'Hindi'],
        formats: (m.formats && Array.isArray(m.formats)
          ? m.formats.map((f: string) => normalizeMovieFormat(f))
          : [normalizeMovieFormat('2D 4K')]),
        releaseDate: m.releaseDate,
        durationMins: m.duration,
        synopsis: m.synopsis,
        bookingStatus: m.isBookingOpen ? 'BOOKING_OPEN' : 'COMING_SOON',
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
        error: err.message || 'Failed to retrieve PVR INOX movie listings.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getMovieDetails(movieId: string): Promise<ProviderResult<ProviderMovie>> {
    const cleanId = movieId.replace(/^pvr_/, '');
    try {
      const res = await fetch(`https://api.pvrcinemas.com/v1/movies/${cleanId}`, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        return {
          success: false,
          status: res.status === 403 ? 'blocked_waf' : 'error',
          error: `PVR INOX movie details lookup returned HTTP ${res.status}`,
          timestamp: new Date().toISOString(),
        };
      }

      const data = await res.json();
      const m = data?.output;
      return {
        success: true,
        status: 'supported',
        data: {
          id: `pvr_${m.id}`,
          platformCode: String(m.id),
          title: m.name,
          slug: (m.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          posterUrl: m.posterUrl,
          languages: m.languages || [m.language || 'Hindi'],
          formats: (m.formats && Array.isArray(m.formats)
            ? m.formats.map((f: string) => normalizeMovieFormat(f))
            : [normalizeMovieFormat('2D 4K')]),
          releaseDate: m.releaseDate,
          bookingStatus: m.isBookingOpen ? 'BOOKING_OPEN' : 'COMING_SOON',
        },
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'PVR INOX details lookup failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getCinemas(region?: string): Promise<ProviderResult<ProviderCinema[]>> {
    try {
      const city = region || 'DELHI-NCR';
      const res = await fetch(`https://api.pvrcinemas.com/v1/cinemas?city=${encodeURIComponent(city)}`, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        return {
          success: false,
          status: res.status === 403 ? 'blocked_waf' : 'error',
          error: `PVR INOX cinema listings returned HTTP ${res.status}`,
          timestamp: new Date().toISOString(),
        };
      }

      const data = await res.json();
      const cinemas: ProviderCinema[] = (data?.output?.cinemas || []).map((c: any) => ({
        id: `pvr_cinema_${c.id}`,
        platformCode: String(c.id),
        name: c.name || `PVR ${c.location}`,
        chain: 'PVR INOX',
        city: c.city || city,
        locality: c.suburb || c.address || '',
        address: c.address,
        formats: (c.experiences && Array.isArray(c.experiences)
          ? c.experiences.map((f: string) => normalizeMovieFormat(f))
          : [normalizeMovieFormat('2D 4K'), normalizeMovieFormat('IMAX Laser')]),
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
        error: err.message || 'PVR INOX cinema discovery error.',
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
      status: 'blocked_waf',
      error:
        'PVR INOX direct showtime retrieval requires active Akamai session headers or registered app API key.',
      timestamp: new Date().toISOString(),
    };
  }

  async getSeatAvailability(showtimeId: string): Promise<ProviderResult<ProviderSeatAvailability>> {
    return {
      success: false,
      status: 'unsupported',
      error:
        'Direct seat map queries on PVR INOX are restricted to authenticated checkout sessions.',
      timestamp: new Date().toISOString(),
    };
  }

  getBookingUrl(params: BookingUrlParams): string {
    const movieSlug = params.movieTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `https://www.pvrcinemas.com/movies/${encodeURIComponent(movieSlug)}?cinemaId=${encodeURIComponent(
      params.cinemaId
    )}`;
  }
}
