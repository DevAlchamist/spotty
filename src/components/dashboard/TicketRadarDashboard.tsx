'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { MovieCard } from '@/components/discover/MovieCard';
import {
  Bookmark,
  Ticket,
  Clock,
  Radio,
  Building2,
  ChevronRight,
  Pause,
  Play,
  Trash2,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';

export function TicketRadarDashboard() {
  const {
    watchlistMovies,
    movies,
    alerts,
    showtimes,
    userProfile,
    trackingConfigs,
    togglePauseTracking,
    removeTrackedMovie,
    setTrackingTargetMovie,
    setInspectedMovie,
    setInspectedBookingOpportunity,
    openBookingSuggestion,
    goldenSuggestion,
    setActiveTab,
    isQuickScoutRunning,
    runQuickScout,
    lastScoutTime,
    isSyncingLive,
    syncFromLiveProviders,
    setAppViewMode,
  } = useCinema();

  const [watchlistFilter, setWatchlistFilter] = useState<'ALL' | 'OPEN' | 'PRE_BOOKING' | 'FEW_SEATS'>('ALL');

  const activeMonitorsCount = watchlistMovies.length;
  const bookingOpenCount = watchlistMovies.filter(
    (m) => m.bookingStatus === 'BOOKING_OPEN' || m.bookingStatus === 'PRE_BOOKING'
  ).length;

  const filteredWatchlist = watchlistMovies.filter((movie) => {
    if (watchlistFilter === 'ALL') return true;
    if (watchlistFilter === 'OPEN') return movie.bookingStatus === 'BOOKING_OPEN';
    if (watchlistFilter === 'PRE_BOOKING') return movie.bookingStatus === 'PRE_BOOKING';
    if (watchlistFilter === 'FEW_SEATS') return movie.bookingStatus === 'FEW_SEATS';
    return true;
  });

  return (
    <div className="space-y-6 sm:space-y-10 pb-14 select-none font-inter">
      {/* 1. Calm Editorial Header & Open Metric Columns */}
      <div className="rounded-2xl bg-gradient-to-b from-white/[0.035] via-[#121319]/90 to-[#0e1015] p-4 sm:p-8 shadow-brutal space-y-4 sm:space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-inter text-cine-lime/90">
              <span className="w-2 h-2 rounded-full bg-cine-lime animate-pulse" />
              <span className="tracking-wide uppercase text-[10px] font-mono">Surveillance Overview</span>
            </div>
            <h1 className="font-space font-bold text-xl sm:text-3xl tracking-tight text-cine-text">
              Surveillance Control Room
            </h1>
            <p className="font-inter text-xs sm:text-sm text-zinc-400 font-light truncate">
              Active cluster: <strong className="text-zinc-200 font-medium">{userProfile.location.city}</strong> • {lastScoutTime}
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => syncFromLiveProviders(userProfile.location.city, userProfile.location.lat, userProfile.location.lng)}
              disabled={isSyncingLive}
              className="py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-full bg-cine-lime text-black hover:bg-[#d2ff61] font-inter text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm shrink-0"
              title="Query live District MCP APIs for newly announced films"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingLive ? 'animate-spin' : ''}`} />
              <span>{isSyncingLive ? 'Syncing...' : 'Sync Movies'}</span>
            </button>

            <button
              onClick={runQuickScout}
              disabled={isQuickScoutRunning}
              className="py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-full bg-white/[0.05] hover:bg-white/[0.09] text-zinc-200 hover:text-cine-lime font-inter text-[11px] sm:text-xs font-medium flex items-center gap-1.5 transition-all shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isQuickScoutRunning ? 'animate-spin text-cine-lime' : ''}`} />
              <span>{isQuickScoutRunning ? 'Scouting...' : 'Radar Scan'}</span>
            </button>

            <button
              onClick={() => setAppViewMode('landing')}
              className="hidden sm:inline-flex py-2.5 px-4 rounded-full bg-transparent hover:bg-white/[0.05] text-zinc-400 hover:text-white font-inter text-xs transition-all shrink-0"
            >
              Landing View
            </button>
          </div>
        </div>

        {/* Open Horizontal Stat Columns */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 pt-4 sm:pt-6 border-t border-white/[0.06] sm:divide-x sm:divide-white/[0.06]">
          <div className="sm:pr-6">
            <span className="text-zinc-500 text-[10px] sm:text-[11px] font-inter block">Tracked</span>
            <strong className="text-cine-lime font-space font-semibold text-base sm:text-xl mt-0.5 block">
              {activeMonitorsCount} Movies
            </strong>
          </div>
          <div className="sm:px-6">
            <span className="text-zinc-500 text-[10px] sm:text-[11px] font-inter block">Openings</span>
            <strong className="text-white font-space font-semibold text-base sm:text-xl mt-0.5 block">
              {bookingOpenCount} Active
            </strong>
          </div>
          <div className="hidden sm:block sm:px-6">
            <span className="text-zinc-500 text-[11px] font-inter block">Best Seats Matched</span>
            <strong className="text-zinc-200 font-space font-semibold text-xl mt-0.5 block">
              94% Optimal
            </strong>
          </div>
          <div className="hidden sm:block sm:pl-6">
            <span className="text-zinc-500 text-[11px] font-inter block">Grid Radar Status</span>
            <strong className="text-white font-space font-semibold text-xl mt-0.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cine-lime animate-pulse" />
              Online (34ms)
            </strong>
          </div>
        </div>
      </div>

      {/* 2. Top Booking Opportunity Spotlight */}
      {goldenSuggestion && (
        <section className="rounded-2xl bg-gradient-to-br from-[#162014] via-[#13151b] to-[#111218] p-4 sm:p-8 shadow-brutal ring-1 ring-cine-lime/25 relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-6">
            <div className="flex items-start gap-3.5 sm:gap-5">
              <div className="w-20 sm:w-28 aspect-[2/3] rounded-xl bg-zinc-900 overflow-hidden shrink-0 shadow-xl ring-1 ring-white/10">
                <img
                  src={goldenSuggestion.moviePoster}
                  alt={goldenSuggestion.movieTitle}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-1.5 sm:space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-cine-lime/15 text-cine-lime font-mono text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider">
                    ⚡ Top Match • {goldenSuggestion.matchScore}%
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-zinc-500">
                    {goldenSuggestion.verifiedAt}
                  </span>
                </div>

                <h2 className="font-editorial italic font-semibold text-xl sm:text-4xl text-cine-text leading-tight">
                  {goldenSuggestion.movieTitle}
                </h2>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-inter text-zinc-300">
                  <span className="flex items-center gap-1 font-medium text-white">
                    <Building2 className="w-3.5 h-3.5 text-cine-lime shrink-0" />
                    {goldenSuggestion.cinemaName}
                  </span>
                  <span className="text-zinc-600">•</span>
                  <span className="text-cine-lime font-medium">{goldenSuggestion.showtime}</span>
                  <span className="hidden sm:inline text-zinc-600">•</span>
                  <span className="hidden sm:inline">{goldenSuggestion.format}</span>
                </div>

                <p className="hidden sm:block font-inter text-xs sm:text-sm text-zinc-400 italic max-w-2xl pt-0.5 font-light leading-relaxed">
                  &ldquo;{goldenSuggestion.reasoning}&rdquo;
                </p>
              </div>
            </div>

            <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto shrink-0 gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/[0.06]">
              <div className="text-left lg:text-right">
                <span className="text-[11px] font-inter text-zinc-400 block">Estimated Total</span>
                <strong className="text-cine-lime font-space font-bold text-2xl sm:text-3xl">
                  ₹{goldenSuggestion.estimatedTotal}
                </strong>
                <div className="text-[11px] font-mono text-zinc-500">
                  ₹{goldenSuggestion.pricePerTicket} × {goldenSuggestion.ticketQuantity} seats
                </div>
              </div>

              <button
                onClick={openBookingSuggestion}
                className="py-3 px-6 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shadow-brutal-lime transition-all"
              >
                <Ticket className="w-4 h-4" />
                <span>Inspect Match Details</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 3. Your Surveillance Watchlist */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-white/[0.06]">
          <div>
            <div className="flex items-center gap-2.5">
              <Bookmark className="w-4 h-4 text-cine-lime" />
              <h2 className="font-space font-semibold text-xl tracking-tight text-cine-text">
                Your Surveillance Watchlist ({watchlistMovies.length})
              </h2>
            </div>
            <p className="font-inter text-xs sm:text-sm text-zinc-400 font-light mt-1">
              Tracked movies being monitored in background tasks. Click any movie to review its automated check history.
            </p>
          </div>

          <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5 font-inter text-xs">
            {[
              { id: 'ALL' as const, label: 'All Tracked' },
              { id: 'PRE_BOOKING' as const, label: 'Pre-Booking' },
              { id: 'OPEN' as const, label: 'Booking Open' },
              { id: 'FEW_SEATS' as const, label: 'Low Inventory' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setWatchlistFilter(f.id)}
                className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs whitespace-nowrap shrink-0 transition-all ${
                  watchlistFilter === f.id
                    ? 'bg-cine-lime text-black font-semibold'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredWatchlist.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white/[0.02] text-center space-y-3.5">
            <Bookmark className="w-8 h-8 text-zinc-500 mx-auto" />
            <h3 className="font-space font-semibold text-lg text-cine-text">
              No movies currently tracked in this category
            </h3>
            <p className="font-inter text-xs sm:text-sm text-zinc-400 max-w-md mx-auto font-light leading-relaxed">
              Add upcoming titles to your surveillance radar to let Spotty monitor booking openings across multiple platforms.
            </p>
            <button
              onClick={() => setActiveTab('discover')}
              className="px-6 py-2.5 rounded-full bg-cine-lime text-black font-space font-semibold text-xs uppercase tracking-wider hover:bg-white transition-colors"
            >
              Discover Movies to Track
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredWatchlist.map((movie) => {
              const config = trackingConfigs[movie.id];
              const isPaused = config?.isPaused;
              const movieShowtimes = showtimes.filter((s) => s.movieId === movie.id);

              return (
                <div
                  key={movie.id}
                  className={`rounded-2xl p-5 sm:p-6 transition-all duration-300 ${
                    isPaused
                      ? 'bg-white/[0.015] opacity-65'
                      : 'bg-[#14161c]/85 hover:bg-[#191c24] shadow-brutal'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row gap-6 items-start">
                    <div
                      onClick={() => setInspectedMovie(movie)}
                      className="w-24 sm:w-28 aspect-[2/3] rounded-xl bg-zinc-900 overflow-hidden shrink-0 shadow-lg ring-1 ring-white/10 cursor-pointer hover:scale-[1.02] transition-transform"
                    >
                      <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="space-y-3 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={movie.bookingStatus} size="sm" />
                          <span
                            className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                              isPaused
                                ? 'bg-white/[0.05] text-zinc-400'
                                : 'bg-cine-lime/10 text-cine-lime'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isPaused ? 'bg-zinc-500' : 'bg-cine-lime animate-pulse'
                              }`}
                            />
                            <span>{isPaused ? 'Surveillance Paused' : 'Monitoring Active'}</span>
                          </span>
                        </div>

                        <div className="text-xs font-inter text-zinc-500">
                          Last check: <span className="text-zinc-300">{movie.lastChecked}</span>
                        </div>
                      </div>

                      <h3
                        onClick={() => setInspectedMovie(movie)}
                        className="font-editorial italic font-semibold text-2xl sm:text-3xl text-cine-text hover:text-cine-lime cursor-pointer transition-colors"
                      >
                        {movie.title}
                      </h3>

                      {/* Open Unboxed Telemetry Strip (concise on phone, 3-col on tablet/desktop) */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-2 border-t border-white/[0.05] text-[11px] sm:text-xs font-inter">
                        <div>
                          <span className="text-zinc-500 text-[10px] sm:text-[11px] block">Auditoria</span>
                          <strong className="text-zinc-200 font-medium mt-0.5 block truncate">
                            {config?.preferredCinemaIds.length || movie.cinemasCountMonitored || 3} in {userProfile.location.city}
                          </strong>
                        </div>
                        <div>
                          <span className="text-zinc-500 text-[10px] sm:text-[11px] block">Platforms</span>
                          <strong className="text-cine-lime font-medium mt-0.5 block truncate">
                            {movie.supportedPlatforms.join(', ')}
                          </strong>
                        </div>
                        <div className="hidden sm:block">
                          <span className="text-zinc-500 text-[11px] block">Next Scheduled Scan</span>
                          <strong className="text-zinc-200 font-medium mt-0.5 block">
                            {movie.nextCheckTime || 'In 25 mins'}
                          </strong>
                        </div>
                      </div>

                      {config?.checkHistory && config.checkHistory.length > 0 && (
                        <div className="hidden sm:flex pt-1 items-center gap-2 text-[11px] font-mono text-zinc-400">
                          <Clock className="w-3.5 h-3.5 text-cine-lime/80 shrink-0" />
                          <span className="truncate">
                            Latest event: {config.checkHistory[0].timestamp} — {config.checkHistory[0].note}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto shrink-0 gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/[0.05]">
                      <button
                        onClick={() => {
                          if (movieShowtimes.length > 0) {
                            setInspectedBookingOpportunity(movieShowtimes[0]);
                          } else {
                            setInspectedMovie(movie);
                          }
                        }}
                        className="py-2.5 px-5 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-semibold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        <span>Open Booking</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setTrackingTargetMovie(movie)}
                          title="Override tracking preferences for this title"
                          className="p-2 rounded-full bg-white/[0.04] hover:bg-white/[0.1] text-zinc-300 transition-colors"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => togglePauseTracking(movie.id)}
                          title={isPaused ? 'Resume monitoring' : 'Pause monitoring'}
                          className="p-2 rounded-full bg-white/[0.04] hover:bg-white/[0.1] text-zinc-300 transition-colors"
                        >
                          {isPaused ? <Play className="w-3.5 h-3.5 text-cine-lime" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          onClick={() => removeTrackedMovie(movie.id)}
                          title="Remove from surveillance radar"
                          className="p-2 rounded-full bg-white/[0.04] hover:bg-red-500/20 text-zinc-400 hover:text-red-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Recent Discoveries & Scout Logs */}
      <section className="rounded-2xl bg-white/[0.02] p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.05]">
          <div className="flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-cine-lime animate-pulse" />
            <h3 className="font-space font-semibold text-sm uppercase tracking-wider text-cine-text">
              Recent Booking Discoveries & Scout Logs
            </h3>
          </div>
          <button
            onClick={() => setActiveTab('alerts')}
            className="text-xs font-inter text-cine-lime hover:underline font-medium flex items-center gap-1"
          >
            <span>View all alerts ({alerts.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {alerts.slice(0, 3).map((a) => (
            <div
              key={a.id}
              onClick={() => {
                const matching = showtimes.find((s) => s.movieId === a.movieId);
                if (matching) setInspectedBookingOpportunity(matching);
                else openBookingSuggestion();
              }}
              className="p-4 rounded-xl bg-white/[0.025] hover:bg-white/[0.05] cursor-pointer transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                <span className="text-cine-lime/90 uppercase">{a.type.replace(/_/g, ' ')}</span>
                <span>{a.timestamp}</span>
              </div>
              <h4 className="font-space font-semibold text-sm text-cine-text line-clamp-1">{a.title}</h4>
              <p className="text-xs text-zinc-400 font-inter line-clamp-2 leading-relaxed font-light">{a.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Discover & Upcoming Releases */}
      <section className="space-y-5 pt-4 border-t border-white/[0.06]">
        <div>
          <h3 className="font-space font-bold text-xl tracking-tight text-cine-text">
            Discover & Upcoming Releases
          </h3>
          <p className="font-inter text-xs sm:text-sm text-zinc-400 font-light mt-1">
            Live catalogue synced via District Partner MCP. Click &quot;Interested&quot; or any title to explore 3D cinemas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
          {movies.slice(0, 4).map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>
    </div>
  );
}
