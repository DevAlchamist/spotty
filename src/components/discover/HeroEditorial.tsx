'use client';

import React from 'react';
import { Movie } from '@/types';
import { useCinema } from '@/context/CinemaContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Bookmark,
  Flame,
  ChevronRight,
  Ticket,
} from 'lucide-react';

interface HeroEditorialProps {
  movie: Movie;
}

export function HeroEditorial({ movie }: HeroEditorialProps) {
  const { quickTrackMovie, setInspectedMovie, setInspectedBookingOpportunity, showtimes } = useCinema();

  const handleOpenShowtime = () => {
    const matching = showtimes.find((s) => s.movieId === movie.id);
    if (matching) {
      setInspectedBookingOpportunity(matching);
    } else {
      setInspectedMovie(movie);
    }
  };

  return (
    <section className="relative w-full rounded-2xl border border-white/[0.08] bg-cine-secondary overflow-hidden shadow-brutal mb-5 sm:mb-10 group">
      {/* Large Cinematic Editorial Film-Frame Artwork */}
      <div className="relative min-h-[255px] sm:h-[460px] md:h-[540px] w-full overflow-hidden flex flex-col justify-end">
        <img
          src={movie.backdropUrl}
          alt={movie.title}
          className="absolute inset-0 w-full h-full object-cover object-center filter brightness-90 contrast-105 transition-transform duration-1000 ease-out group-hover:scale-[1.02]"
        />

        {/* Atmospheric Editorial Magazine Vignette Gradients */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c0f] via-[#0b0c0f]/65 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0c0f]/95 via-[#0b0c0f]/65 to-transparent pointer-events-none" />

        {/* Content Container */}
        <div className="relative z-10 p-4 sm:p-8 md:p-12 flex flex-col justify-end max-w-4xl">
          {/* Top Classification Badges */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2 sm:mb-4">
            <span className="hidden sm:inline-block font-mono text-[10px] uppercase font-medium tracking-[0.15em] px-3 py-1 rounded-full bg-black/60 text-cine-lime border border-cine-lime/35 backdrop-blur-md">
              EDITORIAL FEATURE • HIGH PRIORITY RADAR
            </span>
            <StatusBadge status={movie.bookingStatus} size="sm" />
            <span className="font-mono text-[9px] sm:text-[10px] uppercase px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-black/50 text-zinc-300 border border-white/10 backdrop-blur-md">
              {movie.rating} • {movie.durationMins}m
            </span>
          </div>

          {/* Oversized Film Magazine Title */}
          <h1 className="font-editorial italic font-semibold text-2xl sm:text-5xl md:text-6xl lg:text-7xl text-cine-text tracking-tight leading-[0.98]">
            {movie.title}
          </h1>

          {/* Tagline (hidden on cramped mobile so hero stays airy) */}
          <p className="hidden sm:block mt-3 font-inter text-sm md:text-base text-zinc-300/90 max-w-2xl line-clamp-2 italic font-light leading-relaxed">
            &ldquo;{movie.tagline}&rdquo;
          </p>

          {/* Metadata Row: concise on mobile, full on desktop */}
          <div className="mt-2 sm:mt-5 flex flex-wrap items-center gap-y-1.5 gap-x-3 sm:gap-x-4 text-[10.5px] sm:text-xs font-mono text-zinc-400">
            <div className="hidden sm:block">
              <span className="text-zinc-500 uppercase">DIRECTOR:</span>{' '}
              <strong className="text-cine-text font-medium">{movie.director}</strong>
            </div>
            <span className="hidden sm:inline text-zinc-700">|</span>
            <div className="truncate max-w-[230px] sm:max-w-none">
              <span className="hidden sm:inline text-zinc-500 uppercase">PREMIER FORMATS: </span>
              <span className="text-cine-lime font-medium">{movie.formats.slice(0, 3).join(', ')}</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div className="flex items-center gap-1">
              <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cine-lime" />
              <span className="text-zinc-200 font-medium">{movie.demandScore}%</span>
            </div>
          </div>

          {/* Restrained Luxury Action Buttons */}
          <div className="mt-4 sm:mt-7 flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={handleOpenShowtime}
              className="py-2 sm:py-3 px-4 sm:px-6 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold text-[11px] sm:text-xs md:text-sm tracking-wider uppercase flex items-center gap-1.5 sm:gap-2 shadow-brutal-lime transition-all"
            >
              <Ticket className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>SHOWTIMES</span>
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              onClick={() => quickTrackMovie(movie.id)}
              className={`py-2 sm:py-3 px-3.5 sm:px-5 rounded-full font-mono text-[10.5px] sm:text-xs uppercase font-semibold tracking-wider flex items-center gap-1.5 border backdrop-blur-md transition-all ${
                movie.isWatchlisted
                  ? 'bg-cine-lime/15 text-cine-lime border-cine-lime/45'
                  : 'bg-white/[0.08] hover:bg-white/[0.14] text-cine-text border-white/15'
              }`}
            >
              <Bookmark className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${movie.isWatchlisted ? 'fill-cine-lime text-cine-lime' : ''}`} />
              <span>{movie.isWatchlisted ? '✓ TRACKED' : '+ TRACK'}</span>
            </button>

            <button
              onClick={() => setInspectedMovie(movie)}
              className="hidden sm:flex py-3 px-5 rounded-full bg-black/40 hover:bg-white/[0.1] text-zinc-300 hover:text-white font-mono text-xs uppercase tracking-widest items-center gap-1.5 border border-white/15 backdrop-blur-md transition-all"
            >
              <span>3D MAP</span>
            </button>
          </div>
        </div>

        {/* Right Corner Translucent Telemetry Pill */}
        <div className="absolute top-5 right-5 hidden md:flex flex-col items-end gap-1.5 font-mono text-[10px] text-zinc-300 rounded-2xl bg-[#0d0f14]/70 px-4 py-3 border border-white/10 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cine-lime animate-pulse" />
            <span className="text-cine-lime font-semibold tracking-wider">RADAR SCANNED</span>
          </div>
          <div>EST. OPENING: <strong className="text-white">{movie.releaseDate}</strong></div>
          <div className="text-zinc-400">{movie.totalWatchers.toLocaleString()} AGENTS TRACKING</div>
        </div>
      </div>
    </section>
  );
}
