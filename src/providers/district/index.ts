import {
  ITicketProvider,
  ProviderResult,
  ProviderMovie,
  ProviderCinema,
  ProviderShowtime,
  ProviderSeatAvailability,
  ProviderSeatCategory,
  ProviderSeatCoordinate,
  BookingUrlParams,
  normalizeMovieFormat,
} from '../types';
import { MovieFormat, SeatTier } from '@/types';

export interface GeoCoords {
  lat: number;
  lng: number;
}

export interface DistrictPlaceMatch {
  name: string;
  address: string;
  type: string;
  lat: number;
  lng: number;
  distanceKm?: number;
}

export interface DistrictCinemaDetail {
  id: string;
  name: string;
  address: string;
  city: string;
  lat?: number;
  lng?: number;
  amenities: string[];
  image?: string;
}

export interface DistrictShowtimeMatrixSession {
  id: string;
  startTime: string;
  date: string;
  time: string;
  language: string;
  rawFormat: string;
  format: MovieFormat;
  screen: string;
  premiumLabel?: string;
  minPrice?: number;
  maxPrice?: number;
  availableSeats?: number;
  deepLinkUrl: string;
}

export interface DistrictShowtimeMatrixCinema {
  cinemaId: string;
  platformCode: string;
  name: string;
  address: string;
  city: string;
  distanceKm?: number;
  sessions: DistrictShowtimeMatrixSession[];
}

export interface DistrictShowtimeMatrixData {
  date: string;
  availableDates: string[];
  movieName: string;
  cinemas: DistrictShowtimeMatrixCinema[];
}

const MATRIX_CACHE_TTL_MS = 2 * 60 * 1000;
const SEAT_CACHE_TTL_MS = 90 * 1000;
const cinemaDetailCache = new Map<string, DistrictCinemaDetail>();
const showtimeMatrixCache = new Map<
  string,
  { expiresAt: number; data: DistrictShowtimeMatrixData }
>();
const inFlightMatrix = new Map<string, Promise<ProviderResult<DistrictShowtimeMatrixData>>>();
const seatAvailabilityCache = new Map<
  string,
  { expiresAt: number; data: ProviderSeatAvailability }
>();
const inFlightSeatAvailability = new Map<
  string,
  Promise<ProviderResult<ProviderSeatAvailability>>
>();

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export class DistrictProvider implements ITicketProvider {
  platform = 'District' as const;
  displayName = 'District Ticketing Network (Official MCP Partner)';
  requiresAuth = false; // Auto-acquires guest token or uses user session
  supportsLiveSeatMaps = true;

  private mcpEndpoint = 'https://mcp-server.district.in/v2/mcp';
  private tokenEndpoint = 'https://mcp-server.district.in/v2/token';
  private registerEndpoint = 'https://mcp-server.district.in/v2/register';

  private clientId = 'mcpc_UJzrS_VUTVkmiSzUCiW8IDA-';
  private accessToken: string | null = process.env.DISTRICT_MCP_TOKEN || null;
  private tokenExpiresAt = 0;

  getCityCoordinates(region?: string, coords?: GeoCoords): GeoCoords {
    if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng) && coords.lat !== 0 && coords.lng !== 0) {
      return { lat: coords.lat, lng: coords.lng };
    }
    const r = (region || 'delhi ncr').toLowerCase();
    if (r.includes('mumbai') || r.includes('navi mumbai') || r.includes('thane')) return { lat: 19.076, lng: 72.8777 };
    if (r.includes('bengaluru') || r.includes('bangalore')) return { lat: 12.9716, lng: 77.5946 };
    if (r.includes('hyderabad')) return { lat: 17.385, lng: 78.4867 };
    if (r.includes('chennai')) return { lat: 13.0827, lng: 80.2707 };
    if (r.includes('pune')) return { lat: 18.5204, lng: 73.8567 };
    if (r.includes('kolkata')) return { lat: 22.5726, lng: 88.3639 };
    if (r.includes('ahmedabad')) return { lat: 23.0225, lng: 72.5714 };
    if (r.includes('chandigarh')) return { lat: 30.7333, lng: 76.7794 };
    if (r.includes('jaipur')) return { lat: 26.9124, lng: 75.7873 };
    if (r.includes('kochi')) return { lat: 9.9312, lng: 76.2673 };
    if (r.includes('lucknow')) return { lat: 26.8467, lng: 80.9462 };
    return { lat: 28.6139, lng: 77.209 }; // Default: Delhi NCR
  }

  private async ensureToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60000) {
      return this.accessToken;
    }

    try {
      let res = await fetch(this.tokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: this.clientId,
          grant_type: 'urn:district:params:oauth:grant-type:guest',
          scope: 'district',
        }),
      });

      if (!res.ok) {
        const regRes = await fetch(this.registerEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_name: 'TicketRadar',
            redirect_uris: ['http://localhost:3000/callback'],
            grant_types: ['authorization_code', 'refresh_token', 'urn:district:params:oauth:grant-type:guest'],
            response_types: ['code'],
            scope: 'district',
          }),
        });
        if (regRes.ok) {
          const regData = await regRes.json();
          this.clientId = regData.client_id;
          res = await fetch(this.tokenEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: this.clientId,
              grant_type: 'urn:district:params:oauth:grant-type:guest',
              scope: 'district',
            }),
          });
        }
      }

      if (res.ok) {
        const data = await res.json();
        this.accessToken = data.access_token;
        this.tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
        return this.accessToken!;
      }
    } catch (e) {
      console.warn('District token acquisition error:', e);
    }

    return this.accessToken || '';
  }

  private async callMcpTool(name: string, args: Record<string, any>): Promise<any> {
    const maxAttempts = 3;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let token = await this.ensureToken();
      if (!token) {
        throw new Error('Unable to authenticate with District MCP Partner Portal.');
      }

      const res = await fetch(this.mcpEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          Accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'tools/call',
          id: Date.now() + attempt,
          params: {
            name,
            arguments: args,
          },
        }),
      });

      if (res.status === 401 && attempt < maxAttempts - 1) {
        this.accessToken = null;
        this.tokenExpiresAt = 0;
        continue;
      }

      if ((res.status === 429 || res.status === 503) && attempt < maxAttempts - 1) {
        const retryAfterSec = Number(res.headers.get('retry-after'));
        const delayMs =
          Number.isFinite(retryAfterSec) && retryAfterSec > 0
            ? Math.min(retryAfterSec * 1000, 2500)
            : 650 * (attempt + 1);
        await new Promise((r) => setTimeout(r, delayMs));
        lastError = new Error(`District MCP returned HTTP status ${res.status}`);
        continue;
      }

      if (!res.ok) {
        throw new Error(`District MCP returned HTTP status ${res.status}`);
      }

      const text = await res.text();
      const match = text.match(/data:\s*(\{.*\})/);
      if (match) {
        const parsed = JSON.parse(match[1]);
        if (parsed.error) {
          throw new Error(parsed.error.message || 'District MCP tool error');
        }
        const content = parsed.result?.content?.[0]?.text;
        if (content) {
          try {
            return JSON.parse(content);
          } catch {
            return { raw: content };
          }
        }
        return parsed.result;
      }

      return JSON.parse(text);
    }

    throw lastError || new Error('District MCP call failed after retries.');
  }

  async healthCheck(): Promise<ProviderResult<{ pingMs: number; status: string }>> {
    const start = Date.now();
    try {
      const token = await this.ensureToken();
      const pingMs = Date.now() - start;

      return {
        success: !!token,
        status: token ? 'supported' : 'error',
        data: { pingMs, status: token ? 'connected' : 'auth_failed' },
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'Failed to ping District MCP server.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Resolve a city/area/place string into real coordinates using District MCP consumer.location_search.
   */
  async searchLocations(query: string): Promise<ProviderResult<DistrictPlaceMatch[]>> {
    try {
      const data = await this.callMcpTool('execute', {
        operation: 'consumer.location_search',
        arguments: {
          searched_text: query.trim(),
        },
      });

      const places: DistrictPlaceMatch[] = (data?.places || []).map((p: any) => ({
        name: p.name,
        address: p.address || p.name,
        type: p.type || 'city',
        lat: Number(p.lat),
        lng: Number(p.lng),
        distanceKm: p.distance_km,
      }));

      return {
        success: true,
        status: 'supported',
        data: places,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'Location search failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  private mapDiscoveryItem(item: any): ProviderMovie {
    return {
      id: `district_${item.id}`,
      platformCode: String(item.id),
      title: item.name?.toUpperCase() || 'UNTITLED',
      slug: (item.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
      posterUrl: item.image || item.poster || undefined,
      bannerUrl: item.banner || item.image || undefined,
      languages: Array.isArray(item.languages) && item.languages.length > 0 ? item.languages : ['Hindi', 'English'],
      formats: ['IMAX Laser', 'Dolby Cinema', '2D 4K'] as MovieFormat[],
      releaseDate: item.date ? new Date(Number(item.date) * 1000).toISOString().split('T')[0] : undefined,
      synopsis: item.description || undefined,
      bookingStatus: 'BOOKING_OPEN',
    };
  }

  async getMovies(region?: string, coords?: GeoCoords): Promise<ProviderResult<ProviderMovie[]>> {
    try {
      const { lat, lng } = this.getCityCoordinates(region, coords);
      const data = await this.callMcpTool('execute', {
        operation: 'consumer.discovery',
        arguments: {
          layout_type: 'movies_home_v2',
          lat,
          lng,
        },
      });

      const movieMap = new Map<string, ProviderMovie>();
      const rails = data?.rails || [];

      for (const rail of rails) {
        for (const item of rail.items || []) {
          if ((item.type === 'movie' || item.id) && !movieMap.has(String(item.id))) {
            movieMap.set(String(item.id), this.mapDiscoveryItem(item));
          }
        }
      }

      return {
        success: true,
        status: 'supported',
        data: Array.from(movieMap.values()),
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'Failed to query District MCP movies.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Search live District catalog for any movie or cinema keyword.
   */
  async searchMovies(keyword: string, region?: string, coords?: GeoCoords): Promise<ProviderResult<ProviderMovie[]>> {
    try {
      const { lat, lng } = this.getCityCoordinates(region, coords);
      const data = await this.callMcpTool('execute', {
        operation: 'consumer.search',
        arguments: {
          keyword: keyword.trim(),
          lat,
          lng,
          tab_id: 'movies',
        },
      });

      const results = data?.results || [];
      const movies: ProviderMovie[] = [];

      for (const item of results) {
        if (item.type === 'movie') {
          movies.push(this.mapDiscoveryItem(item));
        }
      }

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
        error: err.message || 'District live catalog search failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async searchCinemas(keyword: string, region?: string, coords?: GeoCoords): Promise<ProviderResult<ProviderCinema[]>> {
    try {
      const { lat, lng } = this.getCityCoordinates(region, coords);
      const data = await this.callMcpTool('execute', {
        operation: 'consumer.search',
        arguments: {
          keyword: keyword.trim(),
          lat,
          lng,
          tab_id: 'movies',
        },
      });

      const cinemas: ProviderCinema[] = (data?.results || [])
        .filter((item: any) => item.type === 'cinema')
        .map((c: any) => ({
          id: `district_cin_${c.id}`,
          platformCode: String(c.id),
          name: c.name,
          chain: c.name?.includes('PVR') ? 'PVR INOX' : c.name?.includes('INOX') ? 'PVR INOX' : c.name?.includes('Cinepolis') ? 'Cinepolis' : 'District',
          city: region || 'Local Cluster',
          locality: c.address || c.name?.split(',').slice(1).join(',').trim() || '',
          address: c.address,
          distanceKm: c.distance_km || 3.0,
          formats: ['IMAX Laser', 'Dolby Cinema', '2D 4K'] as MovieFormat[],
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
        error: err.message || 'District cinema search failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  private parseDurationMins(durationStr?: string): number | undefined {
    if (!durationStr) return undefined;
    const hrMatch = durationStr.match(/(\d+)\s*h/i);
    const minMatch = durationStr.match(/(\d+)\s*m/i);
    if (hrMatch || minMatch) {
      return (hrMatch ? parseInt(hrMatch[1], 10) * 60 : 0) + (minMatch ? parseInt(minMatch[1], 10) : 0);
    }
    const num = parseInt(durationStr, 10);
    return Number.isFinite(num) ? num : undefined;
  }

  private mapMovieStatus(status?: string): ProviderMovie['bookingStatus'] {
    const s = (status || '').toLowerCase();
    if (s.includes('pre_book') || s.includes('advance')) return 'PRE_BOOKING';
    if (s.includes('coming')) return 'COMING_SOON';
    if (s.includes('now_showing') || s.includes('open')) return 'BOOKING_OPEN';
    if (s.includes('sold_out')) return 'SOLD_OUT';
    return 'BOOKING_OPEN';
  }

  async getMovieDetails(movieId: string, coords?: GeoCoords): Promise<ProviderResult<ProviderMovie>> {
    const cleanId = movieId.replace(/^district_/, '');
    try {
      const { lat, lng } = this.getCityCoordinates(undefined, coords);
      const data = await this.callMcpTool('execute', {
        operation: 'consumer.movie_details',
        arguments: {
          movie_id: cleanId,
          lat,
          lng,
        },
      });

      if (!data || !data.id) {
        throw new Error('Movie details not found on District.');
      }

      const castList: string[] = Array.isArray(data.cast)
        ? data.cast.map((c: any) => (typeof c === 'string' ? c : c.name)).filter(Boolean)
        : [];
      const directorEntry = Array.isArray(data.cast)
        ? data.cast.find((c: any) => typeof c === 'object' && String(c.role || '').toLowerCase().includes('director'))
        : null;

      return {
        success: true,
        status: 'supported',
        data: {
          id: `district_${data.id}`,
          platformCode: String(data.id),
          title: (data.name || '').toUpperCase(),
          slug: (data.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
          posterUrl: data.image || data.poster || undefined,
          bannerUrl: data.banner || data.image || undefined,
          languages: Array.isArray(data.languages) && data.languages.length > 0 ? data.languages : ['Hindi'],
          formats: ['IMAX Laser', 'RealD 3D', '2D 4K'] as MovieFormat[],
          durationMins: this.parseDurationMins(data.duration),
          releaseDate: data.release_date || undefined,
          synopsis: data.synopsis || undefined,
          director: directorEntry?.name || data.director || undefined,
          cast: castList,
          bookingStatus: this.mapMovieStatus(data.status),
        },
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'District movie detail lookup failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getCinemas(
    region?: string,
    coords?: GeoCoords,
    options?: { broad?: boolean }
  ): Promise<ProviderResult<ProviderCinema[]>> {
    try {
      const center = this.getCityCoordinates(region, coords);
      const moviesRes = await this.getMovies(region, center);
      const allMovies = moviesRes.data || [];
      const cinemaMap = new Map<string, ProviderCinema>();

      const addMatrixCinemas = (cinemas: DistrictShowtimeMatrixCinema[]) => {
        for (const c of cinemas) {
          const key = c.platformCode;
          const sessionFormats = Array.from(
            new Set<MovieFormat>(c.sessions.map((s) => s.format))
          );
          const existing = cinemaMap.get(key);
          if (!existing) {
            cinemaMap.set(key, {
              id: c.cinemaId,
              platformCode: key,
              name: c.name,
              chain: c.name?.includes('PVR')
                ? 'PVR INOX'
                : c.name?.includes('INOX')
                ? 'PVR INOX'
                : c.name?.includes('Cinepolis') || c.name?.includes('Cinépolis')
                ? 'Cinepolis'
                : 'District',
              city: c.city || region || 'Local Cluster',
              locality: c.address || '',
              address: c.address,
              distanceKm: typeof c.distanceKm === 'number' ? c.distanceKm : 3.0,
              formats: sessionFormats.length > 0 ? sessionFormats : ['2D 4K'],
            });
          } else if (sessionFormats.length > 0) {
            existing.formats = Array.from(new Set([...existing.formats, ...sessionFormats]));
          }
        }
      };

      // Scan all live movies in parallel batches (no arbitrary movie count cap) so single-screen and local venues are included
      const batchSize = 6;
      for (let i = 0; i < allMovies.length; i += batchSize) {
        const chunk = allMovies.slice(i, i + batchSize);
        const results = await Promise.all(
          chunk.map((mov, idx) =>
            options?.broad && i === 0 && idx < 2
              ? this.getBroadMovieShowtimeMatrix(mov.platformCode, undefined, center, region)
              : this.getMovieShowtimeMatrix(mov.platformCode, undefined, center, region)
          )
        );
        for (const res of results) {
          if (res.success && res.data) {
            addMatrixCinemas(res.data.cinemas);
          }
        }
      }

      // Fallback search if discovery movies returned zero cinemas
      if (cinemaMap.size === 0) {
        const searchRes = await this.searchCinemas('PVR', region, center);
        for (const c of searchRes.data || []) {
          cinemaMap.set(c.platformCode, c);
        }
      }

      return {
        success: true,
        status: 'supported',
        data: Array.from(cinemaMap.values()),
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'Failed to retrieve District cinemas.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getCinemaDetails(cinemaId: string): Promise<ProviderResult<DistrictCinemaDetail>> {
    const cleanId = cinemaId.replace(/^district_cin_/, '');
    const cached = cinemaDetailCache.get(cleanId);
    if (cached) {
      return {
        success: true,
        status: 'supported',
        data: cached,
        timestamp: new Date().toISOString(),
      };
    }

    try {
      const data = await this.callMcpTool('execute', {
        operation: 'consumer.cinema_details',
        arguments: { cinema_id: cleanId },
      });

      const c = data?.cinema;
      if (!c) {
        throw new Error('Cinema details not returned by District MCP.');
      }

      const lat = typeof c.latitude === 'number' && Number.isFinite(c.latitude) ? c.latitude : undefined;
      const lng = typeof c.longitude === 'number' && Number.isFinite(c.longitude) ? c.longitude : undefined;

      const detail: DistrictCinemaDetail = {
        id: `district_cin_${c.id || cleanId}`,
        name: c.name || '',
        address: c.address || '',
        city: c.city || '',
        lat,
        lng,
        amenities: Array.isArray(c.amenities) ? c.amenities : [],
        image: c.image || undefined,
      };

      cinemaDetailCache.set(cleanId, detail);

      return {
        success: true,
        status: 'supported',
        data: detail,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'District cinema detail lookup failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  getMetroHubCoordinates(region?: string, center?: GeoCoords): GeoCoords[] {
    const base = this.getCityCoordinates(region, center);
    const r = (region || '').toLowerCase();
    const isDelhiNcr =
      r.includes('delhi') ||
      r.includes('ncr') ||
      r.includes('noida') ||
      r.includes('gurgaon') ||
      r.includes('gurugram') ||
      r.includes('faridabad') ||
      r.includes('ghaziabad') ||
      (base.lat >= 28.2 && base.lat <= 28.9 && base.lng >= 76.8 && base.lng <= 77.6);

    if (isDelhiNcr) {
      return [
        { lat: 28.6315, lng: 77.2167 }, // Central Delhi / Connaught Place
        { lat: 28.5245, lng: 77.2066 }, // South Delhi / Saket
        { lat: 28.4089, lng: 77.3178 }, // Faridabad
        { lat: 28.5355, lng: 77.3910 }, // Noida
        { lat: 28.4595, lng: 77.0266 }, // Gurgaon
        { lat: 28.7041, lng: 77.1025 }, // North-West Delhi / Rohini
        { lat: 28.6219, lng: 77.0878 }, // West Delhi / Janakpuri
        { lat: 28.6377, lng: 77.2950 }, // East Delhi / Preet Vihar
        { lat: 28.6415, lng: 77.3714 }, // Indirapuram / Ghaziabad
      ];
    }

    // Generic metro grid (~12 km cardinal spread around base center)
    return [
      base,
      { lat: base.lat + 0.11, lng: base.lng },
      { lat: base.lat - 0.11, lng: base.lng },
      { lat: base.lat, lng: base.lng + 0.11 },
      { lat: base.lat, lng: base.lng - 0.11 },
    ];
  }

  async getBroadMovieShowtimeMatrix(
    movieId: string,
    date?: string,
    coords?: GeoCoords,
    region?: string
  ): Promise<ProviderResult<DistrictShowtimeMatrixData>> {
    const hubs = this.getMetroHubCoordinates(region, coords);
    const results: ProviderResult<DistrictShowtimeMatrixData>[] = [];
    const hubBatchSize = 3;
    for (let i = 0; i < hubs.length; i += hubBatchSize) {
      const chunk = hubs.slice(i, i + hubBatchSize);
      const chunkRes = await Promise.all(
        chunk.map((hub) => this.getMovieShowtimeMatrix(movieId, date, hub, region))
      );
      results.push(...chunkRes);
      if (i + hubBatchSize < hubs.length) {
        await new Promise((r) => setTimeout(r, 150));
      }
    }

    const firstSuccess = results.find((r) => r.success && r.data);
    if (!firstSuccess || !firstSuccess.data) {
      return (
        results[0] || {
          success: false,
          status: 'error',
          error: 'Failed to retrieve metro showtime matrix from District MCP.',
          timestamp: new Date().toISOString(),
        }
      );
    }

    const mergedMap = new Map<string, DistrictShowtimeMatrixCinema>();
    for (const res of results) {
      if (!res.success || !res.data) continue;
      for (const cinema of res.data.cinemas) {
        const existing = mergedMap.get(cinema.cinemaId);
        if (!existing) {
          mergedMap.set(cinema.cinemaId, {
            ...cinema,
            sessions: [...cinema.sessions],
          });
        } else {
          const sessMap = new Map(existing.sessions.map((s) => [s.id, s]));
          for (const s of cinema.sessions) {
            if (!sessMap.has(s.id)) {
              sessMap.set(s.id, s);
            }
          }
          existing.sessions = Array.from(sessMap.values());
          if (
            typeof cinema.distanceKm === 'number' &&
            (existing.distanceKm === undefined || cinema.distanceKm < existing.distanceKm)
          ) {
            existing.distanceKm = cinema.distanceKm;
          }
        }
      }
    }

    return {
      success: true,
      status: 'supported',
      data: {
        date: firstSuccess.data.date,
        availableDates: firstSuccess.data.availableDates,
        movieName: firstSuccess.data.movieName,
        cinemas: Array.from(mergedMap.values()),
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getMovieShowtimeMatrix(
    movieId: string,
    date?: string,
    coords?: GeoCoords,
    region?: string
  ): Promise<ProviderResult<DistrictShowtimeMatrixData>> {
    const cleanMovieId = movieId.replace(/^district_/, '');
    const { lat, lng } = this.getCityCoordinates(region, coords);
    const cacheKey = `${cleanMovieId}:${date || 'default'}:${lat.toFixed(2)},${lng.toFixed(2)}`;

    const cached = showtimeMatrixCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        success: true,
        status: 'supported',
        data: cached.data,
        timestamp: new Date().toISOString(),
      };
    }

    const pending = inFlightMatrix.get(cacheKey);
    if (pending) {
      return pending;
    }

    const fetchPromise = (async (): Promise<ProviderResult<DistrictShowtimeMatrixData>> => {
      try {
        const args: Record<string, any> = {
          movie_id: cleanMovieId,
          lat,
          lng,
        };
        if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
          args.date = date;
        }

        const data = await this.callMcpTool('execute', {
          operation: 'consumer.movie_showtimes',
          arguments: args,
        });

        const movieName = data?.movie?.name || 'Movie';
        const movieSlug = movieName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        const deepLinkUrl = `https://www.district.in/movies/${movieSlug}-movie-tickets-MV${cleanMovieId}`;

        const servedDate = data?.date || date || new Date().toISOString().split('T')[0];
        const availableDates: string[] = Array.isArray(data?.available_dates) && data.available_dates.length > 0
          ? data.available_dates
          : [servedDate];

        const cinemas: DistrictShowtimeMatrixCinema[] = (data?.cinemas || []).map((c: any) => ({
          cinemaId: `district_cin_${c.id}`,
          platformCode: String(c.id),
          name: c.name || 'Cinema',
          address: c.address || '',
          city: c.city || region || '',
          distanceKm: typeof c.distance_km === 'number' ? c.distance_km : undefined,
          sessions: (c.sessions || []).map((s: any) => {
            const parts = (s.start_time || '').split('T');
            const sDate = parts[0] || servedDate;
            const sTime = parts[1] ? parts[1].slice(0, 5) : s.start_time || '';
            return {
              id: `district_shw_${s.id}`,
              startTime: s.start_time || '',
              date: sDate,
              time: sTime,
              language: s.language || 'Hindi',
              rawFormat: s.format || '2D',
              format: normalizeMovieFormat(s.format),
              screen: s.screen || 'Audi 1',
              premiumLabel: s.premium_label || undefined,
              minPrice: typeof s.min_price === 'number' ? s.min_price : undefined,
              maxPrice: typeof s.max_price === 'number' ? s.max_price : undefined,
              availableSeats: typeof s.available_seats === 'number' ? s.available_seats : undefined,
              deepLinkUrl,
            };
          }),
        }));

        const matrixData: DistrictShowtimeMatrixData = {
          date: servedDate,
          availableDates,
          movieName,
          cinemas,
        };

        showtimeMatrixCache.set(cacheKey, {
          expiresAt: Date.now() + MATRIX_CACHE_TTL_MS,
          data: matrixData,
        });

        return {
          success: true,
          status: 'supported',
          data: matrixData,
          timestamp: new Date().toISOString(),
        };
      } catch (err: any) {
        return {
          success: false,
          status: 'error',
          error: err.message || 'District showtime matrix query failed.',
          timestamp: new Date().toISOString(),
        };
      } finally {
        inFlightMatrix.delete(cacheKey);
      }
    })();

    inFlightMatrix.set(cacheKey, fetchPromise);
    return fetchPromise;
  }

  async getShowtimes(
    movieId: string,
    cinemaId?: string,
    date?: string,
    coords?: GeoCoords,
    region?: string
  ): Promise<ProviderResult<ProviderShowtime[]>> {
    const cleanMovieId = movieId.replace(/^district_/, '');
    const cleanCinemaId = cinemaId ? cinemaId.replace(/^district_cin_/, '') : undefined;

    try {
      const { lat, lng } = this.getCityCoordinates(region, coords);
      const args: Record<string, any> = {
        movie_id: cleanMovieId,
        lat,
        lng,
      };
      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        args.date = date;
      }

      const data = await this.callMcpTool('execute', {
        operation: 'consumer.movie_showtimes',
        arguments: args,
      });

      const showtimes: ProviderShowtime[] = [];
      const movieSlug = (data?.movie?.name || 'movie')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      for (const cinema of data?.cinemas || []) {
        if (cleanCinemaId && String(cinema.id) !== cleanCinemaId) continue;

        for (const session of cinema.sessions || []) {
          const startTimeParts = (session.start_time || '').split('T');
          const time = startTimeParts[1] ? startTimeParts[1].slice(0, 5) : session.start_time;
          const showDate = startTimeParts[0] || data?.date || 'Today';

          const availSeats = typeof session.available_seats === 'number' ? session.available_seats : undefined;
          const availPct = availSeats !== undefined ? Math.min(100, Math.max(1, Math.round((availSeats / 220) * 100))) : 50;

          showtimes.push({
            id: `district_shw_${session.id}`,
            platformCode: String(session.id),
            movieId: `district_${cleanMovieId}`,
            cinemaId: `district_cin_${cinema.id}`,
            cinemaName: cinema.name,
            hallName: session.screen || 'Audi 1',
            date: showDate,
            time,
            format: normalizeMovieFormat(session.format),
            language: session.language || 'Hindi',
            minPrice: session.min_price || 180,
            maxPrice: session.max_price || session.min_price || 450,
            availablePercentage: availPct,
            bookingStatus: availSeats === 0 ? 'SOLD_OUT' : availSeats !== undefined && availSeats < 25 ? 'FEW_SEATS' : 'BOOKING_OPEN',
            deepLinkUrl: `https://www.district.in/movies/${movieSlug}-movie-tickets-MV${cleanMovieId}`,
          });
        }
      }

      return {
        success: true,
        status: 'supported',
        data: showtimes,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'error',
        error: err.message || 'District showtimes query failed.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  private mapAreaTier(
    areaName?: string,
    sortedRank = 1,
    totalTiers = 3
  ): SeatTier {
    const n = (areaName || '').toUpperCase();
    if (
      n.includes('RECLINER') ||
      n.includes('LUX') ||
      n.includes('GOLD') ||
      n.includes('INSIGNIA') ||
      n.includes('LOUNGER') ||
      n.includes('SOFA')
    ) {
      return 'RECLINER';
    }
    if (
      n.includes('CLASSIC') ||
      n.includes('CLUB') ||
      n.includes('SILVER') ||
      n.includes('NORMAL') ||
      n.includes('ECONOMY')
    ) {
      return 'CLASSIC';
    }
    if (totalTiers >= 2 && sortedRank === 0) {
      return 'CLASSIC';
    }
    if (totalTiers >= 3 && sortedRank === totalTiers - 1) {
      return 'RECLINER';
    }
    return 'PRIME';
  }

  async getSeatAvailability(
    showtimeId: string,
    cinemaId?: string
  ): Promise<ProviderResult<ProviderSeatAvailability>> {
    const cleanSessionId = showtimeId.replace(/^district_shw_/, '');
    const cleanCinemaId = cinemaId ? cinemaId.replace(/^district_cin_/, '') : undefined;

    if (!cleanCinemaId) {
      return {
        success: false,
        status: 'error',
        error: 'cinemaId is required to fetch real-time District seat layout.',
        timestamp: new Date().toISOString(),
      };
    }

    const cacheKey = `${cleanCinemaId}:${cleanSessionId}`;
    const cached = seatAvailabilityCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        success: true,
        status: 'supported',
        data: cached.data,
        timestamp: new Date().toISOString(),
      };
    }

    const pending = inFlightSeatAvailability.get(cacheKey);
    if (pending) {
      return pending;
    }

    const promise = (async (): Promise<ProviderResult<ProviderSeatAvailability>> => {
      try {
        const data = await this.callMcpTool('execute', {
          operation: 'consumer.movie_select_seat',
          arguments: {
            cinema_id: cleanCinemaId,
            session_id: cleanSessionId,
          },
        });

        const rawAreas = Array.isArray(data?.areas) ? data.areas : [];
        const sortedUniquePrices = Array.from(
          new Set<number>(
            rawAreas
              .map((a: any) => Number(a.price ?? 0))
              .filter((p: number) => p > 0)
          )
        ).sort((a, b) => a - b);

        const areaLookup = new Map<string, { price: number; tier: SeatTier; name: string }>();

        const categories: ProviderSeatCategory[] = rawAreas.map((area: any) => {
          const availCount = Number(area.available_count ?? area.available_seats ?? 0);
          const totalCount = Number(area.total_count ?? availCount);
          const price = Number(area.price ?? 0);
          const rankIdx = Math.max(0, sortedUniquePrices.indexOf(price));
          const tier = this.mapAreaTier(
            area.name,
            rankIdx,
            Math.max(1, sortedUniquePrices.length)
          );
          areaLookup.set(String(area.area_code || area.name), {
            price,
            tier,
            name: area.name || tier,
          });

          return {
            tier,
            categoryName: area.name || tier,
            price,
            availableSeats: availCount,
            totalSeats: totalCount,
            status: availCount === 0 ? 'SOLD_OUT' : availCount <= 10 ? 'FEW_LEFT' : 'AVAILABLE',
          };
        });

        const rawSeats = Array.isArray(data?.seats) ? data.seats : [];
        const seatMap: ProviderSeatCoordinate[] = rawSeats
          .filter((s: any) => s.row && (s.number || s.grid_seat_number))
          .map((s: any) => {
            const areaInfo = areaLookup.get(String(s.area_code)) || { price: categories[0]?.price || 250, tier: 'PRIME' as SeatTier };
            const colNum = parseInt(String(s.number || s.grid_seat_number), 10) || 1;
            const statusStr = String(s.status || '').toLowerCase();
            return {
              id: s.label || `${s.row}-${colNum}`,
              row: String(s.row),
              col: colNum,
              tier: areaInfo.tier,
              price: areaInfo.price,
              status: statusStr === 'available' ? 'available' : statusStr === 'blocked' ? 'held' : 'booked',
            };
          });

        const resultData: ProviderSeatAvailability = {
          showtimeId,
          isSeatMapSupported: seatMap.length > 0,
          categories,
          seatMap: seatMap.length > 0 ? seatMap : undefined,
          verifiedAt: new Date().toISOString(),
        };

        seatAvailabilityCache.set(cacheKey, {
          expiresAt: Date.now() + SEAT_CACHE_TTL_MS,
          data: resultData,
        });

        return {
          success: true,
          status: 'supported',
          data: resultData,
          timestamp: new Date().toISOString(),
        };
      } catch (err: any) {
        return {
          success: false,
          status: 'error',
          error: err.message || 'Failed to fetch live seat map from District MCP.',
          timestamp: new Date().toISOString(),
        };
      } finally {
        inFlightSeatAvailability.delete(cacheKey);
      }
    })();

    inFlightSeatAvailability.set(cacheKey, promise);
    return promise;
  }

  getBookingUrl(params: BookingUrlParams): string {
    const slug = params.movieTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const cleanId = params.movieId.replace(/^district_/, '');
    return `https://www.district.in/movies/${slug}-movie-tickets-MV${cleanId}`;
  }
}
