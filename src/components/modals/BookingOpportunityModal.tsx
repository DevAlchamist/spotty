'use client';

import React, { useState, useEffect } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { platformAdapters } from '@/services/platformAdapters';
import { StatusBadge } from '@/components/ui/StatusBadge';
import confetti from 'canvas-confetti';
import {
  X,
  Ticket,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Lock,
  RefreshCw,
} from 'lucide-react';

interface LiveSeatCategory {
  tier: 'RECLINER' | 'PRIME' | 'CLASSIC';
  categoryName: string;
  price: number;
  availableSeats: number;
  totalSeats?: number;
  status: 'AVAILABLE' | 'FEW_LEFT' | 'SOLD_OUT';
}

interface LiveSeatEvaluation {
  status: 'EXCELLENT_MATCH' | 'GOOD_MATCH' | 'BUDGET_EXCEEDED' | 'SOLD_OUT';
  isSeatLevel: boolean;
  score: number;
  bestSeats: string[];
  tier: string;
  price: number;
  reasons: string[];
}

export function BookingOpportunityModal() {
  const { inspectedBookingOpportunity, setInspectedBookingOpportunity, getMovieById, userPreferences } = useCinema();

  const [isHandoffConfirmed, setIsHandoffConfirmed] = useState(false);
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('');
  const [isLoadingSeats, setIsLoadingSeats] = useState(false);
  const [seatError, setSeatError] = useState<string | null>(null);
  const [liveCategories, setLiveCategories] = useState<LiveSeatCategory[]>([]);
  const [liveEvaluation, setLiveEvaluation] = useState<LiveSeatEvaluation | null>(null);

  useEffect(() => {
    if (!inspectedBookingOpportunity) return;
    setIsHandoffConfirmed(false);
    setSeatError(null);
    setLiveCategories([]);
    setLiveEvaluation(null);

    let cancelled = false;
    async function fetchLiveSeats() {
      setIsLoadingSeats(true);
      try {
        const params = new URLSearchParams({
          showtimeId: inspectedBookingOpportunity!.id,
          cinemaId: inspectedBookingOpportunity!.cinemaId,
        });
        const res = await fetch(`/api/showtimes/seats?${params.toString()}`);
        const json = await res.json();
        if (!cancelled) {
          if (res.ok && json.success && json.data) {
            const cats: LiveSeatCategory[] = json.data.categories || [];
            setLiveCategories(cats);
            if (cats.length > 0) setSelectedCategoryName(cats[0].categoryName);
            if (json.data.evaluation) setLiveEvaluation(json.data.evaluation);
          } else {
            setSeatError(json.error || 'Live seat layout unavailable for this showtime.');
          }
        }
      } catch (e: any) {
        if (!cancelled) {
          setSeatError(e.message || 'Unable to query live seat inventory.');
        }
      } finally {
        if (!cancelled) setIsLoadingSeats(false);
      }
    }

    fetchLiveSeats();
    return () => {
      cancelled = true;
    };
  }, [inspectedBookingOpportunity]);

  if (!inspectedBookingOpportunity) return null;

  const movie = getMovieById(inspectedBookingOpportunity.movieId);
  if (!movie) return null;

  const adapter = platformAdapters[inspectedBookingOpportunity.platform] || platformAdapters['District'];
  const deepLink =
    inspectedBookingOpportunity.deepLinkUrl ||
    adapter.generateDeepLink({
      movieId: movie.id,
      movieTitle: movie.title,
      cinemaId: inspectedBookingOpportunity.cinemaId,
      cinemaName: inspectedBookingOpportunity.cinemaName,
      showtimeId: inspectedBookingOpportunity.id,
      date: inspectedBookingOpportunity.date,
      format: inspectedBookingOpportunity.format,
    });

  const cachedMatch = inspectedBookingOpportunity.bestSeatMatch;
  const activeScore = liveEvaluation?.score ?? cachedMatch?.score;
  const activeSeats = liveEvaluation?.bestSeats ?? cachedMatch?.seatIds ?? [];
  const activeTier = liveEvaluation?.tier ?? cachedMatch?.tier ?? 'PRIME';
  const selectedCatObj = liveCategories.find((c) => c.categoryName === selectedCategoryName);
  const activePrice =
    selectedCatObj?.price ?? liveEvaluation?.price ?? cachedMatch?.pricePerSeat ?? inspectedBookingOpportunity.minPrice;
  const activeExplanation =
    liveEvaluation?.reasons?.join(' • ') ?? cachedMatch?.explanation ?? 'Verified live screening on District MCP.';

  const handleOpenBooking = () => {
    setIsHandoffConfirmed(true);
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#C6FF3D', '#9275FF', '#ffffff'],
      });
    } catch {}
  };

  const handleFinalRedirect = () => {
    window.open(deepLink, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="rounded-2xl bg-[#12141b]/95 border border-white/[0.1] w-full max-w-2xl shadow-brutal relative my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={() => {
            setInspectedBookingOpportunity(null);
            setIsHandoffConfirmed(false);
          }}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/60 hover:bg-black/90 text-zinc-400 hover:text-white border border-white/10 transition-colors backdrop-blur-md"
          aria-label="Close Opportunity Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header with Movie Backdrop */}
        <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-zinc-900 border-b border-cine-border">
          <img
            src={movie.backdropUrl || movie.posterUrl}
            alt={movie.title}
            className="w-full h-full object-cover filter brightness-75 contrast-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-cine-card via-cine-card/60 to-transparent" />

          <div className="absolute bottom-4 left-5 right-12 z-10">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-mono text-[9px] uppercase px-2 py-0.5 bg-black/90 text-cine-lime border border-cine-lime/40 font-bold">
                LIVE SEAT INTELLIGENCE
              </span>
              <StatusBadge status={inspectedBookingOpportunity.bookingStatus} size="sm" />
            </div>
            <h2 className="font-space font-black text-2xl sm:text-3xl text-cine-text uppercase tracking-tight line-clamp-1">
              {movie.title}
            </h2>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-5 font-mono">
          {!isHandoffConfirmed ? (
            <>
              {/* Core Showtime Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 bg-cine-secondary border border-cine-border text-xs">
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">AUDITORIUM / VENUE:</span>
                  <strong className="text-cine-text line-clamp-2">{inspectedBookingOpportunity.cinemaName}</strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">DATE & SLOT:</span>
                  <strong className="text-cine-lime">
                    {inspectedBookingOpportunity.date} • {inspectedBookingOpportunity.time}
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">FORMAT:</span>
                  <strong className="text-white">{inspectedBookingOpportunity.format}</strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">TICKETING PLATFORM:</span>
                  <span className="px-1.5 py-0.5 bg-cine-card border border-cine-border text-zinc-300 font-bold text-[10px]">
                    {inspectedBookingOpportunity.platform}
                  </span>
                </div>
              </div>

              {/* Best Seat Matches Section */}
              {(activeScore !== undefined || isLoadingSeats) && (
                <div className="border border-cine-lime/40 bg-[#16200e] p-4 relative shadow-sm">
                  <div className="flex items-center justify-between border-b border-cine-lime/30 pb-2 mb-3">
                    <div className="flex items-center gap-1.5">
                      {isLoadingSeats ? (
                        <RefreshCw className="w-4 h-4 text-cine-lime animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-cine-lime" />
                      )}
                      <span className="font-space font-black text-sm uppercase text-cine-lime">
                        {isLoadingSeats
                          ? 'QUERYING LIVE DISTRICT SEAT MAP...'
                          : `LIVE SEAT MATCH: ${activeScore}% MATCH`}
                      </span>
                    </div>
                    <span className="font-bold text-cine-text text-sm">
                      ₹{activePrice} / ticket
                    </span>
                  </div>

                  {!isLoadingSeats && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs mb-3">
                        <div>
                          <span className="text-zinc-400 text-[10px] block">RECOMMENDED SEATS:</span>
                          <strong className="text-white text-base tracking-wider font-mono">
                            {activeSeats.length > 0 ? activeSeats.join(', ') : 'Available in selected tier'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-zinc-400 text-[10px] block">CATEGORY / TIER:</span>
                          <strong className="text-cine-lime uppercase">{activeTier}</strong>
                        </div>
                        <div>
                          <span className="text-zinc-400 text-[10px] block">TOTAL FOR {userPreferences.seatCount} SEATS:</span>
                          <strong className="text-cine-text text-base">
                            ₹{activePrice * userPreferences.seatCount}
                          </strong>
                        </div>
                      </div>

                      <p className="text-[11px] text-zinc-300 font-inter leading-relaxed">
                        {activeExplanation}
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Live Seat Categories Breakdown from District MCP */}
              <div>
                <h4 className="font-space font-bold text-xs uppercase text-zinc-400 tracking-wider mb-2">
                  LIVE SEAT CATEGORIES & REAL-TIME INVENTORY
                </h4>

                {isLoadingSeats ? (
                  <div className="p-4 bg-cine-secondary border border-cine-border text-xs text-zinc-400 flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-cine-lime" />
                    <span>Fetching live seat categories and prices from District...</span>
                  </div>
                ) : seatError ? (
                  <div className="p-4 bg-cine-secondary border border-amber-800/70 text-xs text-amber-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{seatError} You can still inspect live seats directly on District.</span>
                  </div>
                ) : liveCategories.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    {liveCategories.map((cat) => (
                      <button
                        key={cat.categoryName}
                        onClick={() => setSelectedCategoryName(cat.categoryName)}
                        className={`p-3 text-left border transition-all ${
                          selectedCategoryName === cat.categoryName
                            ? 'bg-[#1e2a14] border-cine-lime text-cine-text shadow-sm'
                            : 'bg-cine-secondary border-cine-border text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-xs">
                          <span className={selectedCategoryName === cat.categoryName ? 'text-cine-lime' : ''}>
                            {cat.categoryName}
                          </span>
                          <span>₹{cat.price}</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 mt-1">{cat.tier} TIER</div>
                        <div className="text-[10px] text-cine-lime mt-1 font-semibold">
                          {cat.availableSeats} {cat.totalSeats ? `/ ${cat.totalSeats}` : ''} seats left
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 bg-cine-secondary border border-cine-border text-xs text-zinc-400">
                    Price range: ₹{inspectedBookingOpportunity.minPrice}–₹{inspectedBookingOpportunity.maxPrice}. Open District portal for exact seat chart.
                  </div>
                )}
              </div>

              {/* Action Button: OPEN BOOKING */}
              <div className="pt-3 border-t border-cine-border space-y-2">
                <button
                  onClick={handleOpenBooking}
                  className="w-full py-3.5 px-6 bg-cine-lime hover:bg-[#b0f525] text-black font-space font-black text-base tracking-wider uppercase flex items-center justify-center gap-2 border border-black shadow-brutal transition-transform active:translate-x-0.5 active:translate-y-0.5"
                >
                  <Ticket className="w-5 h-5" />
                  <span>OPEN BOOKING ON {inspectedBookingOpportunity.platform.toUpperCase()}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <p className="text-center text-[10px] text-zinc-500">
                  Direct official provider deep link. All payments and seat locks process on {inspectedBookingOpportunity.platform}.
                </p>
              </div>
            </>
          ) : (
            <div className="p-4 sm:p-6 bg-cine-secondary border border-cine-border space-y-5 animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-cine-lime text-black flex items-center justify-center border border-black shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-space font-black text-lg text-cine-text uppercase">
                    OFFICIAL PROVIDER HANDOFF CONFIRMATION
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Preparing direct deep-link into {inspectedBookingOpportunity.platform}.
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-cine-card border border-cine-border space-y-2 text-xs">
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Selected Screen:</span>
                  <strong className="text-cine-text">{inspectedBookingOpportunity.cinemaName}</strong>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Showtime Slot:</span>
                  <strong className="text-cine-lime">
                    {inspectedBookingOpportunity.date} • {inspectedBookingOpportunity.time} ({inspectedBookingOpportunity.format})
                  </strong>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Target Seats:</span>
                  <strong className="text-white">{activeSeats.length > 0 ? activeSeats.join(', ') : 'Best Available'}</strong>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Estimated Total:</span>
                  <strong className="text-cine-lime">
                    ₹{activePrice * userPreferences.seatCount}
                  </strong>
                </div>
              </div>

              <div className="p-3 bg-black/60 border border-zinc-800 text-[11px] font-inter text-zinc-400 flex items-start gap-2">
                <Lock className="w-4 h-4 text-cine-lime shrink-0 mt-0.5" />
                <p>
                  Spotty never asks for your ticketing password or processes unauthorized payments. You confirm seats and pay securely on {inspectedBookingOpportunity.platform}.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setIsHandoffConfirmed(false)}
                  className="w-1/3 py-3 border border-cine-border bg-cine-card hover:bg-zinc-800 text-zinc-300 font-mono text-xs uppercase"
                >
                  BACK
                </button>

                <button
                  onClick={handleFinalRedirect}
                  className="w-2/3 py-3 px-4 bg-cine-lime hover:bg-[#b0f525] text-black font-space font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 border border-black shadow-brutal"
                >
                  <span>LAUNCH OFFICIAL PORTAL</span>
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
