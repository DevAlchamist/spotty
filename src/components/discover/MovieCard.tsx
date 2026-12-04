'use client';

import React from 'react';
import { Movie } from '@/types';
import { useCinema } from '@/context/CinemaContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Bookmark,
  Flame,
  Users,
  ChevronRight,
  Eye,
  Check,
} from 'lucide-react';

interface MovieCardProps {
  movie: Movie;
  variant?: 'grid' | 'compact' | 'featured';
}

export function MovieCard({ movie }: MovieCardProps) {
  const { toggleWatchlist, quickTrackMovie, setInspectedMovie, setInspectedBookingOpportunity, showtimes } = useCinema();

  const handleInspect = () => {
    setInspectedMovie(movie);
  };

  const handleQuickShowtime = (e: React.MouseEvent) => {
    e.stopPropagation();
    const movieShowtime = showtimes.find((s) => s.movieId === movie.id);
    if (movieShowtime) {
      setInspectedBookingOpportunity(movieShowtime);
    } else {
      setInspectedMovie(movie);
    }
  };

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWatchlist(movie.id);
  };

  const handleQuickTrack = (e: React.MouseEvent) => {
    e.stopPropagation();
    quickTrackMovie(movie.id);
  };

  return (
    <article
      onClick={handleInspect}
      className="group relative flex flex-row sm:flex-col gap-3 sm:gap-0 p-2.5 sm:p-0 rounded-2xl bg-[#13151b]/85 hover:bg-[#191c24] sm:hover:-translate-y-1 transition-all duration-300 cursor-pointer shadow-brutal hover:shadow-brutal-lime overflow-hidden"
    >
      {/* Prominent Tall Movie Artwork (thumbnail left on phone, full top poster on tablet/desktop) */}
      <div className="relative w-24 sm:w-full shrink-0 aspect-[2/3] rounded-xl sm:rounded-none overflow-hidden bg-zinc-950">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
          loading="lazy"
        />

        {/* Atmospheric Gradient Vignette */}
        <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-[#13151b] via-black/15 to-black/45 pointer-events-none" />

        {/* Top Status & Watchlist Button (desktop/tablet) */}
        <div className="hidden sm:flex absolute top-3 left-3 right-3 items-start justify-between gap-2 z-10">
          <StatusBadge status={movie.bookingStatus} size="sm" />

          <button
            onClick={handleToggleWatchlist}
            aria-label={movie.isWatchlisted ? 'Remove from radar' : 'Add to radar'}
            className={`p-2 rounded-full transition-all border backdrop-blur-md ${
              movie.isWatchlisted
                ? 'bg-cine-lime text-black border-cine-lime shadow-brutal-sm'
                : 'bg-black/55 hover:bg-black/80 text-white border-white/15 hover:border-white/40'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${movie.isWatchlisted ? 'fill-black' : ''}`} />
          </button>
        </div>

        {/* Format Pills Overlay (desktop/tablet) */}
        <div className="hidden sm:flex absolute bottom-3 left-3 right-3 flex-wrap gap-1 z-10">
          {movie.formats.slice(0, 3).map((fmt) => (
            <span
              key={fmt}
              className="text-[9px] font-mono tracking-wider px-2 py-0.5 rounded-full bg-black/65 text-cine-text border border-white/15 backdrop-blur-md"
            >
              {fmt}
            </span>
          ))}
          {movie.formats.length > 3 && (
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-black/55 text-zinc-400 border border-white/10">
              +{movie.formats.length - 3}
            </span>
          )}
        </div>
      </div>

      {/* Movie Intelligence Editorial Body */}
      <div className="flex-1 min-w-0 py-0.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1 sm:mb-1.5">
            <div className="sm:hidden">
              <StatusBadge status={movie.bookingStatus} size="sm" />
            </div>
            <span className="hidden sm:inline text-[10px] font-mono text-cine-muted truncate max-w-[125px]">
              {movie.languages.join(' • ')}
            </span>
            <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-mono text-cine-muted">
              <span className="px-1.5 py-0.2 rounded border border-white/10 text-zinc-400">{movie.rating}</span>
              <span>{movie.durationMins}m</span>
            </div>
          </div>

          <h3 className="font-space font-bold text-sm sm:text-base text-cine-text tracking-tight group-hover:text-cine-lime transition-colors line-clamp-1">
            {movie.title}
          </h3>

          <div className="mt-1 flex items-center justify-between text-[10.5px] sm:text-[11px] font-mono text-zinc-400 gap-2">
            <span className="sm:hidden truncate text-zinc-300">
              {movie.languages[0] || 'Hindi'} • {movie.formats.slice(0, 2).join(', ')}
            </span>
            <span className="hidden sm:inline truncate">Dir. {movie.director}</span>
            <span className="shrink-0 text-cine-lime sm:text-zinc-500 font-semibold sm:font-normal">
              <span className="sm:hidden">{movie.demandScore}%</span>
              <span className="hidden sm:inline">{movie.releaseDate}</span>
            </span>
          </div>
        </div>

        {/* Mobile Compact Action Row */}
        <div className="flex sm:hidden items-center gap-1.5 pt-1">
          <button
            onClick={handleQuickTrack}
            className={`flex-1 py-1.5 px-2.5 rounded-full font-space font-semibold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 border transition-all ${
              movie.isWatchlisted
                ? 'bg-cine-lime/15 text-cine-lime border-cine-lime/40'
                : 'bg-cine-lime text-black border-cine-lime'
            }`}
          >
            {movie.isWatchlisted ? (
              <>
                <Check className="w-3 h-3" />
                <span>TRACKED</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3 h-3" />
                <span>+ TRACK</span>
              </>
            )}
          </button>

          <button
            onClick={handleInspect}
            className="py-1.5 px-3 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono uppercase text-zinc-200 flex items-center gap-1 shrink-0"
          >
            <Eye className="w-3 h-3 text-cine-lime" />
            <span>3D MAP</span>
          </button>
        </div>

        {/* Desktop Telemetry & Luxury Action Controls */}
        <div className="hidden sm:block pt-2.5 border-t border-white/[0.06]">
          <div className="flex items-center justify-between text-[10px] font-mono mb-2.5">
            <div className="flex items-center gap-1 text-zinc-400">
              <Users className="w-3 h-3 text-cine-muted" />
              <span>{movie.totalWatchers.toLocaleString()} watching</span>
            </div>
            <div className="flex items-center gap-1">
              <Flame className="w-3 h-3 text-cine-lime" />
              <span className="text-cine-lime font-semibold">{movie.demandScore}% INTEL</span>
            </div>
          </div>

          <button
            onClick={handleQuickTrack}
            className={`w-full py-2 mb-2 rounded-xl font-space font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-all ${
              movie.isWatchlisted
                ? 'bg-cine-lime/12 text-cine-lime border-cine-lime/40 hover:bg-cine-lime/20'
                : 'bg-cine-lime hover:bg-[#d2ff61] text-black border-cine-lime shadow-brutal-sm'
            }`}
          >
            {movie.isWatchlisted ? (
              <>
                <Check className="w-3.5 h-3.5 text-cine-lime" />
                <span>✓ TRACKED ON RADAR</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" />
                <span>+ TRACK THIS MOVIE</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={handleInspect}
              className="py-1.5 px-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10px] font-mono uppercase text-cine-text flex items-center justify-center gap-1 transition-all"
            >
              <Eye className="w-3 h-3" />
              <span>RADAR INTEL</span>
            </button>

            <button
              onClick={handleQuickShowtime}
              className="py-1.5 px-2 rounded-xl bg-white/[0.06] hover:bg-cine-lime hover:text-black border border-white/[0.08] text-[10px] font-mono uppercase text-cine-text flex items-center justify-center gap-1 transition-all group/btn"
            >
              <span>SHOWTIMES</span>
              <ChevronRight className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
