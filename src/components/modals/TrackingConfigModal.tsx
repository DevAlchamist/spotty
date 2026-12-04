'use client';

import React, { useState, useEffect } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { MovieFormat, SeatTier, SeatZone, RowZone } from '@/types';
import {
  X,
  Bookmark,
  Check,
  Building2,
  Armchair,
  Sparkles,
  Sliders,
  DollarSign,
  Radio,
  Clock,
  Layers,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function TrackingConfigModal() {
  const {
    trackingTargetMovie,
    setTrackingTargetMovie,
    saveTrackingConfig,
    userPreferences,
    cinemas,
  } = useCinema();

  const [selectedCinemas, setSelectedCinemas] = useState<string[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<MovieFormat[]>([]);
  const [selectedTier, setSelectedTier] = useState<SeatTier>('PRIME');
  const [maxBudget, setMaxBudget] = useState(450);
  const [ticketCount, setTicketCount] = useState(2);
  const [isSuccessConfirmed, setIsSuccessConfirmed] = useState(false);

  useEffect(() => {
    if (trackingTargetMovie) {
      setSelectedCinemas(userPreferences.preferredCinemaIds);
      setSelectedFormats(trackingTargetMovie.formats.slice(0, 2));
      setMaxBudget(userPreferences.maxTicketPrice);
      setTicketCount(userPreferences.seatCount);
      setIsSuccessConfirmed(false);
    }
  }, [trackingTargetMovie, userPreferences]);

  if (!trackingTargetMovie) return null;

  const handleToggleCinema = (id: string) => {
    if (selectedCinemas.includes(id)) {
      if (selectedCinemas.length === 1) return;
      setSelectedCinemas(selectedCinemas.filter((c) => c !== id));
    } else {
      setSelectedCinemas([...selectedCinemas, id]);
    }
  };

  const handleToggleFormat = (fmt: MovieFormat) => {
    if (selectedFormats.includes(fmt)) {
      if (selectedFormats.length === 1) return;
      setSelectedFormats(selectedFormats.filter((f) => f !== fmt));
    } else {
      setSelectedFormats([...selectedFormats, fmt]);
    }
  };

  const handleConfirmTracking = (e: React.FormEvent) => {
    e.preventDefault();
    saveTrackingConfig(trackingTargetMovie.id, {
      movieId: trackingTargetMovie.id,
      isCustomized: true,
      preferredCinemaIds: selectedCinemas,
      preferredFormats: selectedFormats,
      seatCategory: selectedTier,
      maxBudget,
      ticketCount,
      mandatoryAdjacent: true,
      monitoringHealth: 'ACTIVE',
      lastChecked: 'Just now (Active)',
      nextScheduledCheck: 'In 30 mins',
      checkHistory: [
        { timestamp: 'Just now', note: 'Tracking configuration initialized', status: 'ok' },
      ],
    });

    setIsSuccessConfirmed(true);
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#C6FF3D', '#9275FF', '#ffffff'],
      });
    } catch {}

    setTimeout(() => {
      setTrackingTargetMovie(null);
      setIsSuccessConfirmed(false);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto font-inter select-none">
      <div className="rounded-2xl bg-[#12141b]/95 border border-white/[0.1] w-full max-w-lg shadow-brutal relative my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={() => setTrackingTargetMovie(null)}
          className="absolute top-4 right-4 z-10 text-zinc-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="p-5 border-b border-white/[0.07] bg-white/[0.02] flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-cine-lime text-black flex items-center justify-center font-black text-xs shadow-sm">
            <Bookmark className="w-4 h-4 fill-black" />
          </div>
          <div>
            <h3 className="font-space font-black text-base uppercase text-cine-text">
              CONFIGURE TRACKING RADAR
            </h3>
            <p className="font-mono text-[10px] text-zinc-400 truncate max-w-xs">
              {trackingTargetMovie.title}
            </p>
          </div>
        </div>

        {/* Modal Form */}
        {!isSuccessConfirmed ? (
          <form onSubmit={handleConfirmTracking} className="p-5 sm:p-6 space-y-4 font-mono text-xs">
            <div className="p-2.5 bg-black/50 border border-cine-border text-[11px] font-inter text-zinc-300">
              You can override your general preferences for this movie (e.g. choose IMAX Laser only or increase budget threshold).
            </div>

            {/* Target Formats */}
            <div>
              <label className="block uppercase text-[10px] text-zinc-400 mb-1.5">
                Target Formats for this release
              </label>
              <div className="flex flex-wrap gap-1.5">
                {trackingTargetMovie.formats.map((fmt) => (
                  <button
                    type="button"
                    key={fmt}
                    onClick={() => handleToggleFormat(fmt)}
                    className={`px-2.5 py-1 text-[11px] border transition-all ${
                      selectedFormats.includes(fmt)
                        ? 'bg-cine-lime text-black border-black font-bold'
                        : 'bg-cine-secondary text-zinc-400 border-cine-border'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Cinemas */}
            <div>
              <label className="block uppercase text-[10px] text-zinc-400 mb-1.5">
                Select Auditoriums to Monitor
              </label>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {cinemas.map((cinema) => {
                  const cid = cinema.cinemaId || cinema.id;
                  const isChecked = selectedCinemas.includes(cid);
                  return (
                    <button
                      type="button"
                      key={cinema.id}
                      onClick={() => handleToggleCinema(cid)}
                      className={`w-full p-2 text-left border flex items-center justify-between text-[11px] ${
                        isChecked
                          ? 'bg-[#182310] border-cine-lime text-cine-text'
                          : 'bg-cine-secondary border-cine-border text-zinc-400'
                      }`}
                    >
                      <span className="truncate">{cinema.name}</span>
                      {isChecked && <Check className="w-3.5 h-3.5 text-cine-lime shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Budget & Ticket Quantity */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-cine-border/60">
              <div>
                <label className="block uppercase text-[10px] text-zinc-400 mb-1">
                  Budget Limit: <strong className="text-cine-lime">₹{maxBudget}</strong>
                </label>
                <input
                  type="range"
                  min="250"
                  max="1000"
                  step="50"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                  className="w-full accent-[#C6FF3D]"
                />
              </div>

              <div>
                <label className="block uppercase text-[10px] text-zinc-400 mb-1">
                  Adjacent Seats: <strong className="text-white">{ticketCount}</strong>
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      type="button"
                      key={n}
                      onClick={() => setTicketCount(n)}
                      className={`py-1 text-center border font-bold ${
                        ticketCount === n
                          ? 'bg-cine-lime text-black border-black'
                          : 'bg-cine-secondary text-zinc-400 border-cine-border'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Confirmation CTA */}
            <div className="pt-3 border-t border-cine-border flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setTrackingTargetMovie(null)}
                className="px-3.5 py-2 text-zinc-400 hover:text-white uppercase"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-cine-lime hover:bg-[#b0f525] text-black font-space font-bold uppercase tracking-wider border border-black shadow-brutal"
              >
                START MONITORING MOVIE
              </button>
            </div>
          </form>
        ) : (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 bg-cine-lime text-black flex items-center justify-center mx-auto border border-black shadow-brutal animate-bounce">
              <Check className="w-7 h-7" />
            </div>
            <h3 className="font-space font-black text-xl uppercase text-cine-text">
              YOU&apos;RE NOW TRACKING THIS MOVIE
            </h3>
            <p className="font-mono text-xs text-zinc-300">
              Spotty backend scouts have scheduled recurring checks across connected booking platforms.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
