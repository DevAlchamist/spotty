'use client';

import React, { useState, useMemo } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Bookmark,
  Building2,
  Clock,
  Trash2,
  Eye,
  Ticket,
} from 'lucide-react';

export function WatchlistView() {
  const {
    watchlistMovies,
    toggleWatchlist,
    showtimes,
    cinemas,
    setInspectedMovie,
    setInspectedBookingOpportunity,
    setActiveTab,
  } = useCinema();

  const [activeFilter, setActiveFilter] = useState<'ALL' | 'BOOKING_OPEN' | 'COMING_SOON' | 'SOLD_OUT'>('ALL');

  const filteredList = useMemo(() => {
    return watchlistMovies.filter((movie) => {
      if (activeFilter === 'ALL') return true;
      if (activeFilter === 'BOOKING_OPEN') {
        return movie.bookingStatus === 'BOOKING_OPEN' || movie.bookingStatus === 'PRE_BOOKING';
      }
      if (activeFilter === 'COMING_SOON') {
        return movie.bookingStatus === 'COMING_SOON' || movie.bookingStatus === 'MONITORING';
      }
      if (activeFilter === 'SOLD_OUT') {
        return movie.bookingStatus === 'SOLD_OUT' || movie.bookingStatus === 'FEW_SEATS';
      }
      return true;
    });
  }, [watchlistMovies, activeFilter]);

  const filterTabs = [
    { id: 'ALL', label: 'All Tracked', count: watchlistMovies.length },
    {
      id: 'BOOKING_OPEN',
      label: 'Booking Open / Pre-Booking',
      count: watchlistMovies.filter((m) => m.bookingStatus === 'BOOKING_OPEN' || m.bookingStatus === 'PRE_BOOKING').length,
    },
    {
      id: 'COMING_SOON',
      label: 'Coming Soon / Monitoring',
      count: watchlistMovies.filter((m) => m.bookingStatus === 'COMING_SOON' || m.bookingStatus === 'MONITORING').length,
    },
    {
      id: 'SOLD_OUT',
      label: 'Sold Out / Low Inventory',
      count: watchlistMovies.filter((m) => m.bookingStatus === 'SOLD_OUT' || m.bookingStatus === 'FEW_SEATS').length,
    },
  ] as const;

  return (
    <div className="space-y-5 sm:space-y-8 pb-14 font-inter">
      {/* Calm Editorial Watchlist Header */}
      <div className="rounded-2xl bg-gradient-to-b from-white/[0.035] via-[#121319]/90 to-[#0e1015] p-4 sm:p-8 shadow-brutal">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Bookmark className="w-4 h-4 sm:w-5 sm:h-5 text-cine-lime" />
              <h1 className="font-space font-bold text-xl sm:text-3xl tracking-tight text-cine-text">
                My Surveillance Watchlist
              </h1>
            </div>
            <p className="hidden sm:block font-inter text-xs sm:text-sm text-zinc-400 font-light">
              Live automated scouts monitoring opening dates, seat locks, and platform drop windows.
            </p>
          </div>

          <div className="flex items-center gap-4 sm:gap-5 text-xs font-inter">
            <div>
              <span className="text-zinc-500 block text-[10px] sm:text-[11px]">Tracking</span>
              <strong className="text-cine-lime font-semibold">{watchlistMovies.length} Titles</strong>
            </div>
            <div className="h-5 sm:h-6 w-px bg-white/[0.08]" />
            <div>
              <span className="text-zinc-500 block text-[10px] sm:text-[11px]">Poll Cycle</span>
              <strong className="text-zinc-200 font-medium">30s Active</strong>
            </div>
          </div>
        </div>

        {/* Minimal Pill Filter Tabs (1-line horizontal scroll on phone) */}
        <div className="mt-4 sm:mt-6 flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pt-3.5 sm:pt-5 border-t border-white/[0.06]">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id as any)}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-inter whitespace-nowrap shrink-0 transition-all flex items-center gap-1.5 sm:gap-2 ${
                activeFilter === tab.id
                  ? 'bg-cine-lime text-black font-semibold'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  activeFilter === tab.id ? 'bg-black/15 text-black font-bold' : 'bg-white/[0.06] text-zinc-300'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Watchlist Item List */}
      {filteredList.length === 0 ? (
        <div className="rounded-2xl bg-white/[0.02] p-14 text-center space-y-3">
          <Bookmark className="w-10 h-10 text-zinc-500 mx-auto" />
          <h3 className="font-space font-semibold text-lg text-cine-text">Your Radar Watchlist is Empty</h3>
          <p className="font-inter text-xs sm:text-sm text-zinc-400 max-w-md mx-auto font-light">
            Explore active cinema releases on the Discover page and click &quot;+ TRACK THIS MOVIE&quot; to begin live monitoring.
          </p>
          <button
            onClick={() => setActiveTab('discover')}
            className="mt-4 px-6 py-2.5 rounded-full bg-cine-lime text-black font-space font-semibold text-xs uppercase tracking-wider hover:bg-white transition-colors"
          >
            Discover Live Releases
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredList.map((movie) => {
            const movieShowtimes = showtimes.filter((s) => s.movieId === movie.id);
            const favoriteCinemaShowtimes = movieShowtimes.filter((s) => {
              const cinema = cinemas.find((c) => (c.cinemaId || c.id) === s.cinemaId || c.name === s.cinemaName);
              return cinema?.isFavorite;
            });
            const displayedShowtimes = favoriteCinemaShowtimes.length > 0 ? favoriteCinemaShowtimes : movieShowtimes;

            return (
              <div
                key={movie.id}
                className="rounded-2xl bg-[#14161c]/85 hover:bg-[#191c24] p-3.5 sm:p-7 shadow-brutal transition-all duration-300"
              >
                <div className="flex flex-row gap-3.5 sm:gap-6 items-start">
                  {/* Compact Poster Thumbnail on phone, prominent artwork on tablet/desktop */}
                  <div
                    onClick={() => setInspectedMovie(movie)}
                    className="w-20 sm:w-44 lg:w-40 shrink-0 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-900 shadow-xl ring-1 ring-white/10 cursor-pointer hover:scale-[1.02] transition-transform"
                  >
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>

                  {/* Editorial Movie Body */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-1.5 sm:mb-2.5">
                        <StatusBadge status={movie.bookingStatus} size="sm" />
                        <div className="hidden sm:flex items-center gap-1.5 text-xs font-inter text-zinc-400">
                          <Clock className="w-3.5 h-3.5 text-cine-lime/80" />
                          <span>Last checked: {movie.lastChecked}</span>
                        </div>
                      </div>

                      <h3
                        onClick={() => setInspectedMovie(movie)}
                        className="font-editorial italic font-semibold text-lg sm:text-3xl text-cine-text hover:text-cine-lime cursor-pointer transition-colors truncate"
                      >
                        {movie.title}
                      </h3>

                      <p className="hidden sm:block text-xs sm:text-sm text-zinc-400 mt-1 line-clamp-1 italic font-light">
                        {movie.tagline}
                      </p>

                      <div className="mt-1.5 sm:mt-3.5 flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-inter">
                        {movie.formats.slice(0, 3).map((fmt) => (
                          <span
                            key={fmt}
                            className="px-2 sm:px-2.5 py-0.5 rounded-full bg-white/[0.05] text-zinc-200 font-mono text-[9.5px] sm:text-[10px]"
                          >
                            {fmt}
                          </span>
                        ))}
                        <span className="hidden sm:inline text-zinc-600">•</span>
                        <span className="hidden sm:inline text-zinc-400">{movie.languages.join(', ')}</span>
                      </div>

                      {/* Open Recessed Preferred Cinema Availability Section */}
                      <div className="mt-3 sm:mt-5 pt-3 sm:pt-4 border-t border-white/[0.06] space-y-2.5 sm:space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs">
                          <span className="flex items-center gap-1.5 font-medium text-zinc-200">
                            <Building2 className="w-3.5 h-3.5 text-cine-lime" />
                            <span className="hidden sm:inline">Preferred Cinema Availability</span>
                            <span className="sm:hidden">Showtimes</span>
                          </span>
                          <span className="font-mono text-[10px] sm:text-[11px] text-cine-lime">
                            {favoriteCinemaShowtimes.length > 0
                              ? `${favoriteCinemaShowtimes.length} Fav Slots`
                              : movieShowtimes.length > 0
                              ? `${movieShowtimes.length} Nearby`
                              : 'Scouting'}
                          </span>
                        </div>

                        {displayedShowtimes.length > 0 ? (
                          <div className="flex overflow-x-auto no-scrollbar gap-2 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-2.5">
                            {displayedShowtimes.slice(0, 6).map((st) => (
                              <div
                                key={st.id}
                                onClick={() => setInspectedBookingOpportunity(st)}
                                className="min-w-[160px] sm:min-w-0 shrink-0 p-2.5 sm:p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] cursor-pointer flex items-center justify-between gap-2 transition-all group"
                              >
                                <div className="min-w-0">
                                  <div className="font-space font-medium text-cine-text group-hover:text-cine-lime text-[11px] sm:text-xs truncate">
                                    {st.cinemaName}
                                  </div>
                                  <div className="text-[10px] sm:text-[10.5px] font-mono text-zinc-400 mt-0.5">
                                    {st.time} • {st.format}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="text-cine-lime font-semibold text-[11px] sm:text-xs">
                                    {st.availablePercentage}%
                                  </div>
                                  <div className="text-[9.5px] sm:text-[10px] font-mono text-zinc-500">₹{st.minPrice}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] sm:text-xs text-zinc-400 font-light">
                            Scouting preferred venues for opening slots.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3.5 sm:mt-6 pt-3 sm:pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setInspectedMovie(movie)}
                          className="py-1.5 sm:py-2.5 px-3.5 sm:px-5 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-semibold text-[10.5px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>3D Map</span>
                        </button>

                        {movieShowtimes.length > 0 && (
                          <button
                            onClick={() => setInspectedBookingOpportunity(movieShowtimes[0])}
                            className="py-1.5 sm:py-2.5 px-3 sm:px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-cine-text font-inter text-[10.5px] sm:text-xs font-medium flex items-center gap-1.5 transition-all"
                          >
                            <Ticket className="w-3.5 h-3.5 text-cine-lime" />
                            <span>Book</span>
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => toggleWatchlist(movie.id)}
                        className="py-1.5 px-2.5 sm:px-3 rounded-full text-zinc-400 hover:text-red-300 font-inter text-[11px] sm:text-xs flex items-center gap-1 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Remove Tracker</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
