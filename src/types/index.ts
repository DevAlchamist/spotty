export type BookingStatus =
  | 'UPCOMING'
  | 'LISTED'
  | 'PRE_BOOKING'
  | 'BOOKING_OPEN'
  | 'FEW_SEATS'
  | 'SOLD_OUT'
  | 'MONITORING'
  | 'COMING_SOON'
  | 'UNKNOWN';

export type CinemaChain = 'PVR INOX' | 'Cinepolis' | 'District' | 'BookMyShow' | 'Independent';

export type SupportedPlatform = 'BookMyShow' | 'District' | 'PVR INOX' | 'Cinepolis';

export type MovieFormat =
  | 'IMAX 70mm'
  | 'IMAX Laser'
  | 'Dolby Cinema'
  | '4DX'
  | 'RealD 3D'
  | '2D 4K'
  | 'ScreenX';

export interface Movie {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  synopsis: string;
  director: string;
  cast: string[];
  posterUrl: string;
  backdropUrl: string;
  releaseDate: string; // ISO
  durationMins: number;
  rating: string; // e.g. "PG-13", "R", "UA 16+"
  criticScore: number;
  audienceScore: number;
  languages: string[];
  formats: MovieFormat[];
  bookingStatus: BookingStatus;
  demandScore: number; // 0 - 100
  totalWatchers: number;
  supportedPlatforms: SupportedPlatform[];
  trendingRank?: number;
  isFeaturedHero?: boolean;
  isWatchlisted?: boolean;
  lastChecked: string;
  nextCheckTime?: string;
  cinemasCountMonitored?: number;
  monitoringHealth?: 'ACTIVE' | 'PARTIALLY_ACTIVE' | 'PAUSED' | 'ERROR';
}

export interface Cinema {
  id: string;
  cinemaId?: string;
  name: string;
  chain: CinemaChain;
  city: string;
  locality: string;
  distanceKm: number;
  formatsSupported: MovieFormat[];
  bookingPlatform: SupportedPlatform;
  isFavorite: boolean;
  priorityRank: number; // 1 (Highest) to 5
  status: 'active_monitoring' | 'idle' | 'sync_warning';
  lastPingMs: number;
}

export type RowZone = 'back' | 'middle-back' | 'middle' | 'front';
export type SeatZone = 'center' | 'center-aisle' | 'aisle' | 'wings';
export type SeatCategory = 'REGULAR' | 'PREMIUM' | 'RECLINER' | 'PRIME' | 'CLASSIC' | 'ANY';

export interface UserSeatPreferences {
  preferredRows: RowZone[];
  preferredSeatPositions: SeatZone[];
  seatCategory: SeatCategory;
  pricePreference: 'cheapest' | 'best_value' | 'best_seats';
  maxTicketPrice: number;
  preferredFormats: MovieFormat[];
  seatCount: number;
  mandatoryAdjacent: boolean;
  preferredCinemaIds: string[];
  priorityMode: 'position_first' | 'price_first' | 'balanced';
}

export type SeatTier = 'RECLINER' | 'PRIME' | 'CLASSIC';
export type SeatStatus = 'available' | 'booked' | 'held' | 'selected' | 'recommended';

export interface Seat {
  id: string; // e.g. "G-14"
  row: string; // "G"
  col: number; // 14
  tier: SeatTier;
  price: number;
  status: SeatStatus;
  score?: number; // 0-100 calculated by algorithm
  matchReasons?: string[];
  isAlternative?: boolean;
}

export interface CheckHistoryItem {
  timestamp: string;
  note: string;
  status: 'ok' | 'change' | 'warning' | 'alert';
}

export interface MovieTrackingConfig {
  movieId: string;
  isCustomized: boolean; // false = uses global preferences
  preferredCinemaIds: string[];
  preferredPlatforms: SupportedPlatform[];
  preferredFormats: MovieFormat[];
  seatCategory: SeatCategory;
  maxBudget: number;
  ticketCount: number;
  mandatoryAdjacent: boolean;
  preferredRows: RowZone[];
  preferredPositions: SeatZone[];
  isPaused: boolean;
  monitoringHealth: 'ACTIVE' | 'PARTIALLY_ACTIVE' | 'PAUSED' | 'ERROR';
  lastChecked: string;
  nextScheduledCheck: string;
  checkHistory: CheckHistoryItem[];
}

export interface Showtime {
  id: string;
  movieId: string;
  cinemaId: string;
  cinemaName: string;
  hallName: string;
  date: string; // "2026-12-05"
  time: string; // "19:45"
  format: MovieFormat;
  language: string;
  platform: SupportedPlatform;
  deepLinkUrl: string;
  availablePercentage: number;
  minPrice: number;
  maxPrice: number;
  seatsTotal: number;
  seatsAvailable: number;
  bookingStatus: BookingStatus;
  bestSeatMatch?: {
    seatIds: string[];
    score: number;
    tier: SeatTier;
    pricePerSeat: number;
    explanation: string;
  };
}

export type AlertType =
  | 'ADVANCE_BOOKING_OPEN'
  | 'ADVANCE_BOOKING_OPENED'
  | 'PREFERRED_CINEMA_OPENED'
  | 'PREFERRED_CINEMA_SHOW_ADDED'
  | 'PREFERRED_SEATS_AVAILABLE'
  | 'PREFERRED_SEATS_FOUND'
  | 'SOLD_OUT_SEATS_RELEASED'
  | 'NEW_SHOWTIME_ADDED'
  | 'PRICE_THRESHOLD_MET'
  | 'OPPORTUNITY_EXPIRING'
  | 'MONITORING_DEGRADED';

export interface BookingAlert {
  id: string;
  type: AlertType;
  title: string;
  description: string;
  movieId: string;
  movieTitle: string;
  moviePoster: string;
  cinemaId: string;
  cinemaName: string;
  showtime: string;
  format: MovieFormat;
  platform: SupportedPlatform;
  deepLinkUrl: string;
  matchedSeats: string[];
  seatTier: SeatTier;
  ticketPrice: number;
  timestamp: string;
  isRead: boolean;
  priority: 'CRITICAL' | 'HIGH' | 'INFO';
}

export interface PlatformConnection {
  platform: SupportedPlatform;
  displayName: string;
  status: 'connected' | 'demo_simulation' | 'standby' | 'restricted';
  capabilities: {
    movieListings: boolean;
    showtimes: boolean;
    liveSeatMap: boolean;
    pricing: boolean;
  };
  pingMs: number;
  lastSyncTime: string;
  scoutFrequency: string;
  coverageStatus: string;
  disclaimer: string;
}

export interface UserLocationPreference {
  city: string;
  state: string;
  preferredAreas: string[];
  isAutoDetected: boolean;
  lat?: number;
  lng?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  isSignedIn: boolean;
  hasCompletedOnboarding: boolean;
  location: UserLocationPreference;
  notificationSettings: {
    browserPush: boolean;
    telegramWebhook?: boolean;
    advanceBookingOpened: boolean;
    preferredCinemaAddedShow: boolean;
    preferredSeatsAvailable: boolean;
    soldOutSeatsReleased: boolean;
    lowerPriceOptionAppeared: boolean;
    opportunityExpiringSoon: boolean;
    soundChime: boolean;
    frequency: 'realtime' | 'batched_5m' | 'hourly';
  };
}

export interface BookingSuggestionOpportunity {
  id: string;
  movieTitle: string;
  moviePoster: string;
  format: string;
  matchScore: number; // e.g. 94/100
  cinemaName: string;
  locality: string;
  date: string;
  showtime: string;
  seatSummary: string; // e.g. "Centre · Middle row"
  seatIds: string[];
  ticketQuantity: number;
  mandatoryAdjacent: boolean;
  pricePerTicket: number;
  estimatedTotal: number;
  platform: SupportedPlatform;
  deepLinkUrl: string;
  officialWebUrl: string;
  verifiedAt: string;
  reasoning: string;
  alternatives: {
    id: string;
    cinemaName: string;
    showtime: string;
    format: string;
    seatSummary: string;
    pricePerTicket: number;
    matchScore: number;
    platform: SupportedPlatform;
  }[];
}

export type AppViewMode = 'landing' | 'auth' | 'onboarding' | 'dashboard';

export type CinemaAvailabilityLevel = 'GREEN' | 'YELLOW' | 'RED' | 'GREY';

export type TheaterFitTier = 'PERFECT_FIT' | 'MODERATE_FIT' | 'POOR_FIT';

export interface MovieCinemaMapSession {
  id: string;
  cinemaId: string;
  cinemaName: string;
  hallName: string;
  date: string;
  time: string;
  rawFormat: string;
  format: MovieFormat;
  language: string;
  minPrice?: number;
  maxPrice?: number;
  availableSeats?: number;
  deepLinkUrl: string;
  bookingStatus: BookingStatus;
}

export interface MovieCinemaPriceCategory {
  label: string;
  tierRole?: SeatTier;
  isCenterCategory?: boolean;
  price: number;
  availableSeats?: number;
  totalSeats?: number;
  availabilityPercent: number;
  source: 'seat_map' | 'session_estimate';
}

export interface MovieCinemaCenterSeatInfo {
  price: number;
  tier: SeatTier;
  tierLabel: string;
  availableSeats: number;
  totalSeats: number;
  availabilityPercent: number;
  bestSeats: string[];
}

export interface MovieCinemaMapNode {
  cinemaId: string;
  platformCode: string;
  name: string;
  address: string;
  city: string;
  distanceKm?: number;
  lat?: number;
  lng?: number;
  isFavorite: boolean;
  availabilityLevel: CinemaAvailabilityLevel;
  availabilityLabel: string;
  totalAvailableSeats?: number;
  overallAvailabilityPercent: number;
  overallOccupancyPercent: number;
  isTooFull: boolean;
  fitTier: TheaterFitTier;
  fitScore: number;
  isNearUser: boolean;
  fitReasons: string[];
  startingPrice?: number;
  classicPrice?: number;
  reclinerPrice?: number;
  centerSeatInfo?: MovieCinemaCenterSeatInfo;
  priceCategories: MovieCinemaPriceCategory[];
  screenFormats: string[];
  audioFormats: string[];
  sessions: MovieCinemaMapSession[];
}
