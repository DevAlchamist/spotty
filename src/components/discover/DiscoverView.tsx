'use client';

import React, { useState, useMemo } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { HeroEditorial } from './HeroEditorial';
import { MovieCard } from './MovieCard';
import { MovieFormat } from '@/types';
import {
  Sparkles,
  Bookmark,
  TrendingUp,
  Layers,
  ChevronRight,
  AlertCircle,
  Search,
  RefreshCw,
} from 'lucide-react';

export function DiscoverView() {
  const {
    movies,
    watchlistMovies,
    searchQuery,
    setSearchQuery,
    searchLiveMovies,
    isSearchingLive,
    syncFromLiveProviders,
    isSyncingLive,
    userProfile,
    setActiveTab,
  } = useCinema();

  const [selectedFormat, setSelectedFormat] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'demand' | 'release' | 'watchers'>('demand');

  const heroMovie = useMemo(() => {
    return movies.find((m) => m.isFeaturedHero) || movies[0];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    return movies
      .filter((movie) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = movie.title.toLowerCase().includes(q);
          const matchDirector = movie.director.toLowerCase().includes(q);
          const matchFormat = movie.formats.some((f) => f.toLowerCase().includes(q));
          const matchCast = movie.cast.some((c) => c.toLowerCase().includes(q));
          if (!matchTitle && !matchDirector && !matchFormat && !matchCast) return false;
        }
        if (selectedFormat !== 'ALL') {
          if (!movie.formats.includes(selectedFormat as MovieFormat)) return false;
        }
        if (selectedStatus !== 'ALL') {
          if (movie.bookingStatus !== selectedStatus) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'demand') return b.demandScore - a.demandScore;
        if (sortBy === 'watchers') return b.totalWatchers - a.totalWatchers;
        return new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime();
      });
  }, [movies, searchQuery, selectedFormat, selectedStatus, sortBy]);

  const recentlyOpenedMovies = useMemo(() => {
    return movies.filter((m) => m.bookingStatus === 'BOOKING_OPEN' || m.bookingStatus === 'PRE_BOOKING');
  }, [movies]);

  const formats: string[] = ['ALL', 'IMAX 70mm', 'IMAX Laser', 'Dolby Cinema', '4DX', 'RealD 3D'];
  const statuses: { label: string; value: string }[] = [
    { label: 'All Statuses', value: 'ALL' },
    { label: 'Booking Open', value: 'BOOKING_OPEN' },
    { label: 'Pre-Booking', value: 'PRE_BOOKING' },
    { label: 'Few Seats', value: 'FEW_SEATS' },
    { label: 'Monitoring Radar', value: 'MONITORING' },
    { label: 'Coming Soon', value: 'COMING_SOON' },
  ];

  return (
    <div className="space-y-5 sm:space-y-9 pb-14">
      {/* 1. Live District Search & Sync Bar */}
      <section className="rounded-2xl bg-white/[0.025] backdrop-blur-xl p-3 sm:p-4 shadow-brutal flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchQuery.trim().length >= 2) searchLiveMovies(searchQuery);
          }}
          className="flex-1 flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search movies in ${userProfile.location.city}...`}
              className="w-full rounded-full bg-black/40 border border-white/[0.09] focus:border-cine-lime/55 focus:outline-none pl-9 sm:pl-10 pr-4 py-2 text-xs font-mono text-cine-text transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={isSearchingLive || searchQuery.trim().length < 2}
            className="px-3.5 sm:px-5 py-2 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold text-[11px] sm:text-xs uppercase tracking-wider disabled:opacity-50 shrink-0 transition-all"
          >
            <span className="sm:hidden">{isSearchingLive ? '...' : 'SEARCH'}</span>
            <span className="hidden sm:inline">{isSearchingLive ? 'SEARCHING...' : 'SEARCH DISTRICT'}</span>
          </button>
        </form>

        <button
          onClick={() => syncFromLiveProviders(userProfile.location.city, userProfile.location.lat, userProfile.location.lng)}
          disabled={isSyncingLive}
          className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-cine-lime/45 text-cine-lime font-mono text-[11px] sm:text-xs uppercase font-medium flex items-center justify-center gap-2 shrink-0 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncingLive ? 'animate-spin' : ''}`} />
          <span>{isSyncingLive ? 'SYNCING...' : `REFRESH ${userProfile.location.city.toUpperCase()}`}</span>
        </button>
      </section>

      {/* 2. Large Editorial Hero Section */}
      {!searchQuery && heroMovie && <HeroEditorial movie={heroMovie} />}

      {/* 2b. Quick-Access Watchlist Shelf (horizontal snap strip on phone, 6-col grid on desktop) */}
      {watchlistMovies.length > 0 && !searchQuery && (
        <section className="rounded-2xl bg-white/[0.02] border border-white/[0.07] p-3.5 sm:p-5 shadow-brutal">
          <div className="flex items-center justify-between mb-3 sm:mb-4 border-b border-white/[0.06] pb-2.5 sm:pb-3">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-cine-lime" />
              <h2 className="font-space font-semibold text-xs sm:text-sm uppercase tracking-wider text-cine-text">
                WATCHLIST ({watchlistMovies.length})
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('watchlist')}
              className="text-[11px] sm:text-xs font-mono text-cine-lime hover:underline flex items-center gap-1 font-medium"
            >
              <span>MANAGE</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex overflow-x-auto no-scrollbar snap-x gap-2.5 sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-3.5">
            {watchlistMovies.map((movie) => (
              <div
                key={movie.id}
                onClick={() => setActiveTab('watchlist')}
                className="w-28 sm:w-auto shrink-0 snap-start group relative cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.02] hover:border-cine-lime/45 transition-all overflow-hidden"
              >
                <div className="aspect-[3/4] w-full overflow-hidden">
                  <img
                    src={movie.posterUrl}
                    alt={movie.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-2 sm:p-2.5">
                  <h4 className="font-space font-semibold text-[11px] sm:text-xs truncate text-cine-text group-hover:text-cine-lime">
                    {movie.title}
                  </h4>
                  <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-zinc-400">
                    <span className="text-cine-lime font-medium">
                      {movie.bookingStatus === 'BOOKING_OPEN' ? 'OPEN' : movie.bookingStatus.replace('_', ' ')}
                    </span>
                    <span>{movie.demandScore}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Global Filters & Sorting Bar (1-line horizontal scroll on phone) */}
      <section className="rounded-2xl bg-white/[0.025] p-3 sm:p-4 shadow-brutal">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5 sm:pb-0">
            <span className="text-[10px] font-mono text-cine-muted uppercase mr-1 flex items-center gap-1 font-medium shrink-0">
              <Layers className="w-3 h-3 text-cine-lime" /> FORMAT:
            </span>
            {formats.map((fmt) => (
              <button
                key={fmt}
                onClick={() => setSelectedFormat(fmt)}
                className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-mono whitespace-nowrap shrink-0 transition-all border ${
                  selectedFormat === fmt
                    ? 'bg-cine-lime text-black border-cine-lime font-semibold'
                    : 'bg-white/[0.03] text-cine-muted border-white/[0.08] hover:text-white hover:border-white/20'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
              <span className="text-[9.5px] font-mono text-cine-muted uppercase font-medium hidden sm:inline">STATUS:</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full sm:w-auto rounded-full bg-black/50 border border-white/10 text-cine-text text-[11px] sm:text-xs font-mono px-3 py-1.5 focus:outline-none focus:border-cine-lime/50"
              >
                {statuses.map((s) => (
                  <option key={s.value} value={s.value} className="bg-[#121318]">
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
              <span className="text-[9.5px] font-mono text-cine-muted uppercase font-medium hidden sm:inline">SORT:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full sm:w-auto rounded-full bg-black/50 border border-white/10 text-cine-text text-[11px] sm:text-xs font-mono px-3 py-1.5 focus:outline-none focus:border-cine-lime/50"
              >
                <option value="demand" className="bg-[#121318]">Demand Score</option>
                <option value="watchers" className="bg-[#121318]">Most Tracked</option>
                <option value="release" className="bg-[#121318]">Release Window</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Filtered / Search Results Grid */}
      <section>
        <div className="flex items-center justify-between mb-3.5 sm:mb-5 border-b border-white/[0.06] pb-2.5 sm:pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cine-lime shrink-0" />
            <h2 className="font-space font-bold text-sm sm:text-lg uppercase tracking-tight text-cine-text truncate">
              {searchQuery ? `RESULTS FOR "${searchQuery}"` : 'ALL ACTIVE RELEASES'}
            </h2>
          </div>
          <span className="font-mono text-[10.5px] sm:text-xs text-cine-muted shrink-0">
            <strong className="text-cine-lime">{filteredMovies.length}</strong> TITLES
          </span>
        </div>

        {filteredMovies.length === 0 ? (
          <div className="p-8 sm:p-14 text-center rounded-2xl border border-white/[0.07] bg-white/[0.02] space-y-3">
            <AlertCircle className="w-8 h-8 text-cine-warning mx-auto mb-2" />
            <h3 className="font-space font-bold text-base text-cine-text">
              {searchQuery ? `NO LOCAL MATCHES FOR "${searchQuery.toUpperCase()}"` : 'NO LIVE MOVIES LOADED YET'}
            </h3>
            <p className="font-mono text-xs text-cine-muted mt-1 max-w-md mx-auto">
              {searchQuery
                ? 'Query the live District Partner MCP catalog directly to fetch this title and its local showtimes.'
                : `Fetch live movies currently playing or opening soon in ${userProfile.location.city} from District MCP.`}
            </p>
            <button
              onClick={() =>
                searchQuery.trim().length >= 2
                  ? searchLiveMovies(searchQuery)
                  : syncFromLiveProviders(userProfile.location.city, userProfile.location.lat, userProfile.location.lng)
              }
              disabled={isSearchingLive || isSyncingLive}
              className="mt-2 px-6 py-2.5 rounded-full bg-cine-lime text-black font-space font-bold text-xs uppercase shadow-brutal-sm hover:bg-white transition-colors"
            >
              {searchQuery.trim().length >= 2
                ? isSearchingLive
                  ? 'QUERYING DISTRICT MCP...'
                  : `SEARCH "${searchQuery.toUpperCase()}" LIVE ON DISTRICT`
                : isSyncingLive
                ? 'FETCHING LIVE MOVIES...'
                : 'FETCH LIVE MOVIES FROM DISTRICT'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {filteredMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Editorial Spotlight: Recently Unlocked Booking Openings */}
      {!searchQuery && recentlyOpenedMovies.length > 0 && (
        <section className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-white/[0.06]">
          <div className="flex items-center justify-between mb-3.5 sm:mb-5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cine-lime shrink-0" />
              <h2 className="font-space font-bold text-base sm:text-xl uppercase tracking-tight text-cine-text">
                BOOKING NOW OPEN
              </h2>
            </div>
            <span className="font-mono text-[10px] sm:text-xs text-cine-lime font-medium">
              ● LIVE DOORS
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {recentlyOpenedMovies.slice(0, 4).map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
