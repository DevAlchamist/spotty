import { MovieFormat, SupportedPlatform, SeatTier } from '@/types';

export type ProviderOperationStatus =
  | 'supported'
  | 'unsupported'
  | 'rate_limited'
  | 'blocked_waf'
  | 'auth_required'
  | 'error';

export interface ProviderResult<T> {
  success: boolean;
  status: ProviderOperationStatus;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface ProviderMovie {
  id: string; // e.g. bms_ET00439706
  platformCode: string; // e.g. ET00439706
  title: string;
  slug: string;
  posterUrl?: string;
  bannerUrl?: string;
  languages: string[];
  formats: MovieFormat[];
  releaseDate?: string;
  durationMins?: number;
  synopsis?: string;
  director?: string;
  cast?: string[];
  bookingStatus: 'BOOKING_OPEN' | 'PRE_BOOKING' | 'COMING_SOON' | 'SOLD_OUT' | 'UNKNOWN';
}

export interface ProviderCinema {
  id: string;
  platformCode: string;
  name: string;
  chain: string;
  city: string;
  locality: string;
  address?: string;
  formats: MovieFormat[];
  distanceKm?: number;
}

export interface ProviderShowtime {
  id: string;
  platformCode: string;
  movieId: string;
  cinemaId: string;
  cinemaName: string;
  hallName: string;
  date: string;
  time: string;
  format: MovieFormat;
  language: string;
  minPrice: number;
  maxPrice: number;
  availablePercentage?: number;
  bookingStatus: 'BOOKING_OPEN' | 'PRE_BOOKING' | 'FEW_SEATS' | 'SOLD_OUT';
  deepLinkUrl: string;
}

export interface ProviderSeatCategory {
  tier: SeatTier;
  categoryName: string; // original provider category e.g. "Recliner Gold", "Prime", "Classic"
  price: number;
  availableSeats: number;
  totalSeats?: number;
  status: 'AVAILABLE' | 'FEW_LEFT' | 'SOLD_OUT';
}

export interface ProviderSeatCoordinate {
  id: string; // e.g. "G-14"
  row: string;
  col: number;
  tier: SeatTier;
  price: number;
  status: 'available' | 'booked' | 'held';
}

export interface ProviderSeatAvailability {
  showtimeId: string;
  isSeatMapSupported: boolean;
  categories: ProviderSeatCategory[];
  seatMap?: ProviderSeatCoordinate[]; // Available ONLY if provider supports seat-level inventory
  verifiedAt: string;
}

export interface BookingUrlParams {
  movieId: string;
  movieTitle: string;
  cinemaId: string;
  cinemaName: string;
  showtimeId: string;
  date: string;
  format?: MovieFormat;
}

export function normalizeMovieFormat(formatStr?: string): MovieFormat {
  const f = (formatStr || '').toUpperCase();
  if (f.includes('70MM')) return 'IMAX 70mm';
  if (f.includes('LASER')) return 'IMAX Laser';
  if (f.includes('IMAX')) return 'IMAX Laser';
  if (f.includes('DOLBY')) return 'Dolby Cinema';
  if (f.includes('4DX')) return '4DX';
  if (f.includes('3D')) return 'RealD 3D';
  if (f.includes('SCREENX')) return 'ScreenX';
  return '2D 4K';
}

export interface ITicketProvider {
  platform: SupportedPlatform;
  displayName: string;
  requiresAuth: boolean;
  supportsLiveSeatMaps: boolean;

  healthCheck(): Promise<ProviderResult<{ pingMs: number; status: string }>>;
  getMovies(region?: string): Promise<ProviderResult<ProviderMovie[]>>;
  getMovieDetails(movieId: string): Promise<ProviderResult<ProviderMovie>>;
  getCinemas(region?: string): Promise<ProviderResult<ProviderCinema[]>>;
  getShowtimes(movieId: string, cinemaId?: string, date?: string): Promise<ProviderResult<ProviderShowtime[]>>;
  getSeatAvailability(showtimeId: string, cinemaId?: string): Promise<ProviderResult<ProviderSeatAvailability>>;
  getBookingUrl(params: BookingUrlParams): string;
}
