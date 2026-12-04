'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Movie,
  Cinema,
  UserSeatPreferences,
  Showtime,
  BookingAlert,
  PlatformConnection,
  UserProfile,
  SupportedPlatform,
  AppViewMode,
  MovieTrackingConfig,
  BookingSuggestionOpportunity,
} from '@/types';
import {
  DEFAULT_USER_PREFERENCES,
  INITIAL_PLATFORM_CONNECTIONS,
} from '@/lib/mockData';
import {
  initMobileBridge,
  syncPushTokenWithServer,
  dispatchNativeLocalNotification,
  triggerNativeHaptic,
} from '@/lib/mobileBridge';

const EMPTY_GUEST_PROFILE: UserProfile = {
  id: '',
  name: 'Guest',
  email: '',
  avatarUrl: '',
  isSignedIn: false,
  hasCompletedOnboarding: false,
  location: {
    city: 'Delhi NCR',
    state: 'Delhi',
    preferredAreas: [],
    isAutoDetected: false,
  },
  notificationSettings: {
    browserPush: true,
    telegramWebhook: false,
    advanceBookingOpened: true,
    preferredCinemaAddedShow: true,
    preferredSeatsAvailable: true,
    soldOutSeatsReleased: true,
    lowerPriceOptionAppeared: true,
    opportunityExpiringSoon: true,
    soundChime: true,
    frequency: 'realtime',
  },
};

interface CinemaContextType {
  // Application View Mode (Landing -> Auth -> Onboarding -> Dashboard)
  appViewMode: AppViewMode;
  setAppViewMode: (mode: AppViewMode) => void;
  isAuthChecking: boolean;
  resetToFirstTimeVisit: () => Promise<void>;

  // Auth
  signInWithCredentials: (params: {
    name?: string;
    email: string;
    provider: 'google' | 'email';
  }) => Promise<{ success: boolean; error?: string; user?: UserProfile }>;

  // Onboarding Wizard State
  onboardingStep: number;
  setOnboardingStep: (step: number) => void;
  completeOnboarding: () => Promise<void>;

  // Dashboard navigation & tabs
  activeTab: 'discover' | 'watchlist' | 'cinemas' | 'preferences' | 'alerts' | 'account';
  setActiveTab: (tab: 'discover' | 'watchlist' | 'cinemas' | 'preferences' | 'alerts' | 'account') => void;

  // Search & Global filters
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  isSearchingLive: boolean;
  searchLiveMovies: (query: string) => Promise<void>;

  // Movies & Watchlist
  movies: Movie[];
  watchlistMovies: Movie[];
  toggleWatchlist: (movieId: string) => void;
  quickTrackMovie: (movieId: string) => Promise<void>;
  getMovieById: (movieId: string) => Movie | undefined;

  // Per-Movie Tracking Configurations
  trackingConfigs: Record<string, MovieTrackingConfig>;
  getTrackingConfig: (movieId: string) => MovieTrackingConfig | undefined;
  saveTrackingConfig: (movieId: string, config: Partial<MovieTrackingConfig>) => Promise<void>;
  togglePauseTracking: (movieId: string) => void;
  removeTrackedMovie: (movieId: string) => void;

  // Cinemas
  cinemas: Cinema[];
  toggleFavoriteCinema: (cinemaId: string) => void;
  updateCinemaPriority: (cinemaId: string, newPriority: number) => void;
  addCinema: (cinema: Omit<Cinema, 'id' | 'lastPingMs' | 'status'>) => void;
  removeCinema: (cinemaId: string) => void;

  // Preferences
  userPreferences: UserSeatPreferences;
  updatePreferences: (newPrefs: Partial<UserSeatPreferences>) => void;
  resetPreferences: () => void;

  // Showtimes
  showtimes: Showtime[];
  getShowtimesForMovie: (movieId: string) => Showtime[];

  // Alerts & Cross-Platform Notification Bar
  alerts: BookingAlert[];
  unreadAlertCount: number;
  markAlertAsRead: (alertId: string) => void;
  markAllAlertsAsRead: () => void;
  clearAllAlerts: () => void;
  activeNotifications: BookingAlert[];
  dismissNotification: (alertId: string) => void;
  clearActiveNotifications: () => void;
  notificationSoundEnabled: boolean;
  setNotificationSoundEnabled: (enabled: boolean) => void;
  osNotificationPermission: 'default' | 'granted' | 'denied' | 'unsupported';
  requestOsNotificationPermission: () => Promise<void>;

  // Platforms
  platforms: PlatformConnection[];
  refreshPlatformPing: (platform: SupportedPlatform) => void;
  togglePlatformConnection: (platform: SupportedPlatform) => void;

  // User Profile & Location
  userProfile: UserProfile;
  toggleSignIn: () => void;
  signInWithGoogleSuccess: () => void;
  updateLocation: (loc: Partial<UserProfile['location']>) => Promise<{ cinemasCount?: number; moviesCount?: number }>;
  updateNotificationSettings: (settings: Partial<UserProfile['notificationSettings']>) => void;

  // Interactive Modals & Experiences
  inspectedMovie: Movie | null;
  setInspectedMovie: (m: Movie | null) => void;
  inspectedBookingOpportunity: Showtime | null;
  setInspectedBookingOpportunity: (s: Showtime | null) => void;

  // Dynamic Golden Booking Suggestion computed from tracked watchlist + live District showtimes
  goldenSuggestion: BookingSuggestionOpportunity | null;
  isSuggestionModalOpen: boolean;
  setIsSuggestionModalOpen: (open: boolean) => void;
  openBookingSuggestion: () => void;

  // Per-Movie Tracking Configuration Modal
  trackingTargetMovie: Movie | null;
  setTrackingTargetMovie: (m: Movie | null) => void;

  // Booking Handoff Modal
  isHandoffModalOpen: boolean;
  setIsHandoffModalOpen: (open: boolean) => void;
  selectedHandoffOpportunity: Showtime | BookingSuggestionOpportunity | null;
  setSelectedHandoffOpportunity: (op: Showtime | BookingSuggestionOpportunity | null) => void;
  markOpportunityAsBooked: (id: string) => void;

  // Background Scouting Status
  isQuickScoutRunning: boolean;
  runQuickScout: () => Promise<void>;
  lastScoutTime: string;

  // Live Provider Sync Status
  isSyncingLive: boolean;
  syncFromLiveProviders: (overrideCity?: string, lat?: number, lng?: number) => Promise<void>;
}

const CinemaContext = createContext<CinemaContextType | undefined>(undefined);

export function CinemaProvider({ children }: { children: React.ReactNode }) {
  const [appViewMode, setAppViewMode] = useState<AppViewMode>('landing');
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [activeTab, setActiveTab] = useState<'discover' | 'watchlist' | 'cinemas' | 'preferences' | 'alerts' | 'account'>('discover');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('Delhi NCR');

  const [movies, setMovies] = useState<Movie[]>([]);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [userPreferences, setUserPreferences] = useState<UserSeatPreferences>(DEFAULT_USER_PREFERENCES);
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [alerts, setAlerts] = useState<BookingAlert[]>([]);
  const [platforms, setPlatforms] = useState<PlatformConnection[]>(INITIAL_PLATFORM_CONNECTIONS);
  const [userProfile, setUserProfile] = useState<UserProfile>(EMPTY_GUEST_PROFILE);
  const [trackingConfigs, setTrackingConfigs] = useState<Record<string, MovieTrackingConfig>>({});

  // Modals & Panels
  const [inspectedMovie, setInspectedMovie] = useState<Movie | null>(null);
  const [inspectedBookingOpportunity, setInspectedBookingOpportunity] = useState<Showtime | null>(null);
  const [isSuggestionModalOpen, setIsSuggestionModalOpen] = useState(false);
  const [trackingTargetMovie, setTrackingTargetMovie] = useState<Movie | null>(null);
  const [isHandoffModalOpen, setIsHandoffModalOpen] = useState(false);
  const [selectedHandoffOpportunity, setSelectedHandoffOpportunity] = useState<Showtime | BookingSuggestionOpportunity | null>(null);

  const [isQuickScoutRunning, setIsQuickScoutRunning] = useState(false);
  const [lastScoutTime, setLastScoutTime] = useState('Live Sync Ready');
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  // Live Cross-Platform Notification Bar State
  const [activeNotifications, setActiveNotifications] = useState<BookingAlert[]>([]);
  const [notificationSoundEnabled, setNotificationSoundEnabled] = useState(true);
  const [osNotificationPermission, setOsNotificationPermission] = useState<
    'default' | 'granted' | 'denied' | 'unsupported'
  >('unsupported');

  const knownAlertIdsRef = useRef<Set<string>>(new Set());
  const alertsHydratedRef = useRef(false);
  const soundEnabledRef = useRef(notificationSoundEnabled);
  soundEnabledRef.current = notificationSoundEnabled;

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setOsNotificationPermission(Notification.permission);
    } else {
      setOsNotificationPermission('unsupported');
    }
  }, []);

  const requestOsNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setOsNotificationPermission('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setOsNotificationPermission(result);
    } catch {
      // Ignore permission prompt failures on restricted mobile webviews
    }
  }, []);

  const playNotificationChime = useCallback(() => {
    if (!soundEnabledRef.current || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [659.25, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        gain.gain.setValueAtTime(0.001, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.36);
      });
    } catch {}
  }, []);

  const dispatchClientNotification = useCallback(
    (incomingAlerts: BookingAlert[]) => {
      if (incomingAlerts.length === 0) return;

      setActiveNotifications((prev) => {
        const existing = new Set(prev.map((a) => a.id));
        const uniqueNew = incomingAlerts.filter((a) => !existing.has(a.id));
        return [...uniqueNew, ...prev].slice(0, 8);
      });

      playNotificationChime();
      triggerNativeHaptic();
      dispatchNativeLocalNotification(incomingAlerts);

      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate([110, 50, 140]);
        } catch {}
      }

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        incomingAlerts.slice(0, 2).forEach((alert) => {
          try {
            new Notification(alert.title, {
              body: alert.description,
              tag: `spotty-${alert.id}`,
            });
          } catch {}
        });
      }
    },
    [playNotificationChime]
  );

  const syncBackendData = useCallback(async () => {
    try {
      // 1. Fetch watchlist first so we know exact tracked IDs
      const activeIds = new Set<string>();
      const wlMap: Record<string, MovieTrackingConfig> = {};
      const watchlistMoviesList: Movie[] = [];
      const collectedShowtimes = new Map<string, Showtime>();

      const wlRes = await fetch('/api/watchlist');
      if (wlRes.ok) {
        const wlData = await wlRes.json();
        if (wlData.success && Array.isArray(wlData.data)) {
          wlData.data.forEach((item: any) => {
            activeIds.add(item.movieId);
            wlMap[item.movieId] = {
              movieId: item.movieId,
              isCustomized: item.isCustomized,
              preferredCinemaIds: item.preferredCinemaIds || [],
              preferredPlatforms: item.preferredPlatforms || ['District'],
              preferredFormats: item.preferredFormats || [],
              seatCategory: item.seatCategory,
              maxBudget: item.maxBudget,
              ticketCount: item.ticketCount,
              mandatoryAdjacent: item.mandatoryAdjacent,
              preferredRows: item.preferredRows || [],
              preferredPositions: item.preferredPositions || [],
              isPaused: item.isPaused,
              monitoringHealth: item.monitoringHealth,
              lastChecked: 'Just now',
              nextScheduledCheck: 'In 30 mins',
              checkHistory: item.checkHistory || [],
            };

            if (item.movie) {
              watchlistMoviesList.push({ ...item.movie, isWatchlisted: true });
              if (Array.isArray(item.movie.showtimes)) {
                for (const st of item.movie.showtimes) {
                  collectedShowtimes.set(st.id, st);
                }
              }
            }
          });
        }
      }
      setTrackingConfigs(wlMap);

      // 2. Fetch live movies & showtimes from database
      const movRes = await fetch('/api/movies');
      if (movRes.ok) {
        const movData = await movRes.json();
        if (movData.success && Array.isArray(movData.data)) {
          const mergedMap = new Map<string, Movie>();
          for (const m of movData.data) {
            mergedMap.set(m.id, {
              ...m,
              isWatchlisted: activeIds.has(m.id),
            });
            if (Array.isArray(m.showtimes)) {
              for (const st of m.showtimes) {
                collectedShowtimes.set(st.id, st);
              }
            }
          }
          for (const wm of watchlistMoviesList) {
            if (!mergedMap.has(wm.id)) {
              mergedMap.set(wm.id, wm);
            }
          }
          setMovies(Array.from(mergedMap.values()));
          setShowtimes(Array.from(collectedShowtimes.values()));
        }
      }

      // 3. Fetch real cinemas for user
      const cinRes = await fetch('/api/cinemas');
      if (cinRes.ok) {
        const cinData = await cinRes.json();
        if (cinData.success && Array.isArray(cinData.data)) {
          setCinemas(cinData.data);
        }
      }

      // 4. Fetch real preferences
      const prefRes = await fetch('/api/preferences');
      if (prefRes.ok) {
        const prefData = await prefRes.json();
        if (prefData.success && prefData.data) {
          setUserPreferences((prev) => ({ ...prev, ...prefData.data }));
        }
      }

      // 5. Fetch real alerts & trigger live notification bar for any newly discovered openings/seats
      const altRes = await fetch('/api/alerts');
      if (altRes.ok) {
        const altData = await altRes.json();
        if (altData.success && Array.isArray(altData.data)) {
          const incomingList: BookingAlert[] = altData.data;
          setAlerts(incomingList);

          if (!alertsHydratedRef.current) {
            alertsHydratedRef.current = true;
            incomingList.forEach((a) => knownAlertIdsRef.current.add(a.id));
            const unread = incomingList.filter((a) => !a.isRead).slice(0, 5);
            if (unread.length > 0) {
              setActiveNotifications(unread);
            }
          } else {
            const brandNewAlerts = incomingList.filter(
              (a) => !knownAlertIdsRef.current.has(a.id)
            );
            incomingList.forEach((a) => knownAlertIdsRef.current.add(a.id));
            if (brandNewAlerts.length > 0) {
              dispatchClientNotification(brandNewAlerts);
            }
          }
        }
      }

      // 6. Fetch live provider statuses
      const provRes = await fetch('/api/providers');
      if (provRes.ok) {
        const provData = await provRes.json();
        if (provData.success && Array.isArray(provData.data)) {
          setPlatforms(provData.data);
        }
      }
    } catch (e) {
      console.warn('Backend sync error:', e);
    }
  }, [dispatchClientNotification]);

  const moviesRef = useRef<Movie[]>(movies);
  moviesRef.current = movies;
  const backStateRef = useRef({
    isHandoffModalOpen,
    isSuggestionModalOpen,
    trackingTargetMovie,
    inspectedBookingOpportunity,
    inspectedMovie,
    activeTab,
  });
  backStateRef.current = {
    isHandoffModalOpen,
    isSuggestionModalOpen,
    trackingTargetMovie,
    inspectedBookingOpportunity,
    inspectedMovie,
    activeTab,
  };

  useEffect(() => {
    initMobileBridge({
      onAlertRefreshNeeded: () => {
        syncBackendData();
      },
      onNotificationOpenMovie: (movieId: string) => {
        const found = moviesRef.current.find((m) => m.id === movieId);
        if (found) setInspectedMovie(found);
        else setActiveTab('alerts');
      },
      onHardwareBack: () => {
        const st = backStateRef.current;
        if (st.isHandoffModalOpen) {
          setIsHandoffModalOpen(false);
          return true;
        }
        if (st.isSuggestionModalOpen) {
          setIsSuggestionModalOpen(false);
          return true;
        }
        if (st.trackingTargetMovie) {
          setTrackingTargetMovie(null);
          return true;
        }
        if (st.inspectedBookingOpportunity) {
          setInspectedBookingOpportunity(null);
          return true;
        }
        if (st.inspectedMovie) {
          setInspectedMovie(null);
          return true;
        }
        if (st.activeTab !== 'discover') {
          setActiveTab('discover');
          return true;
        }
        return false;
      },
    });
  }, [syncBackendData]);

  useEffect(() => {
    if (userProfile.id) {
      syncPushTokenWithServer();
    }
  }, [userProfile.id]);

  // Verify real session cookie on mount — never bypass Landing/Auth/Onboarding
  useEffect(() => {
    let mounted = true;
    async function initSession() {
      setIsAuthChecking(true);
      try {
        const authRes = await fetch('/api/auth');
        if (authRes.ok) {
          const authData = await authRes.json();
          if (mounted && authData.authenticated && authData.user) {
            setUserProfile(authData.user);
            if (authData.user.location?.city) {
              setSelectedCity(authData.user.location.city);
            }
            await syncBackendData();
            if (!authData.user.hasCompletedOnboarding) {
              setAppViewMode('onboarding');
            } else {
              setAppViewMode('dashboard');
            }
            setIsAuthChecking(false);
            return;
          }
        }
      } catch (e) {
        console.warn('Session check error:', e);
      }

      if (mounted) {
        setUserProfile(EMPTY_GUEST_PROFILE);
        setAppViewMode('landing');
        setIsAuthChecking(false);
      }
    }

    initSession();
    return () => {
      mounted = false;
    };
  }, [syncBackendData]);

  const syncFromLiveProviders = async (overrideCity?: string, lat?: number, lng?: number) => {
    setIsSyncingLive(true);
    try {
      const params = new URLSearchParams({ sync: 'true' });
      if (overrideCity) params.set('city', overrideCity);
      if (lat !== undefined && lng !== undefined) {
        params.set('lat', String(lat));
        params.set('lng', String(lng));
      }
      await fetch(`/api/movies?${params.toString()}`);
      await syncBackendData();
      setLastScoutTime(`Synced live (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`);
    } catch (e) {
      console.warn('Live sync error:', e);
    } finally {
      setIsSyncingLive(false);
    }
  };

  const searchLiveMovies = async (query: string) => {
    const q = query.trim();
    if (q.length < 2) return;
    setIsSearchingLive(true);
    try {
      const params = new URLSearchParams({ q, live: 'true' });
      if (userProfile.location?.city) params.set('city', userProfile.location.city);
      if (userProfile.location?.lat && userProfile.location?.lng) {
        params.set('lat', String(userProfile.location.lat));
        params.set('lng', String(userProfile.location.lng));
      }
      await fetch(`/api/movies?${params.toString()}`);
      await syncBackendData();
    } catch (e) {
      console.warn('Live movie search error:', e);
    } finally {
      setIsSearchingLive(false);
    }
  };

  const watchlistMovies = useMemo(() => {
    return movies.filter((m) => m.isWatchlisted);
  }, [movies]);

  const unreadAlertCount = useMemo(() => {
    return alerts.filter((a) => !a.isRead).length;
  }, [alerts]);

  // Dynamically compute the best booking opportunity across the user's tracked movies & live showtimes
  const goldenSuggestion = useMemo<BookingSuggestionOpportunity | null>(() => {
    if (watchlistMovies.length === 0) return null;

    const trackedIds = new Set(watchlistMovies.map((m) => m.id));
    const candidateShowtimes = showtimes.filter((s) => trackedIds.has(s.movieId) && s.bookingStatus !== 'SOLD_OUT');
    if (candidateShowtimes.length === 0) return null;

    const favCinemaRank = new Map<string, number>();
    cinemas
      .filter((c) => c.isFavorite)
      .forEach((c) => {
        favCinemaRank.set(c.cinemaId || c.id, c.priorityRank);
      });

    const scored = candidateShowtimes.map((st) => {
      const movie = watchlistMovies.find((m) => m.id === st.movieId)!;
      const baseScore = st.bestSeatMatch?.score || 78;
      const isFav = favCinemaRank.has(st.cinemaId);
      const rankBoost = isFav ? 12 - Math.min(10, (favCinemaRank.get(st.cinemaId) || 1) * 2) : 0;
      const budgetPenalty = st.minPrice > userPreferences.maxTicketPrice ? -15 : 5;
      const totalScore = Math.max(40, Math.min(99, baseScore + rankBoost + budgetPenalty));
      return { st, movie, totalScore, isFav };
    });

    scored.sort((a, b) => b.totalScore - a.totalScore);
    const top = scored[0];
    if (!top) return null;

    const seatPrice = top.st.bestSeatMatch?.pricePerSeat || top.st.minPrice || 250;
    const seatIds = top.st.bestSeatMatch?.seatIds?.length
      ? top.st.bestSeatMatch.seatIds
      : ['Best Available Centre'];

    const alternatives = scored.slice(1, 3).map((alt) => ({
      id: alt.st.id,
      cinemaName: alt.st.cinemaName,
      showtime: `${alt.st.date} • ${alt.st.time}`,
      format: alt.st.format,
      seatSummary: alt.st.bestSeatMatch?.seatIds?.join(', ') || `${alt.st.availablePercentage}% seats open`,
      pricePerTicket: alt.st.bestSeatMatch?.pricePerSeat || alt.st.minPrice,
      matchScore: alt.totalScore,
      platform: alt.st.platform,
    }));

    return {
      id: `sugg_${top.st.id}`,
      movieTitle: top.movie.title,
      moviePoster: top.movie.posterUrl,
      format: `${top.st.language} · ${top.st.format}`,
      matchScore: top.totalScore,
      cinemaName: top.st.cinemaName,
      locality: userProfile.location.city,
      date: top.st.date,
      showtime: top.st.time,
      seatSummary: seatIds.join(', '),
      seatIds,
      ticketQuantity: userPreferences.seatCount,
      mandatoryAdjacent: userPreferences.mandatoryAdjacent,
      pricePerTicket: seatPrice,
      estimatedTotal: seatPrice * userPreferences.seatCount,
      platform: top.st.platform,
      deepLinkUrl: top.st.deepLinkUrl,
      officialWebUrl: 'https://www.district.in',
      verifiedAt: 'Live via District MCP',
      reasoning:
        top.st.bestSeatMatch?.explanation ||
        `Matched ${top.movie.title} at ${top.st.cinemaName} within your ₹${userPreferences.maxTicketPrice} budget ceiling.`,
      alternatives,
    };
  }, [watchlistMovies, showtimes, cinemas, userPreferences, userProfile.location.city]);

  const signInWithCredentials = async (params: {
    name?: string;
    email: string;
    provider: 'google' | 'email';
  }) => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Authentication failed' };
      }

      setUserProfile(data.user);
      if (data.user.location?.city) {
        setSelectedCity(data.user.location.city);
      }
      await syncBackendData();

      if (!data.user.hasCompletedOnboarding) {
        setOnboardingStep(1);
        setAppViewMode('onboarding');
      } else {
        setAppViewMode('dashboard');
      }

      return { success: true, user: data.user };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error during authentication' };
    }
  };

  const resetToFirstTimeVisit = async () => {
    try {
      await fetch('/api/auth', { method: 'DELETE' });
    } catch {}
    setUserProfile(EMPTY_GUEST_PROFILE);
    setMovies([]);
    setCinemas([]);
    setShowtimes([]);
    setAlerts([]);
    setTrackingConfigs({});
    setOnboardingStep(1);
    setAppViewMode('landing');
  };

  const signInWithGoogleSuccess = () => {
    setAppViewMode('auth');
  };

  const completeOnboarding = async () => {
    try {
      const res = await fetch('/api/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hasCompletedOnboarding: true }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) setUserProfile(data.user);
      } else {
        setUserProfile((prev) => ({ ...prev, hasCompletedOnboarding: true, isSignedIn: true }));
      }
    } catch {
      setUserProfile((prev) => ({ ...prev, hasCompletedOnboarding: true, isSignedIn: true }));
    }
    await syncBackendData();
    setActiveTab('discover');
    setAppViewMode('dashboard');
  };

  const updateLocation = async (loc: Partial<UserProfile['location']>) => {
    const nextLoc = { ...userProfile.location, ...loc };
    setUserProfile((prev) => ({
      ...prev,
      location: nextLoc,
    }));
    if (loc.city) setSelectedCity(loc.city);

    try {
      const res = await fetch('/api/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextLoc),
      });
      const data = await res.json();
      await syncBackendData();
      return { cinemasCount: data.cinemasCount, moviesCount: data.moviesCount };
    } catch (e) {
      console.warn('Location update error:', e);
      return {};
    }
  };

  const handleSetSelectedCity = (city: string) => {
    setSelectedCity(city);
    updateLocation({ city, isAutoDetected: false });
  };

  const toggleWatchlist = (movieId: string) => {
    const movie = movies.find((m) => m.id === movieId);
    if (!movie) return;

    if (!movie.isWatchlisted) {
      setTrackingTargetMovie(movie);
    } else {
      removeTrackedMovie(movieId);
    }
  };

  const getMovieById = (movieId: string) => {
    return movies.find((m) => m.id === movieId);
  };

  const getTrackingConfig = (movieId: string) => {
    return trackingConfigs[movieId];
  };

  const saveTrackingConfig = async (movieId: string, partialConfig: Partial<MovieTrackingConfig>) => {
    const targetMovie = movies.find((m) => m.id === movieId);
    const current = trackingConfigs[movieId] || {
      movieId,
      isCustomized: true,
      preferredCinemaIds: userPreferences.preferredCinemaIds,
      preferredPlatforms: ['District', 'PVR INOX'],
      preferredFormats: userPreferences.preferredFormats,
      seatCategory: userPreferences.seatCategory,
      maxBudget: userPreferences.maxTicketPrice,
      ticketCount: userPreferences.seatCount,
      mandatoryAdjacent: userPreferences.mandatoryAdjacent,
      preferredRows: userPreferences.preferredRows,
      preferredPositions: userPreferences.preferredSeatPositions,
      isPaused: false,
      monitoringHealth: 'ACTIVE',
      lastChecked: 'Syncing District MCP...',
      nextScheduledCheck: 'In 30 mins',
      checkHistory: [{ timestamp: 'Just now', note: 'Live scout deployed to District MCP...', status: 'ok' }],
    };

    const updatedConfig = { ...current, ...partialConfig };
    setTrackingConfigs((prev) => ({ ...prev, [movieId]: updatedConfig }));
    setMovies((prev) => prev.map((m) => (m.id === movieId ? { ...m, isWatchlisted: true } : m)));

    try {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movieId,
          movie: targetMovie,
          isCustomized: updatedConfig.isCustomized,
          preferredCinemaIds: updatedConfig.preferredCinemaIds,
          preferredPlatforms: updatedConfig.preferredPlatforms,
          preferredFormats: updatedConfig.preferredFormats,
          seatCategory: updatedConfig.seatCategory,
          maxBudget: updatedConfig.maxBudget,
          ticketCount: updatedConfig.ticketCount,
          mandatoryAdjacent: updatedConfig.mandatoryAdjacent,
          preferredRows: updatedConfig.preferredRows,
          preferredPositions: updatedConfig.preferredPositions,
        }),
      });
      if (res.ok) {
        const resData = await res.json();
        if (Array.isArray(resData.showtimes) && resData.showtimes.length > 0) {
          setShowtimes((prev) => {
            const byId = new Map(prev.map((s) => [s.id, s]));
            for (const s of resData.showtimes) byId.set(s.id, s);
            return Array.from(byId.values());
          });
        }
        await syncBackendData();
      }
    } catch (e) {
      console.warn('Failed to persist watchlist to backend:', e);
    }
  };

  const quickTrackMovie = async (movieId: string) => {
    const movie = movies.find((m) => m.id === movieId);
    if (!movie) return;

    if (movie.isWatchlisted) {
      removeTrackedMovie(movieId);
      return;
    }

    await saveTrackingConfig(movieId, {
      movieId,
      isCustomized: false,
      preferredCinemaIds:
        userPreferences.preferredCinemaIds.length > 0
          ? userPreferences.preferredCinemaIds
          : cinemas.filter((c) => c.isFavorite).map((c) => c.cinemaId || c.id),
      preferredPlatforms: ['District', 'PVR INOX'],
      preferredFormats: movie.formats.slice(0, 2),
      seatCategory: userPreferences.seatCategory,
      maxBudget: userPreferences.maxTicketPrice,
      ticketCount: userPreferences.seatCount,
      mandatoryAdjacent: userPreferences.mandatoryAdjacent,
      preferredRows: userPreferences.preferredRows,
      preferredPositions: userPreferences.preferredSeatPositions,
      isPaused: false,
      monitoringHealth: 'ACTIVE',
      lastChecked: 'Just now (District Live)',
      nextScheduledCheck: 'In 15 mins',
      checkHistory: [
        { timestamp: 'Just now', note: 'Live scout queried District MCP for showtimes & seats', status: 'ok' },
      ],
    });
  };

  const togglePauseTracking = (movieId: string) => {
    const config = trackingConfigs[movieId];
    if (!config) return;
    const isPaused = !config.isPaused;
    const updated = {
      ...config,
      isPaused,
      monitoringHealth: isPaused ? ('PAUSED' as const) : ('ACTIVE' as const),
      checkHistory: [
        {
          timestamp: 'Just now',
          note: isPaused ? 'Monitoring paused by user' : 'Monitoring resumed by user',
          status: 'warning' as const,
        },
        ...config.checkHistory,
      ],
    };
    setTrackingConfigs((prev) => ({ ...prev, [movieId]: updated }));

    fetch('/api/watchlist', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ movieId, isPaused }),
    }).catch((e) => console.warn('Failed to toggle pause on backend:', e));
  };

  const removeTrackedMovie = (movieId: string) => {
    setMovies((prev) => prev.map((m) => (m.id === movieId ? { ...m, isWatchlisted: false } : m)));
    setTrackingConfigs((prev) => {
      const next = { ...prev };
      delete next[movieId];
      return next;
    });

    fetch(`/api/watchlist?movieId=${encodeURIComponent(movieId)}`, { method: 'DELETE' }).catch((e) =>
      console.warn('Failed to delete watchlist on backend:', e)
    );
  };

  const toggleFavoriteCinema = (cinemaId: string) => {
    const cinema = cinemas.find((c) => c.id === cinemaId);
    setCinemas((prev) =>
      prev.map((c) => (c.id === cinemaId ? { ...c, isFavorite: !c.isFavorite } : c))
    );

    if (cinema) {
      fetch('/api/cinemas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cinema.id, isFavorite: !cinema.isFavorite }),
      }).catch((e) => console.warn('Cinema favorite sync error:', e));
    }
  };

  const updateCinemaPriority = (cinemaId: string, newPriority: number) => {
    const validPriority = Math.max(1, Math.min(5, newPriority));
    const cinema = cinemas.find((c) => c.id === cinemaId);
    setCinemas((prev) =>
      prev.map((c) => (c.id === cinemaId ? { ...c, priorityRank: validPriority } : c))
    );

    if (cinema) {
      fetch('/api/cinemas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cinema.id, priorityRank: validPriority }),
      }).catch((e) => console.warn('Cinema priority sync error:', e));
    }
  };

  const addCinema = (cinemaData: Omit<Cinema, 'id' | 'lastPingMs' | 'status'>) => {
    const tempId = `cin_custom_${Date.now()}`;
    const newCinema: Cinema = {
      ...cinemaData,
      id: tempId,
      lastPingMs: 42,
      status: 'active_monitoring',
    };
    setCinemas((prev) => [newCinema, ...prev]);

    fetch('/api/cinemas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cinemaData),
    })
      .then(() => syncBackendData())
      .catch((e) => console.warn('Add cinema backend error:', e));
  };

  const removeCinema = (cinemaId: string) => {
    setCinemas((prev) => prev.filter((c) => c.id !== cinemaId));
    fetch(`/api/cinemas?id=${encodeURIComponent(cinemaId)}`, { method: 'DELETE' }).catch((e) =>
      console.warn('Delete cinema backend error:', e)
    );
  };

  const updatePreferences = (newPrefs: Partial<UserSeatPreferences>) => {
    const merged = { ...userPreferences, ...newPrefs };
    setUserPreferences(merged);

    fetch('/api/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged),
    }).catch((e) => console.warn('Preferences sync backend error:', e));
  };

  const resetPreferences = () => {
    setUserPreferences(DEFAULT_USER_PREFERENCES);
    fetch('/api/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(DEFAULT_USER_PREFERENCES),
    }).catch((e) => console.warn('Preferences reset error:', e));
  };

  const getShowtimesForMovie = (movieId: string) => {
    return showtimes.filter((s) => s.movieId === movieId);
  };

  const markAlertAsRead = (alertId: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a)));
    setActiveNotifications((prev) => prev.filter((a) => a.id !== alertId));
    fetch(`/api/alerts?id=${encodeURIComponent(alertId)}`, { method: 'PATCH' }).catch((e) =>
      console.warn('Mark alert read error:', e)
    );
  };

  const dismissNotification = (alertId: string) => {
    markAlertAsRead(alertId);
  };

  const clearActiveNotifications = () => {
    setActiveNotifications([]);
  };

  const markAllAlertsAsRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
    setActiveNotifications([]);
    fetch('/api/alerts?markAllRead=true', { method: 'PATCH' }).catch((e) =>
      console.warn('Mark all alerts read error:', e)
    );
  };

  const clearAllAlerts = () => {
    setAlerts([]);
    setActiveNotifications([]);
    knownAlertIdsRef.current.clear();
    fetch('/api/alerts?clearAll=true', { method: 'DELETE' }).catch((e) =>
      console.warn('Clear all alerts error:', e)
    );
  };

  const refreshPlatformPing = (platformName: SupportedPlatform) => {
    fetch('/api/providers')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setPlatforms(data.data);
        }
      })
      .catch((e) => console.warn(`Ping error for ${platformName}:`, e));
  };

  const togglePlatformConnection = (platformName: SupportedPlatform) => {
    setPlatforms((prev) =>
      prev.map((p) => {
        if (p.platform === platformName) {
          const next = p.status === 'connected' ? 'standby' : 'connected';
          return { ...p, status: next };
        }
        return p;
      })
    );
  };

  const toggleSignIn = () => {
    if (userProfile.isSignedIn) {
      resetToFirstTimeVisit();
    } else {
      setAppViewMode('auth');
    }
  };

  const updateNotificationSettings = (settings: Partial<UserProfile['notificationSettings']>) => {
    const updated = {
      ...userProfile,
      notificationSettings: {
        ...userProfile.notificationSettings,
        ...settings,
      },
    };
    setUserProfile(updated);

    fetch('/api/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notifications: settings }),
    }).catch((e) => console.warn('Notification settings sync error:', e));
  };

  const openBookingSuggestion = () => {
    setIsSuggestionModalOpen(true);
  };

  const markOpportunityAsBooked = (id: string) => {
    const op: any = selectedHandoffOpportunity || goldenSuggestion;
    if (op) {
      const bookedAlert: BookingAlert = {
        id: `alt_booked_${Date.now()}`,
        type: 'ADVANCE_BOOKING_OPEN',
        title: `Booking Handoff Opened: ${op.movieTitle || 'Tracked Screening'}`,
        description: `Transferred to ${op.platform || 'District'} for ${op.cinemaName || 'selected venue'} (${op.showtime || op.time || ''}).`,
        movieId: op.movieId || id,
        movieTitle: op.movieTitle || 'Tracked Movie',
        moviePoster: op.moviePoster || '',
        cinemaId: op.cinemaId || '',
        cinemaName: op.cinemaName || '',
        showtime: op.showtime || op.time || '',
        format: op.format || '2D 4K',
        platform: op.platform || 'District',
        deepLinkUrl: op.deepLinkUrl || 'https://www.district.in',
        matchedSeats: op.seatIds || [],
        seatTier: 'PRIME',
        ticketPrice: op.pricePerTicket || op.minPrice || 0,
        timestamp: 'Just now',
        isRead: false,
        priority: 'INFO',
      };
      setAlerts((prev) => [bookedAlert, ...prev]);
    }
    setIsHandoffModalOpen(false);
    setIsSuggestionModalOpen(false);
  };

  const runQuickScout = useCallback(async () => {
    setIsQuickScoutRunning(true);
    try {
      const res = await fetch('/api/monitor', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        await syncBackendData();
        setLastScoutTime(
          `Scouted just now (${data.activeTrackersChecked || 0} tracked, ${data.alertsTriggered || 0} new alerts)`
        );
      } else {
        setLastScoutTime('Scout completed');
      }
    } catch (e) {
      console.warn('Real scout error:', e);
      setLastScoutTime('Scout error — retry');
    } finally {
      setIsQuickScoutRunning(false);
    }
  }, [syncBackendData]);

  // Continuous background scout every 45s when user is signed in & tracking movies
  useEffect(() => {
    if (appViewMode !== 'dashboard' || !userProfile.isSignedIn || watchlistMovies.length === 0) {
      return;
    }
    const intervalId = setInterval(() => {
      const hasUnpaused = watchlistMovies.some((m) => !trackingConfigs[m.id]?.isPaused);
      if (hasUnpaused) {
        runQuickScout();
      }
    }, 45000);

    return () => clearInterval(intervalId);
  }, [appViewMode, userProfile.isSignedIn, watchlistMovies, trackingConfigs, runQuickScout]);

  const handleSetActiveTab = (
    tab: 'discover' | 'watchlist' | 'cinemas' | 'preferences' | 'alerts' | 'account'
  ) => {
    setActiveTab(tab);
    setInspectedMovie(null);
  };

  return (
    <CinemaContext.Provider
      value={{
        appViewMode,
        setAppViewMode,
        isAuthChecking,
        resetToFirstTimeVisit,
        signInWithCredentials,
        onboardingStep,
        setOnboardingStep,
        completeOnboarding,
        activeTab,
        setActiveTab: handleSetActiveTab,
        searchQuery,
        setSearchQuery,
        selectedCity,
        setSelectedCity: handleSetSelectedCity,
        isSearchingLive,
        searchLiveMovies,
        movies,
        watchlistMovies,
        toggleWatchlist,
        quickTrackMovie,
        getMovieById,
        trackingConfigs,
        getTrackingConfig,
        saveTrackingConfig,
        togglePauseTracking,
        removeTrackedMovie,
        cinemas,
        toggleFavoriteCinema,
        updateCinemaPriority,
        addCinema,
        removeCinema,
        userPreferences,
        updatePreferences,
        resetPreferences,
        showtimes,
        getShowtimesForMovie,
        alerts,
        unreadAlertCount,
        markAlertAsRead,
        markAllAlertsAsRead,
        clearAllAlerts,
        activeNotifications,
        dismissNotification,
        clearActiveNotifications,
        notificationSoundEnabled,
        setNotificationSoundEnabled,
        osNotificationPermission,
        requestOsNotificationPermission,
        platforms,
        refreshPlatformPing,
        togglePlatformConnection,
        userProfile,
        toggleSignIn,
        signInWithGoogleSuccess,
        updateLocation,
        updateNotificationSettings,
        inspectedMovie,
        setInspectedMovie,
        inspectedBookingOpportunity,
        setInspectedBookingOpportunity,
        goldenSuggestion,
        isSuggestionModalOpen,
        setIsSuggestionModalOpen,
        openBookingSuggestion,
        trackingTargetMovie,
        setTrackingTargetMovie,
        isHandoffModalOpen,
        setIsHandoffModalOpen,
        selectedHandoffOpportunity,
        setSelectedHandoffOpportunity,
        markOpportunityAsBooked,
        isQuickScoutRunning,
        runQuickScout,
        lastScoutTime,
        isSyncingLive,
        syncFromLiveProviders,
      }}
    >
      {children}
    </CinemaContext.Provider>
  );
}

export function useCinema() {
  const context = useContext(CinemaContext);
  if (!context) {
    throw new Error('useCinema must be used within a CinemaProvider');
  }
  return context;
}
