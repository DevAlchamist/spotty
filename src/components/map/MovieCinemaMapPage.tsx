'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { CinemaMap3D, FIT_THEME } from '@/components/map/CinemaMap3D';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  MovieCinemaCenterSeatInfo,
  MovieCinemaMapNode,
  MovieCinemaMapSession,
  MovieCinemaPriceCategory,
  SeatTier,
} from '@/types';
import { ProviderSeatAvailability } from '@/providers/types';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Crosshair,
  ExternalLink,
  Flame,
  MapPin,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Sparkles,
  Star,
  Ticket,
  Volume2,
} from 'lucide-react';

interface ShowtimeSeatResponse extends ProviderSeatAvailability {
  evaluation?: {
    score: number;
    bestSeats: string[];
    tier: SeatTier;
    price: number;
    reasons: string[];
  } | null;
  centerMetrics?: {
    overallAvailabilityPercent: number;
    overallOccupancyPercent: number;
    totalAvailableSeats: number;
    classicPrice?: number;
    reclinerPrice?: number;
    centerSeatInfo?: MovieCinemaCenterSeatInfo;
    priceCategories: MovieCinemaPriceCategory[];
  };
}

export function MovieCinemaMapPage() {
  const {
    inspectedMovie,
    setInspectedMovie,
    quickTrackMovie,
    getShowtimesForMovie,
    setInspectedBookingOpportunity,
    userProfile,
  } = useCinema();

  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [cinemas, setCinemas] = useState<MovieCinemaMapNode[]>([]);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [userCenter, setUserCenter] = useState<{ lat: number; lng: number }>({
    lat: userProfile?.location?.lat || 28.6139,
    lng: userProfile?.location?.lng || 77.209,
  });

  const [selectedCinemaId, setSelectedCinemaId] = useState<string | null>(null);
  const [hoveredCinemaId, setHoveredCinemaId] = useState<string | null>(null);
  const [fitFilter, setFitFilter] = useState<'ALL' | 'PERFECT_FIT' | 'NEAR_ME'>('ALL');
  const [hideFullTheaters, setHideFullTheaters] = useState(true);
  const [showTheaterRail, setShowTheaterRail] = useState(true);
  const [showInspectorPanel, setShowInspectorPanel] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const [selectedSession, setSelectedSession] = useState<MovieCinemaMapSession | null>(null);
  const [seatLoading, setSeatLoading] = useState(false);
  const [seatError, setSeatError] = useState<string | null>(null);
  const [seatData, setSeatData] = useState<ShowtimeSeatResponse | null>(null);

  const enrichedSessionIdsRef = useRef<Set<string>>(new Set());
  const seatSectionRef = useRef<HTMLDivElement | null>(null);
  const mobileCarouselRef = useRef<HTMLDivElement | null>(null);
  const fetchedAreasRef = useRef<Set<string>>(new Set());
  const metroLoadedRef = useRef<boolean>(false);
  const [viewportMode, setViewportMode] = useState<
    'scanning-area' | 'scanning-metro' | 'area' | 'metro' | null
  >(null);

  useEffect(() => {
    setSelectedDate('');
    setAvailableDates([]);
    setCinemas([]);
    setSelectedCinemaId(null);
    setHoveredCinemaId(null);
    setFitFilter('ALL');
    setHideFullTheaters(true);
    setMobileSheetExpanded(false);
    setSelectedSession(null);
    setSeatData(null);
    setSeatError(null);
    setMapError(null);
    setViewportMode(null);
    enrichedSessionIdsRef.current.clear();
    fetchedAreasRef.current.clear();
    metroLoadedRef.current = false;
  }, [inspectedMovie?.id]);

  useEffect(() => {
    if (!inspectedMovie) return;
    let cancelled = false;
    fetchedAreasRef.current.clear();
    metroLoadedRef.current = false;

    const loadCinemaMap = async () => {
      setMapLoading(true);
      setMapError(null);
      setViewportMode('scanning-area');
      try {
        const params = new URLSearchParams({
          movieId: inspectedMovie.id,
          city: userProfile?.location?.city || 'Delhi NCR',
        });
        if (userProfile?.location?.lat && userProfile?.location?.lng) {
          params.set('lat', String(userProfile.location.lat));
          params.set('lng', String(userProfile.location.lng));
        }
        if (selectedDate) params.set('date', selectedDate);

        const res = await fetch(`/api/movies/cinema-map?${params.toString()}`);
        const json = await res.json();
        if (cancelled) return;

        if (!res.ok || !json.success || !json.data) {
          setMapError(json.error || 'Unable to load District cinema availability.');
          setCinemas([]);
          setViewportMode(null);
          return;
        }

        const data = json.data;
        if (data.userCenter) {
          setUserCenter(data.userCenter);
          const homeCell = `${(Math.round(data.userCenter.lat * 20) / 20).toFixed(2)},${(
            Math.round(data.userCenter.lng * 20) / 20
          ).toFixed(2)}`;
          fetchedAreasRef.current.add(homeCell);
        }
        if (Array.isArray(data.availableDates)) setAvailableDates(data.availableDates);
        if (data.date && !selectedDate) setSelectedDate(data.date);

        const loaded: MovieCinemaMapNode[] = data.cinemas || [];
        setCinemas(loaded);
        setViewportMode('area');

        const openPool = loaded.filter((c) => !c.isTooFull);
        const selectionPool = openPool.length > 0 ? openPool : loaded;

        setSelectedCinemaId((prev) => {
          if (prev && selectionPool.some((c) => c.cinemaId === prev)) return prev;
          const pref =
            selectionPool.find((c) => c.fitTier === 'PERFECT_FIT') ||
            selectionPool.find((c) => c.isFavorite) ||
            selectionPool[0];
          return pref ? pref.cinemaId : null;
        });
      } catch (err: any) {
        if (!cancelled) {
          setMapError(err?.message || 'Failed to load 3D cinema explorer.');
          setViewportMode(null);
        }
      } finally {
        if (!cancelled) setMapLoading(false);
      }
    };

    loadCinemaMap();
    return () => {
      cancelled = true;
    };
  }, [
    inspectedMovie?.id,
    selectedDate,
    userProfile?.location?.city,
    userProfile?.location?.lat,
    userProfile?.location?.lng,
  ]);

  const handleViewportIdle = async (vp: { lat: number; lng: number; zoom: number }) => {
    if (!inspectedMovie || mapLoading) return;
    const isBroad = vp.zoom < 12.2;

    if (isBroad && metroLoadedRef.current) {
      setViewportMode('metro');
      return;
    }

    const cellKey = isBroad
      ? 'METRO'
      : `${(Math.round(vp.lat * 20) / 20).toFixed(2)},${(Math.round(vp.lng * 20) / 20).toFixed(2)}`;

    if (!isBroad && (metroLoadedRef.current || fetchedAreasRef.current.has(cellKey))) {
      return;
    }

    fetchedAreasRef.current.add(cellKey);
    if (isBroad) metroLoadedRef.current = true;

    setMapLoading(true);
    setViewportMode(isBroad ? 'scanning-metro' : 'scanning-area');

    try {
      const params = new URLSearchParams({
        movieId: inspectedMovie.id,
        city: userProfile?.location?.city || 'Delhi NCR',
        focusLat: String(vp.lat),
        focusLng: String(vp.lng),
        zoom: vp.zoom.toFixed(2),
        broad: isBroad ? 'true' : 'false',
      });
      if (userProfile?.location?.lat && userProfile?.location?.lng) {
        params.set('lat', String(userProfile.location.lat));
        params.set('lng', String(userProfile.location.lng));
      }
      if (selectedDate) params.set('date', selectedDate);

      const res = await fetch(`/api/movies/cinema-map?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) return;

      const incoming: MovieCinemaMapNode[] = json.data.cinemas || [];
      setCinemas((prev) => {
        const merged = new Map<string, MovieCinemaMapNode>();
        for (const node of prev) {
          merged.set(node.cinemaId, node);
        }
        for (const node of incoming) {
          const existing = merged.get(node.cinemaId);
          if (
            existing &&
            existing.priceCategories[0]?.source === 'seat_map' &&
            node.priceCategories[0]?.source !== 'seat_map'
          ) {
            continue;
          }
          merged.set(node.cinemaId, node);
        }
        return Array.from(merged.values()).sort((a, b) => {
          if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
          return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
        });
      });

      setViewportMode(isBroad ? 'metro' : 'area');
    } catch {
      // keep existing nodes on transient viewport fetch error
    } finally {
      setMapLoading(false);
    }
  };

  const viewportStatusLabel = useMemo(() => {
    if (viewportMode === 'scanning-metro') return 'EXPANDING TO FULL METRO THEATERS...';
    if (viewportMode === 'scanning-area') return 'SCANNING THIS AREA FOR THEATERS...';
    if (viewportMode === 'metro') return `FULL METRO VIEW • ${cinemas.length} THEATERS ACROSS CITY`;
    if (viewportMode === 'area' && cinemas.length > 0) {
      return `AREA VIEW • ${cinemas.length} THEATERS (ZOOM OUT FOR FULL METRO)`;
    }
    return null;
  }, [viewportMode, cinemas.length]);

  const hiddenFullCount = useMemo(
    () => cinemas.filter((c) => c.isTooFull).length,
    [cinemas]
  );

  const filteredCinemas = useMemo(() => {
    const availPool = hideFullTheaters ? cinemas.filter((c) => !c.isTooFull) : cinemas;
    if (fitFilter === 'PERFECT_FIT') {
      return availPool.filter((c) => c.fitTier === 'PERFECT_FIT');
    }
    if (fitFilter === 'NEAR_ME') {
      return availPool.filter((c) => c.isNearUser);
    }
    return availPool;
  }, [cinemas, fitFilter, hideFullTheaters]);

  const selectedCinema = useMemo(
    () => cinemas.find((c) => c.cinemaId === selectedCinemaId) || null,
    [cinemas, selectedCinemaId]
  );

  useEffect(() => {
    if (!selectedCinema || selectedCinema.sessions.length === 0) return;
    if (
      selectedCinema.priceCategories[0]?.source === 'seat_map' &&
      selectedCinema.centerSeatInfo
    ) {
      return;
    }

    const firstOpen =
      selectedCinema.sessions.find((s) => (s.availableSeats ?? 0) > 0) ||
      selectedCinema.sessions[0];
    if (!firstOpen || enrichedSessionIdsRef.current.has(firstOpen.id)) return;
    enrichedSessionIdsRef.current.add(firstOpen.id);

    let cancelled = false;
    fetch(
      `/api/showtimes/seats?showtimeId=${encodeURIComponent(
        firstOpen.id
      )}&cinemaId=${encodeURIComponent(firstOpen.cinemaId)}`
    )
      .then((r) => r.json())
      .then((json) => {
        if (cancelled || !json?.success || !json?.data?.centerMetrics) return;
        const metrics = json.data.centerMetrics;

        setCinemas((prev) =>
          prev.map((c) =>
            c.cinemaId === selectedCinema.cinemaId
              ? {
                  ...c,
                  priceCategories:
                    metrics.priceCategories?.length > 0
                      ? metrics.priceCategories
                      : c.priceCategories,
                  overallAvailabilityPercent: metrics.overallAvailabilityPercent,
                  overallOccupancyPercent: metrics.overallOccupancyPercent,
                  classicPrice: metrics.classicPrice ?? c.classicPrice,
                  reclinerPrice: metrics.reclinerPrice ?? c.reclinerPrice,
                  centerSeatInfo: metrics.centerSeatInfo ?? c.centerSeatInfo,
                }
              : c
          )
        );
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [selectedCinema]);

  const handleSelectCinema = (cinema: MovieCinemaMapNode | null) => {
    setSelectedCinemaId(cinema ? cinema.cinemaId : null);
    setShowInspectorPanel(true);
    setSelectedSession(null);
    setSeatData(null);
    setSeatError(null);
    if (cinema && mobileCarouselRef.current) {
      const cardEl = mobileCarouselRef.current.querySelector(
        `[data-cinema-id="${cinema.cinemaId}"]`
      ) as HTMLElement | null;
      cardEl?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleSelectSession = async (session: MovieCinemaMapSession) => {
    setSelectedSession(session);
    setMobileSheetExpanded(true);
    setSeatLoading(true);
    setSeatError(null);
    setSeatData(null);

    setTimeout(() => {
      seatSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);

    try {
      const params = new URLSearchParams({
        showtimeId: session.id,
        cinemaId: session.cinemaId,
      });
      const res = await fetch(`/api/showtimes/seats?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || !json.success || !json.data) {
        setSeatError(json.error || 'Seat availability unavailable for this showtime.');
        return;
      }

      const payload: ShowtimeSeatResponse = json.data;
      setSeatData(payload);

      const metrics = payload.centerMetrics;
      const seatCountAvail =
        metrics?.totalAvailableSeats ??
        (payload.seatMap && payload.seatMap.length > 0
          ? payload.seatMap.filter((s) => s.status === 'available').length
          : payload.categories.reduce(
              (sum, c) =>
                sum + (typeof c.availableSeats === 'number' ? c.availableSeats : 0),
              0
            ));

      setCinemas((prev) =>
        prev.map((c) => {
          if (c.cinemaId !== session.cinemaId) return c;
          const updatedSessions = c.sessions.map((s) =>
            s.id === session.id
              ? {
                  ...s,
                  availableSeats: seatCountAvail,
                  bookingStatus:
                    seatCountAvail === 0
                      ? ('SOLD_OUT' as const)
                      : seatCountAvail <= 20
                      ? ('FEW_SEATS' as const)
                      : ('BOOKING_OPEN' as const),
                }
              : s
          );

          const availPct =
            metrics?.overallAvailabilityPercent ?? c.overallAvailabilityPercent;
          const isFull = availPct <= 15 || seatCountAvail === 0;
          const level =
            seatCountAvail === 0
              ? ('RED' as const)
              : availPct < 30
              ? ('YELLOW' as const)
              : ('GREEN' as const);

          return {
            ...c,
            availabilityLevel: level,
            availabilityLabel: `${session.time}: ${
              seatCountAvail === 0
                ? 'Sold out'
                : `${seatCountAvail} seat${seatCountAvail === 1 ? '' : 's'} (${availPct}% open)`
            }`,
            overallAvailabilityPercent: availPct,
            overallOccupancyPercent: 100 - availPct,
            isTooFull: isFull,
            classicPrice: metrics?.classicPrice ?? c.classicPrice,
            reclinerPrice: metrics?.reclinerPrice ?? c.reclinerPrice,
            centerSeatInfo: metrics?.centerSeatInfo ?? c.centerSeatInfo,
            priceCategories:
              metrics?.priceCategories && metrics.priceCategories.length > 0
                ? metrics.priceCategories
                : c.priceCategories,
            sessions: updatedSessions,
          };
        })
      );
    } catch (err: any) {
      setSeatError(err?.message || 'Failed to load showtime seats.');
    } finally {
      setSeatLoading(false);
    }
  };

  const groupedSeatRows = useMemo(() => {
    if (!seatData?.isSeatMapSupported || !seatData.seatMap || seatData.seatMap.length === 0) {
      return [];
    }
    const rowMap = new Map<string, NonNullable<ProviderSeatAvailability['seatMap']>>();
    for (const seat of seatData.seatMap) {
      const list = rowMap.get(seat.row) || [];
      list.push(seat);
      rowMap.set(seat.row, list);
    }
    return Array.from(rowMap.entries()).map(([rowLabel, seats]) => ({
      rowLabel,
      seats: [...seats].sort((a, b) => a.col - b.col),
    }));
  }, [seatData]);

  if (!inspectedMovie) return null;

  const radarShowtimes = getShowtimesForMovie(inspectedMovie.id);
  const selectedFitTheme = selectedCinema
    ? FIT_THEME[selectedCinema.fitTier] || FIT_THEME.MODERATE_FIT
    : null;

  return (
    <div className="w-full relative h-[calc(100dvh-50px)] min-h-[540px] lg:h-[calc(100vh-5.6rem)] lg:min-h-[700px] lg:rounded-2xl overflow-hidden lg:border lg:border-white/[0.08] shadow-brutal bg-[#07090d] animate-in fade-in duration-300">
      {/* FLOATING TOP BAR OVER 3D MAP (slim floating glass capsule on phones & desktop) */}
      <div className="absolute top-2.5 left-2.5 right-2.5 lg:top-3.5 lg:left-3.5 lg:right-3.5 z-20 flex flex-col gap-1.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-2.5 pointer-events-none">
        <div className="pointer-events-auto luxury-glass rounded-full px-2 py-1.5 lg:rounded-2xl lg:px-3.5 lg:py-2.5 flex items-center justify-between sm:justify-start gap-2 sm:gap-3 max-w-full shadow-2xl">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setInspectedMovie(null)}
              className="w-7 h-7 sm:w-auto sm:px-3 sm:py-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-[10.5px] sm:text-[11px] font-mono text-zinc-200 hover:text-cine-lime flex items-center justify-center gap-1.5 shrink-0 transition-all"
              aria-label="Back to radar"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">BACK TO RADAR</span>
            </button>

            {inspectedMovie.posterUrl && (
              <img
                src={inspectedMovie.posterUrl}
                alt={inspectedMovie.title}
                className="w-8 h-11 rounded-md object-cover border border-white/15 hidden sm:block shrink-0"
              />
            )}

            <div className="min-w-0">
              <div className="hidden sm:flex flex-wrap items-center gap-2">
                <StatusBadge status={inspectedMovie.bookingStatus} size="sm" />
                <span className="font-mono text-[10px] text-cine-lime flex items-center gap-1">
                  <Flame className="w-3 h-3" /> {inspectedMovie.demandScore}% DEMAND
                </span>
                <span className="font-mono text-[10px] text-zinc-400 items-center gap-1 hidden md:inline-flex">
                  <Clock className="w-3 h-3" /> {inspectedMovie.durationMins}m
                </span>
              </div>
              <h1 className="font-space font-bold text-xs sm:text-base text-white uppercase tracking-tight truncate">
                {inspectedMovie.title}
                <span className="hidden sm:inline"> — 3D THEATER ATLAS</span>
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => quickTrackMovie(inspectedMovie.id)}
            className={`lg:hidden py-1 px-2.5 rounded-full font-mono text-[9.5px] uppercase font-semibold flex items-center gap-1 border shrink-0 transition-all ${
              inspectedMovie.isWatchlisted
                ? 'bg-cine-violet/25 border-cine-violet/50 text-purple-200'
                : 'bg-cine-lime border-cine-lime text-black'
            }`}
          >
            <Bookmark className="w-3 h-3" />
            <span>{inspectedMovie.isWatchlisted ? 'SAVED' : 'TRACK'}</span>
          </button>
        </div>

        {/* Date, Fit Filters & Track Control (floating translucent chip strip on phones, glass panel on desktop) */}
        <div className="pointer-events-auto lg:luxury-glass lg:rounded-2xl lg:px-3 lg:py-2 flex items-center gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar lg:flex-wrap lg:shadow-2xl">
          {availableDates.length > 0 && (
            <div className="flex items-center gap-1 bg-[#0d1016]/85 backdrop-blur-xl lg:bg-white/[0.04] border border-white/[0.1] rounded-full p-0.5 shrink-0">
              <Calendar className="w-3 h-3 text-cine-lime ml-2 mr-0.5" />
              {availableDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    setSelectedSession(null);
                    setSeatData(null);
                  }}
                  className={`px-2 sm:px-2.5 py-1 rounded-full font-mono text-[9.5px] sm:text-[10px] whitespace-nowrap transition-all ${
                    selectedDate === d
                      ? 'bg-cine-lime text-black font-bold'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {d.slice(5)}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {(['ALL', 'PERFECT_FIT', 'NEAR_ME'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFitFilter(f)}
                className={`px-2.5 py-1 rounded-full font-mono text-[9.5px] sm:text-[10px] border backdrop-blur-xl whitespace-nowrap transition-all ${
                  fitFilter === f
                    ? 'bg-cine-lime text-black border-cine-lime font-semibold'
                    : 'bg-[#0d1016]/85 lg:bg-white/[0.04] text-zinc-200 border-white/[0.1] hover:text-white'
                }`}
              >
                {f === 'ALL'
                  ? `ALL (${filteredCinemas.length})`
                  : f === 'PERFECT_FIT'
                  ? 'BEST FIT'
                  : 'NEAR ME'}
              </button>
            ))}

            {hiddenFullCount > 0 && (
              <button
                type="button"
                onClick={() => setHideFullTheaters((prev) => !prev)}
                className={`px-2.5 py-1 rounded-full font-mono text-[9.5px] sm:text-[10px] border backdrop-blur-xl whitespace-nowrap transition-all ${
                  !hideFullTheaters
                    ? 'bg-red-500/25 text-red-200 border-red-400/50'
                    : 'bg-[#0d1016]/85 lg:bg-white/[0.04] text-zinc-300 border-white/[0.1] hover:text-white'
                }`}
              >
                {hideFullTheaters
                  ? `+${hiddenFullCount} FULL`
                  : `HIDING OFF`}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => quickTrackMovie(inspectedMovie.id)}
            className={`hidden lg:flex py-1.5 px-3.5 rounded-full font-mono text-[10px] uppercase font-semibold items-center gap-1.5 border shrink-0 transition-all ${
              inspectedMovie.isWatchlisted
                ? 'bg-cine-violet/20 border-cine-violet/50 text-purple-200'
                : 'bg-cine-lime border-cine-lime text-black hover:bg-white'
            }`}
          >
            <Bookmark className="w-3 h-3" />
            <span>{inspectedMovie.isWatchlisted ? 'WATCHLISTED' : 'TRACK MOVIE'}</span>
          </button>

          {/* Toggle Floating Panels for Desktop Full Unobstructed 3D View */}
          <div className="hidden lg:flex items-center gap-1 border-l border-white/10 pl-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowTheaterRail((v) => !v)}
              title="Toggle theater list rail"
              className="hidden xl:flex p-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] text-zinc-300 hover:text-white transition-colors"
            >
              {showTheaterRail ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowInspectorPanel((v) => !v)}
              title="Toggle theater spotlight & seat inspector"
              className="flex p-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] text-zinc-300 hover:text-white transition-colors"
            >
              {showInspectorPanel ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* FULL-BLEED 3D CITY MAP STAGE (100% full screen on both phone & desktop) */}
      <div className="absolute inset-0 w-full h-full">
        <CinemaMap3D
          cinemas={filteredCinemas}
          userCenter={userCenter}
          selectedCinemaId={selectedCinemaId}
          hoveredCinemaId={hoveredCinemaId}
          onSelectCinema={handleSelectCinema}
          onHoverCinema={(c) => setHoveredCinemaId(c ? c.cinemaId : null)}
          onViewportIdle={handleViewportIdle}
          viewportStatusLabel={viewportStatusLabel}
          isLoading={mapLoading}
          error={mapError}
        />
      </div>

      {/* LEFT FLOATING TRANSLUCENT THEATER LIST RAIL */}
      {showTheaterRail && (
        <aside className="hidden xl:flex flex-col absolute left-3.5 top-24 bottom-4 w-[295px] z-10 pointer-events-auto rounded-2xl luxury-glass shadow-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
            <span className="font-space font-semibold text-xs uppercase text-cine-text tracking-wider">
              AVAILABLE THEATERS ({filteredCinemas.length})
            </span>
            <span className="font-mono text-[9.5px] text-zinc-400">
              {hideFullTheaters && hiddenFullCount > 0 ? `${hiddenFullCount} HIDDEN` : 'NEAREST'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {filteredCinemas.length === 0 ? (
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] text-center font-mono text-[11px] text-zinc-400">
                No theaters match the active filter or all listed theaters are currently too full.
              </div>
            ) : (
              filteredCinemas.map((cinema) => {
                const isSelected = cinema.cinemaId === selectedCinemaId;
                const isHovered = cinema.cinemaId === hoveredCinemaId;
                const theme = FIT_THEME[cinema.fitTier] || FIT_THEME.MODERATE_FIT;

                return (
                  <div
                    key={cinema.cinemaId}
                    onMouseEnter={() => setHoveredCinemaId(cinema.cinemaId)}
                    onMouseLeave={() => setHoveredCinemaId(null)}
                    onClick={() => handleSelectCinema(cinema)}
                    className="p-3 rounded-xl border cursor-pointer transition-all duration-200"
                    style={{
                      background:
                        isHovered || isSelected
                          ? theme.cardGradientStyle
                          : 'rgba(255, 255, 255, 0.025)',
                      borderColor: isSelected
                        ? '#C6FF3D'
                        : isHovered
                        ? theme.borderHex
                        : 'rgba(255,255,255,0.07)',
                      boxShadow:
                        isHovered || isSelected ? `0 8px 24px ${theme.glowRgba}` : 'none',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-space font-semibold text-xs text-white truncate">
                            {cinema.name}
                          </span>
                          {cinema.isFavorite && (
                            <Star className="w-3 h-3 text-cine-lime fill-cine-lime shrink-0" />
                          )}
                        </div>
                        <div className="font-mono text-[9.5px] text-zinc-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span className="font-semibold uppercase" style={{ color: theme.spireHex }}>
                            {theme.shortTag} • {cinema.overallAvailabilityPercent}%
                          </span>
                          {typeof cinema.distanceKm === 'number' && (
                            <span className="flex items-center gap-0.5 text-zinc-300">
                              <Navigation className="w-2.5 h-2.5" />
                              {cinema.distanceKm.toFixed(1)} km
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {cinema.centerSeatInfo ? (
                          <>
                            <span className="font-mono text-[8px] text-cine-lime block">CENTER</span>
                            <span className="font-space font-bold text-xs text-white">
                              ₹{cinema.centerSeatInfo.price}
                            </span>
                          </>
                        ) : typeof cinema.classicPrice === 'number' ? (
                          <>
                            <span className="font-mono text-[8px] text-zinc-400 block">CLASSIC</span>
                            <span className="font-space font-bold text-xs text-cine-lime">
                              ₹{cinema.classicPrice}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    {cinema.priceCategories.length > 0 && (
                      <div className="mt-2 grid grid-cols-3 gap-1">
                        {cinema.priceCategories.slice(0, 3).map((cat) => (
                          <div
                            key={cat.label}
                            className={`rounded-md bg-black/35 border px-1.5 py-1 ${
                              cat.isCenterCategory ? 'border-cine-lime/45' : 'border-white/[0.07]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[8.5px] font-mono">
                              <span className="text-zinc-300 truncate">₹{cat.price}</span>
                              <span className="font-semibold" style={{ color: theme.spireHex }}>
                                {cat.availabilityPercent}%
                              </span>
                            </div>
                            <div className="w-full h-0.5 bg-white/10 mt-1 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${cat.availabilityPercent}%`,
                                  backgroundColor: theme.spireHex,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* MOBILE GOOGLE-MAPS-STYLE SWIPEABLE THEATER CAROUSEL (floats over bottom edge of fullscreen 3D map) */}
      {!mobileSheetExpanded && filteredCinemas.length > 0 && (
        <div className="lg:hidden absolute bottom-2.5 left-0 right-0 z-20 pointer-events-none flex flex-col gap-2">
          <div
            ref={mobileCarouselRef}
            className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar px-3 pointer-events-auto"
          >
            {filteredCinemas.map((c) => {
              const theme = FIT_THEME[c.fitTier] || FIT_THEME.MODERATE_FIT;
              const isSelected = c.cinemaId === selectedCinemaId;
              const headlinePrice =
                c.centerSeatInfo?.price ?? c.classicPrice ?? c.startingPrice;

              return (
                <div
                  key={c.cinemaId}
                  data-cinema-id={c.cinemaId}
                  onClick={() => handleSelectCinema(c)}
                  className="w-[82vw] max-w-[310px] shrink-0 snap-center rounded-2xl p-3 border backdrop-blur-2xl transition-all shadow-2xl"
                  style={{
                    background: isSelected
                      ? theme.cardGradientStyle
                      : 'rgba(13, 16, 22, 0.90)',
                    borderColor: isSelected
                      ? '#C6FF3D'
                      : `${theme.borderHex}66`,
                    boxShadow: isSelected
                      ? `0 12px 32px ${theme.glowRgba}`
                      : '0 10px 26px rgba(0,0,0,0.65)',
                  }}
                >
                  {/* Row 1: Fit tag + Distance + Headline Price */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: theme.spireHex }}
                        />
                        <span
                          className="font-mono text-[9px] uppercase font-semibold truncate"
                          style={{ color: theme.spireHex }}
                        >
                          {theme.shortTag} • {c.overallAvailabilityPercent}% OPEN
                        </span>
                        {typeof c.distanceKm === 'number' && (
                          <span className="font-mono text-[9px] text-zinc-400 shrink-0">
                            • {c.distanceKm.toFixed(1)} km
                          </span>
                        )}
                      </div>

                      <h3 className="font-space font-bold text-sm text-white truncate mt-0.5 flex items-center gap-1">
                        <span className="truncate">{c.name}</span>
                        {c.isFavorite && (
                          <Star className="w-3 h-3 text-cine-lime fill-cine-lime shrink-0" />
                        )}
                      </h3>
                    </div>

                    {typeof headlinePrice === 'number' && (
                      <div className="text-right shrink-0">
                        <span className="font-mono text-[8px] text-cine-lime block uppercase">
                          {c.centerSeatInfo ? 'CENTER' : 'CLASSIC'}
                        </span>
                        <span className="font-space font-bold text-base text-white leading-none">
                          ₹{headlinePrice}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Row 2: Compact 3 price-tier % strip */}
                  {c.priceCategories.length > 0 && (
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {c.priceCategories.slice(0, 3).map((cat) => (
                        <div
                          key={cat.label}
                          className={`px-2 py-1 rounded-lg bg-black/45 border flex items-center justify-between text-[9px] font-mono ${
                            cat.isCenterCategory
                              ? 'border-cine-lime/50 text-white'
                              : 'border-white/10 text-zinc-300'
                          }`}
                        >
                          <span>₹{cat.price}</span>
                          <span className="font-bold" style={{ color: theme.spireHex }}>
                            {cat.availabilityPercent}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Row 3: Quick tappable showtimes + Expand Sheet CTA */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1">
                      {c.sessions.slice(0, 3).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            if (c.cinemaId !== selectedCinemaId) handleSelectCinema(c);
                            handleSelectSession(s);
                          }}
                          className="px-2 py-1 rounded-lg bg-white/[0.08] hover:bg-cine-lime hover:text-black border border-white/10 font-mono text-[9.5px] text-zinc-100 whitespace-nowrap transition-colors"
                        >
                          {s.time}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        handleSelectCinema(c);
                        setMobileSheetExpanded(true);
                      }}
                      className="px-2.5 py-1 rounded-full bg-cine-lime text-black font-space font-bold text-[9.5px] uppercase flex items-center gap-0.5 shrink-0"
                    >
                      <span>SEATS</span>
                      <ChevronUp className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* THEATER DETAILS, LUXURY SHOWTIMES & SEAT MAP PANEL (expandable drawer on mobile, floating translucent card on desktop) */}
      {(showInspectorPanel || true) && (
        <aside
          className={`${
            mobileSheetExpanded
              ? 'flex flex-col fixed inset-x-0 bottom-0 h-[76dvh] z-30 rounded-t-3xl bg-[#0b0d12]/95 backdrop-blur-2xl border-t border-white/15 shadow-2xl overflow-y-auto p-3.5 pb-6 space-y-3.5'
              : 'hidden'
          } ${
            showInspectorPanel ? 'lg:flex lg:flex-col' : 'lg:hidden'
          } lg:inset-x-auto lg:h-auto lg:rounded-2xl lg:absolute lg:right-3.5 lg:top-24 lg:bottom-4 lg:w-[415px] lg:z-20 lg:pointer-events-auto lg:luxury-glass lg:shadow-2xl lg:overflow-y-auto lg:p-4 lg:space-y-4`}
        >
          {/* Mobile Drawer Handle Bar */}
          <div className="lg:hidden sticky top-0 z-10 -mx-3.5 -mt-3.5 px-4 py-2.5 bg-[#0e1118]/95 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-[10px] text-cine-lime uppercase font-semibold">
              <Ticket className="w-3.5 h-3.5" />
              <span>{selectedCinema?.name || 'THEATER INSPECTOR'}</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileSheetExpanded(false)}
              className="px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/15 font-mono text-[9.5px] text-white flex items-center gap-1"
            >
              <ChevronDown className="w-3 h-3" />
              <span>MAP VIEW</span>
            </button>
          </div>

          {/* Quick Theater Pills Strip inside tablet/mobile expanded sheet (< xl) */}
          {filteredCinemas.length > 0 && (
            <div className="xl:hidden space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-zinc-400">
                <span>SWITCH THEATER ({filteredCinemas.length})</span>
                <span>FLY 3D MAP</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {filteredCinemas.map((c) => {
                  const theme = FIT_THEME[c.fitTier] || FIT_THEME.MODERATE_FIT;
                  const active = c.cinemaId === selectedCinemaId;
                  return (
                    <button
                      key={c.cinemaId}
                      type="button"
                      onClick={() => handleSelectCinema(c)}
                      className={`px-3 py-1.5 rounded-full font-mono text-[10px] border shrink-0 transition-all flex items-center gap-1.5 ${
                        active
                          ? 'bg-cine-lime text-black border-cine-lime font-semibold'
                          : 'bg-white/[0.04] text-zinc-200 border-white/10'
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: active ? '#0B0C0F' : theme.spireHex }}
                      />
                      <span className="truncate max-w-[165px]">{c.name}</span>
                      {typeof c.distanceKm === 'number' && (
                        <span className="opacity-75">({c.distanceKm.toFixed(1)}km)</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {selectedCinema && selectedFitTheme ? (
            <div
              className="p-4 rounded-xl border transition-all duration-300"
              style={{
                background: selectedFitTheme.cardGradientStyle,
                borderColor: `${selectedFitTheme.borderHex}99`,
                boxShadow: `0 16px 40px -12px ${selectedFitTheme.glowRgba}`,
              }}
            >
              {/* Spotlight Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 text-[9.5px] font-mono font-semibold border rounded-full flex items-center gap-1 ${selectedFitTheme.pillGradientClass}`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {selectedFitTheme.label} ({selectedCinema.fitScore}%)
                    </span>
                    {selectedCinema.isFavorite && (
                      <span className="px-2 py-0.5 rounded-full bg-cine-lime/15 border border-cine-lime/40 text-cine-lime font-mono text-[9.5px] font-semibold flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-cine-lime" /> FAVOURITE
                      </span>
                    )}
                  </div>

                  <h2 className="font-editorial italic font-semibold text-2xl text-white mt-2 leading-tight">
                    {selectedCinema.name}
                  </h2>
                  <p className="font-mono text-[10.5px] text-zinc-300 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-cine-lime" />
                    <span>
                      {selectedCinema.address || selectedCinema.city}
                      {typeof selectedCinema.distanceKm === 'number'
                        ? ` • ${selectedCinema.distanceKm.toFixed(1)} km away`
                        : ''}
                    </span>
                  </p>
                </div>

                {/* Clear Center-Seat vs Classic Price Pill */}
                <div className="text-right shrink-0 rounded-xl bg-black/45 border border-white/12 px-3 py-2 min-w-[115px] backdrop-blur-md">
                  {selectedCinema.centerSeatInfo ? (
                    <>
                      <span className="font-mono text-[9px] text-cine-lime flex items-center justify-end gap-1 uppercase font-semibold">
                        <Crosshair className="w-2.5 h-2.5" /> CENTER SEATS
                      </span>
                      <span className="font-space font-bold text-xl text-white block mt-0.5">
                        ₹{selectedCinema.centerSeatInfo.price}
                      </span>
                      <span className="font-mono text-[9px] text-zinc-300 block">
                        {selectedCinema.centerSeatInfo.tierLabel} •{' '}
                        {selectedCinema.centerSeatInfo.availabilityPercent}% open
                      </span>
                      {typeof selectedCinema.classicPrice === 'number' && (
                        <span className="font-mono text-[8.5px] text-zinc-400 block mt-0.5 border-t border-white/10 pt-0.5">
                          Classic: ₹{selectedCinema.classicPrice}
                          {typeof selectedCinema.reclinerPrice === 'number' &&
                          selectedCinema.reclinerPrice !== selectedCinema.classicPrice
                            ? ` • Rec: ₹${selectedCinema.reclinerPrice}`
                            : ''}
                        </span>
                      )}
                    </>
                  ) : typeof selectedCinema.classicPrice === 'number' ? (
                    <>
                      <span className="font-mono text-[9px] text-zinc-400 block uppercase">
                        CLASSIC SEAT FROM
                      </span>
                      <span className="font-space font-bold text-xl text-cine-lime">
                        ₹{selectedCinema.classicPrice}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Center Sightline Bar */}
              {selectedCinema.centerSeatInfo && (
                <div className="mt-3 px-3 py-2 rounded-xl bg-black/40 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <Crosshair className="w-3.5 h-3.5 text-cine-lime shrink-0" />
                    <span className="text-zinc-200">
                      <strong className="text-white">CENTER SIGHTLINE:</strong>{' '}
                      {selectedCinema.centerSeatInfo.availableSeats}/
                      {selectedCinema.centerSeatInfo.totalSeats} open (
                      {selectedCinema.centerSeatInfo.availabilityPercent}%)
                    </span>
                  </div>
                  {selectedCinema.centerSeatInfo.bestSeats.length > 0 && (
                    <span className="font-mono text-[9.5px] px-2 py-0.5 rounded-full bg-cine-lime/15 border border-cine-lime/35 text-cine-lime font-semibold">
                      TOP CENTER: {selectedCinema.centerSeatInfo.bestSeats.join(', ')}
                    </span>
                  )}
                </div>
              )}

              {/* Formats & Audio Tags */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selectedCinema.fitReasons.map((reason) => (
                  <span
                    key={reason}
                    className="px-2.5 py-0.5 rounded-full bg-black/35 border border-white/10 font-mono text-[9.5px] text-zinc-200"
                  >
                    {reason}
                  </span>
                ))}
                {selectedCinema.screenFormats.map((fmt) => (
                  <span
                    key={fmt}
                    className="px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/15 font-mono text-[9.5px] text-white uppercase font-semibold"
                  >
                    {fmt}
                  </span>
                ))}
                {selectedCinema.audioFormats.map((aud) => (
                  <span
                    key={aud}
                    className="px-2.5 py-0.5 rounded-full bg-cine-violet/20 border border-cine-violet/45 font-mono text-[9.5px] text-purple-200 uppercase flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3" /> {aud}
                  </span>
                ))}
              </div>

              {/* PROMINENT 3 PRICE-TIER AVAILABILITY PERCENTAGE CARDS */}
              <div className="mt-4 pt-3.5 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-space font-semibold text-[11px] uppercase tracking-wider text-white">
                    PRICE TIERS & SEAT AVAILABILITY
                  </span>
                  <span className="font-mono text-[9.5px] text-zinc-300">
                    {selectedCinema.overallAvailabilityPercent}% OPEN OVERALL
                  </span>
                </div>

                {selectedCinema.priceCategories.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2">
                    {selectedCinema.priceCategories.slice(0, 3).map((tier) => (
                      <div
                        key={tier.label}
                        className={`p-2.5 rounded-xl bg-black/45 border flex flex-col justify-between transition-all ${
                          tier.isCenterCategory
                            ? 'border-cine-lime/65 ring-1 ring-cine-lime/25'
                            : 'border-white/10'
                        }`}
                      >
                        <div>
                          <div className="font-mono text-[9px] uppercase text-zinc-300 truncate font-medium">
                            {tier.label}
                          </div>
                          <div className="font-space font-bold text-base text-white mt-0.5">
                            ₹{tier.price}
                          </div>
                        </div>

                        <div className="mt-2">
                          <div className="flex items-baseline justify-between">
                            <span
                              className="font-space font-bold text-base"
                              style={{ color: selectedFitTheme.spireHex }}
                            >
                              {tier.availabilityPercent}%
                            </span>
                            <span className="font-mono text-[8.5px] text-zinc-400">
                              {typeof tier.availableSeats === 'number'
                                ? `${tier.availableSeats} left`
                                : 'avail'}
                            </span>
                          </div>
                          <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${tier.availabilityPercent}%`,
                                backgroundColor: selectedFitTheme.spireHex,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-black/40 border border-white/10 font-mono text-xs text-zinc-400">
                    Price categories not provided yet by District for this theater.
                  </div>
                )}
              </div>

              {/* Luxury Showtime Ticket Selector */}
              <div className="mt-4 pt-3.5 border-t border-white/10">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="font-space font-semibold text-[11px] uppercase tracking-wider text-white flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5 text-cine-lime" />
                    SELECT SHOWTIME ({selectedCinema.sessions.length})
                  </span>
                  <span className="font-mono text-[9.5px] text-zinc-400">
                    {selectedDate || 'LIVE'}
                  </span>
                </div>

                {selectedCinema.sessions.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {selectedCinema.sessions.map((session) => {
                      const isSessActive = selectedSession?.id === session.id;
                      const badgeCls =
                        session.bookingStatus === 'SOLD_OUT'
                          ? 'text-red-300 border-red-500/35'
                          : session.bookingStatus === 'FEW_SEATS'
                          ? 'text-amber-300 border-amber-400/40'
                          : 'text-emerald-300 border-emerald-400/35';

                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() => handleSelectSession(session)}
                          className={`p-2.5 rounded-xl text-left border transition-all duration-200 ${
                            isSessActive
                              ? 'bg-cine-lime text-black border-cine-lime shadow-brutal-lime'
                              : 'bg-black/45 border-white/12 hover:border-cine-lime/55 text-white hover:bg-black/65'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-space font-bold text-sm tracking-tight">
                              {session.time}
                            </span>
                            <span
                              className={`text-[8.5px] font-mono px-1.5 py-0.2 rounded-full border ${
                                isSessActive
                                  ? 'border-black/40 text-black font-bold'
                                  : badgeCls
                              }`}
                            >
                              {typeof session.availableSeats === 'number'
                                ? session.availableSeats === 0
                                  ? 'FULL'
                                  : `${session.availableSeats}`
                                : 'LIVE'}
                            </span>
                          </div>
                          <div
                            className={`font-mono text-[9.5px] mt-1 truncate ${
                              isSessActive ? 'text-black/80 font-semibold' : 'text-zinc-400'
                            }`}
                          >
                            {session.rawFormat || session.format} • {session.language}
                          </div>
                          {typeof session.minPrice === 'number' && (
                            <div
                              className={`font-mono text-[9.5px] font-semibold mt-0.5 ${
                                isSessActive ? 'text-black' : 'text-cine-lime'
                              }`}
                            >
                              Classic ₹{session.minPrice}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-zinc-400">
                    No active showtimes returned for this date.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-white/[0.03] border border-white/[0.07] text-center font-mono text-xs text-zinc-400">
              {mapLoading
                ? 'SCANNING NEARBY 3D CINEMAS & CENTER SEATS...'
                : 'SELECT A THEATER ON THE 3D MAP OR LIST BELOW TO VIEW CENTER PRICING & SEATS.'}
            </div>
          )}

          {/* LIVE SHOWTIME SEAT MAP & LUXURY TICKET PASS */}
          {selectedSession && (
            <div
              ref={seatSectionRef}
              className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
                <div>
                  <div className="font-space font-semibold text-xs text-white uppercase">
                    SEAT MAP • {selectedSession.time} ({selectedSession.hallName || selectedSession.format})
                  </div>
                  <div className="font-mono text-[9.5px] text-zinc-400">
                    {selectedCinema?.name} • {selectedSession.date}
                  </div>
                </div>

                {selectedSession.deepLinkUrl && (
                  <a
                    href={selectedSession.deepLinkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="py-1.5 px-3.5 rounded-full bg-cine-lime text-black font-space font-bold text-[10px] uppercase flex items-center gap-1 hover:bg-white transition-colors"
                  >
                    BOOK ON DISTRICT <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {seatLoading && (
                <div className="flex items-center gap-2 font-mono text-xs text-cine-lime py-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  LOADING REAL-TIME DISTRICT SEAT LAYOUT...
                </div>
              )}

              {seatError && (
                <div className="p-3 rounded-xl bg-red-950/35 border border-red-500/35 font-mono text-xs text-red-300">
                  {seatError}
                </div>
              )}

              {seatData && (
                <div className="space-y-3">
                  {seatData.categories.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {seatData.categories.map((cat) => {
                        const pct =
                          cat.totalSeats && cat.totalSeats > 0
                            ? Math.round((cat.availableSeats / cat.totalSeats) * 100)
                            : 0;
                        return (
                          <div
                            key={`${cat.tier}-${cat.categoryName}`}
                            className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08]"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-[9.5px] uppercase text-zinc-300 truncate">
                                {cat.tier} • {cat.categoryName}
                              </span>
                              <span className="font-space font-bold text-xs text-cine-lime">
                                ₹{cat.price}
                              </span>
                            </div>
                            <div className="font-mono text-[9.5px] text-white mt-1">
                              {cat.availableSeats} open
                              {typeof cat.totalSeats === 'number' && cat.totalSeats > 0
                                ? ` / ${cat.totalSeats} (${pct}%)`
                                : ''}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {seatData.isSeatMapSupported && groupedSeatRows.length > 0 ? (
                    <div className="space-y-2 border-t border-white/[0.08] pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[9.5px] uppercase text-zinc-300">
                          LIVE INDIVIDUAL SEAT MAP ({seatData.seatMap?.length || 0} SEATS)
                        </span>
                        <div className="flex items-center gap-2.5 font-mono text-[9px]">
                          <span className="flex items-center gap-1 text-emerald-300">
                            <span className="w-2 h-2 rounded-sm bg-emerald-400 inline-block" />
                            OPEN
                          </span>
                          <span className="flex items-center gap-1 text-amber-300">
                            <span className="w-2 h-2 rounded-sm bg-amber-400 inline-block" />
                            LIMITED
                          </span>
                          <span className="flex items-center gap-1 text-red-300">
                            <span className="w-2 h-2 rounded-sm bg-red-400/70 inline-block" />
                            TAKEN
                          </span>
                        </div>
                      </div>

                      {seatData.evaluation && seatData.evaluation.bestSeats.length > 0 && (
                        <div className="px-3 py-1.5 rounded-lg bg-cine-lime/12 border border-cine-lime/35 font-mono text-[10px] text-cine-lime">
                          BEST CENTER SEATS: {seatData.evaluation.bestSeats.join(', ')} (Score{' '}
                          {seatData.evaluation.score})
                        </div>
                      )}

                      <div className="text-center font-mono text-[8.5px] text-zinc-500 tracking-[0.4em] py-1 border-b border-white/10">
                        SCREEN THIS WAY
                      </div>

                      <div className="overflow-x-auto pb-1">
                        <div className="inline-flex flex-col gap-1 min-w-full">
                          {groupedSeatRows.map((row) => {
                            const rowAvail = row.seats.filter(
                              (s) => s.status === 'available'
                            ).length;
                            const isLimitedRow = rowAvail > 0 && rowAvail <= 3;

                            return (
                              <div key={row.rowLabel} className="flex items-center gap-1.5">
                                <span className="w-5 font-mono text-[9px] text-zinc-400 text-right shrink-0">
                                  {row.rowLabel}
                                </span>
                                <div className="flex items-center gap-1">
                                  {row.seats.map((seat) => {
                                    let seatCls =
                                      'bg-zinc-700/50 border-zinc-600/50 text-zinc-300';
                                    if (seat.status === 'available') {
                                      seatCls = isLimitedRow
                                        ? 'bg-amber-400/80 border-amber-300 text-black font-bold'
                                        : 'bg-emerald-400/80 border-emerald-300 text-black font-bold';
                                    } else if (
                                      seat.status === 'booked' ||
                                      seat.status === 'held'
                                    ) {
                                      seatCls =
                                        'bg-red-500/35 border-red-500/50 text-red-200 opacity-65';
                                    }

                                    return (
                                      <span
                                        key={seat.id}
                                        title={`${seat.id} • ${seat.tier} ₹${seat.price} • ${seat.status}`}
                                        className={`w-4 h-4 rounded-[3px] text-[7.5px] font-mono border flex items-center justify-center ${seatCls}`}
                                      >
                                        {seat.col}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] font-mono text-[10px] text-zinc-400">
                      Individual seat-level grid is unavailable from District for this showtime; verified tier counts are shown above.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {radarShowtimes.length > 0 && (
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-2">
              <div className="font-mono text-[10px] uppercase text-cine-lime">
                ● ACTIVE RADAR SLOTS ({radarShowtimes.length})
              </div>
              {radarShowtimes.slice(0, 2).map((st) => (
                <div
                  key={st.id}
                  onClick={() => {
                    setInspectedMovie(null);
                    setInspectedBookingOpportunity(st);
                  }}
                  className="p-2.5 rounded-xl bg-black/40 border border-white/[0.08] hover:border-cine-lime/50 cursor-pointer flex items-center justify-between gap-2 transition-all"
                >
                  <div>
                    <div className="font-space font-semibold text-xs text-white">
                      {st.cinemaName}
                    </div>
                    <div className="font-mono text-[9.5px] text-zinc-400">
                      {st.date} • {st.time} • {st.format}
                    </div>
                  </div>
                  <button className="py-1 px-2.5 rounded-full bg-cine-lime text-black font-space font-bold text-[10px] uppercase flex items-center gap-0.5">
                    LOCK SEATS <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
