'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { ChevronRight, Clock, Radio, Eye } from 'lucide-react';

export function RightActivityPanel() {
  const {
    alerts,
    showtimes,
    setInspectedBookingOpportunity,
    setInspectedMovie,
    movies,
    lastScoutTime,
  } = useCinema();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const recentFeed = alerts.slice(0, 5);

  const handleInspectAlert = (alert: (typeof alerts)[0]) => {
    const matchingShowtime = showtimes.find((s) => s.movieId === alert.movieId);
    if (matchingShowtime) {
      setInspectedBookingOpportunity(matchingShowtime);
    } else {
      const parentMovie = movies.find((m) => m.id === alert.movieId);
      if (parentMovie) setInspectedMovie(parentMovie);
    }
  };

  return (
    <aside
      className={`hidden xl:flex flex-col border-l border-white/[0.05] bg-[#0d0e12]/90 backdrop-blur-2xl transition-all duration-300 select-none ${
        isCollapsed ? 'w-14' : 'w-80'
      }`}
    >
      {/* Clean Header */}
      <div className="px-5 py-4 border-b border-white/[0.05] flex items-center justify-between">
        <div className={`flex items-center gap-2.5 ${isCollapsed ? 'hidden' : 'flex'}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-cine-lime animate-pulse" />
          <h3 className="font-space font-semibold text-xs tracking-widest text-zinc-200 uppercase">
            Live Radar Feed
          </h3>
        </div>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors"
          title={isCollapsed ? 'Expand Live Feed' : 'Collapse Live Feed'}
        >
          {isCollapsed ? <Radio className="w-4 h-4 text-cine-lime animate-pulse" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {!isCollapsed && (
        <>
          <div className="px-5 py-2.5 border-b border-white/[0.04] text-[10px] font-mono flex items-center justify-between text-zinc-500">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-cine-lime/80" />
              30s poll cycle
            </span>
            <span className="text-cine-lime/90">Stream Online</span>
          </div>

          {/* Open Editorial Activity List (no heavy boxes) */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] px-4">
            {recentFeed.length === 0 ? (
              <div className="py-10 px-2 text-center font-inter text-xs text-zinc-500 leading-relaxed">
                No live alerts yet. Track any movie on Discover to begin District MCP seat monitoring.
              </div>
            ) : (
              recentFeed.map((item) => (
                <div
                  key={item.id}
                  className="py-4 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-mono text-cine-lime/90 tracking-wide">
                      {item.type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">{item.timestamp}</span>
                  </div>

                  <h4 className="font-space font-semibold text-sm text-cine-text leading-snug group-hover:text-cine-lime transition-colors">
                    {item.title}
                  </h4>

                  <p className="text-xs text-zinc-400 font-inter mt-1 leading-relaxed line-clamp-2 font-light">
                    {item.description}
                  </p>

                  {item.matchedSeats.length > 0 && item.matchedSeats[0] !== 'TBD' && (
                    <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-zinc-400">
                        Seats: <strong className="text-zinc-200">{item.matchedSeats.join(', ')}</strong>
                      </span>
                      <span className="text-cine-lime font-medium">₹{item.ticketPrice}</span>
                    </div>
                  )}

                  <button
                    onClick={() => handleInspectAlert(item)}
                    className="mt-3 w-full py-2 px-3 rounded-lg bg-white/[0.04] hover:bg-cine-lime hover:text-black text-[11px] font-inter font-medium text-zinc-200 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect Opportunity</span>
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="px-5 py-4 border-t border-white/[0.05] font-mono text-[10px] text-zinc-500 space-y-1.5">
            <div className="flex items-center justify-between">
              <span>District MCP</span>
              <span className="text-cine-lime">Connected</span>
            </div>
            <div className="w-full rounded-full bg-white/[0.05] h-1 overflow-hidden">
              <div className="bg-cine-lime/80 h-full w-full" />
            </div>
            <div className="flex items-center justify-between text-[9px] pt-0.5">
              <span>Last Scout</span>
              <span className="truncate max-w-[140px]">{lastScoutTime}</span>
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
