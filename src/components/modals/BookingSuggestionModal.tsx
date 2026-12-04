'use client';

import React, { useState, useEffect } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { GOLDEN_BOOKING_SUGGESTION } from '@/lib/mockData';
import {
  X,
  Sparkles,
  Ticket,
  Building2,
  Calendar,
  Clock,
  Armchair,
  Check,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Layers,
  ChevronRight,
  ArrowRight,
  DollarSign,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function BookingSuggestionModal() {
  const {
    appViewMode,
    isSuggestionModalOpen,
    setIsSuggestionModalOpen,
    goldenSuggestion,
    setIsHandoffModalOpen,
    setSelectedHandoffOpportunity,
    runQuickScout,
  } = useCinema();

  const activeBase = appViewMode === 'landing' ? GOLDEN_BOOKING_SUGGESTION : goldenSuggestion;

  const [activeTab, setActiveTab] = useState<'primary' | 'alternatives'>('primary');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasSeatsDisappearedNotice, setHasSeatsDisappearedNotice] = useState(false);
  const [currentSelectedOpportunity, setCurrentSelectedOpportunity] = useState(activeBase);

  useEffect(() => {
    setCurrentSelectedOpportunity(activeBase);
  }, [activeBase]);

  if (!isSuggestionModalOpen || !currentSelectedOpportunity || !activeBase) return null;

  const handleOpenBooking = () => {
    setSelectedHandoffOpportunity(currentSelectedOpportunity);
    setIsSuggestionModalOpen(false);
    setIsHandoffModalOpen(true);
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#C6FF3D', '#9275FF', '#ffffff'],
      });
    } catch {}
  };

  const handleRefreshAvailability = async () => {
    setIsRefreshing(true);
    setHasSeatsDisappearedNotice(false);
    if (appViewMode !== 'landing') {
      await runQuickScout();
    }
    setIsRefreshing(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto select-none font-inter">
      <div className="rounded-2xl bg-[#12141b]/95 border border-white/[0.1] w-full max-w-2xl shadow-brutal relative my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={() => setIsSuggestionModalOpen(false)}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/60 hover:bg-black/90 text-zinc-400 hover:text-white border border-white/10 transition-colors"
          aria-label="Close Suggestion"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Golden Match Header Bar */}
        <div className="p-4 sm:p-5 border-b border-white/[0.08] bg-gradient-to-r from-emerald-950/60 via-[#14171f] to-[#12141b] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cine-lime animate-pulse" />
            <span className="font-space font-bold text-xs sm:text-sm tracking-wider uppercase text-cine-lime">
              MATCH FOUND • DEDICATED BOOKING SUGGESTION
            </span>
          </div>

          <div className="flex items-center gap-2 mr-8">
            <span className="font-mono text-[10px] text-zinc-400 hidden sm:inline">
              {currentSelectedOpportunity.verifiedAt}
            </span>
            <button
              onClick={handleRefreshAvailability}
              disabled={isRefreshing}
              title="Verify dynamic seat availability"
              className="p-1.5 bg-cine-secondary hover:bg-zinc-800 text-zinc-300 border border-cine-border text-[10px] font-mono flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-cine-lime' : ''}`} />
              <span className="hidden sm:inline">VERIFY</span>
            </button>
          </div>
        </div>

        {/* Seats Disappeared / Updated Alert Banner (Section 10 edge case) */}
        {hasSeatsDisappearedNotice && (
          <div className="p-3 bg-amber-950/80 border-b border-amber-700 text-xs font-mono text-amber-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-cine-warning shrink-0" />
              <span>Row G: 12-13 were held by another user. Shifted to Row G: 14-15 (Identical prime score).</span>
            </div>
            <button
              onClick={() => setHasSeatsDisappearedNotice(false)}
              className="text-white underline text-[11px] font-bold shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Tab Toggle: Primary Best Match vs Compare Alternatives */}
        <div className="px-5 pt-3 bg-cine-secondary/60 border-b border-cine-border flex items-center gap-2 font-mono text-xs">
          <button
            onClick={() => setActiveTab('primary')}
            className={`py-2 px-3 border-b-2 font-bold uppercase transition-all ${
              activeTab === 'primary'
                ? 'border-cine-lime text-cine-lime bg-cine-card'
                : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            #1 Best Match ({currentSelectedOpportunity.matchScore}/100)
          </button>
          <button
            onClick={() => setActiveTab('alternatives')}
            className={`py-2 px-3 border-b-2 font-bold uppercase transition-all ${
              activeTab === 'alternatives'
                ? 'border-cine-lime text-cine-lime bg-cine-card'
                : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            Compare 2 Alternatives
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {activeTab === 'primary' ? (
            <>
              {/* Primary Match Card (Exact Layout from Prompt Section 11) */}
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                {/* Poster */}
                <div className="w-24 sm:w-28 aspect-[2/3] bg-zinc-900 border border-cine-border overflow-hidden shrink-0 shadow-sm">
                  <img
                    src={currentSelectedOpportunity.moviePoster}
                    alt={currentSelectedOpportunity.movieTitle}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Details */}
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-space font-black text-xl sm:text-2xl text-cine-text uppercase tracking-tight">
                      {currentSelectedOpportunity.movieTitle}
                    </h2>
                    {/* Score Badge */}
                    <div className="px-2.5 py-1 bg-cine-lime text-black font-space font-black text-xs sm:text-sm border border-black shadow-sm">
                      {currentSelectedOpportunity.matchScore}/100 PREFERENCE MATCH
                    </div>
                  </div>

                  <div className="text-xs font-mono text-zinc-400">
                    <span className="text-white font-bold">{currentSelectedOpportunity.format}</span>
                    <span className="mx-2">•</span>
                    <span>Provider: <strong className="text-cine-lime">{currentSelectedOpportunity.platform}</strong></span>
                  </div>

                  <div className="pt-1 flex items-center gap-1.5 text-xs font-mono text-zinc-300">
                    <Building2 className="w-3.5 h-3.5 text-cine-lime" />
                    <strong>{currentSelectedOpportunity.cinemaName}</strong>
                    <span className="text-zinc-500">({currentSelectedOpportunity.locality})</span>
                  </div>
                </div>
              </div>

              {/* Specification Grid (Date, Showtime, Seats, Quantity, Price, Total) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3.5 bg-cine-secondary border border-cine-border font-mono text-xs">
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">DATE:</span>
                  <strong className="text-white">{currentSelectedOpportunity.date}</strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">SHOWTIME:</span>
                  <strong className="text-cine-lime text-sm">{currentSelectedOpportunity.showtime}</strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">SEATS POSITION:</span>
                  <strong className="text-white">{currentSelectedOpportunity.seatSummary}</strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">QUANTITY:</span>
                  <strong className="text-cine-text">{currentSelectedOpportunity.ticketQuantity} Adjacent</strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">PRICE:</span>
                  <strong className="text-white">₹{currentSelectedOpportunity.pricePerTicket} × {currentSelectedOpportunity.ticketQuantity}</strong>
                </div>
                <div>
                  <span className="text-zinc-500 text-[10px] block uppercase">ESTIMATED TOTAL:</span>
                  <strong className="text-cine-lime text-base font-bold">₹{currentSelectedOpportunity.estimatedTotal}</strong>
                </div>
              </div>

              {/* Rationale Explanation (Section 11 requirement) */}
              <div className="p-3.5 bg-[#172310] border border-cine-lime/40 text-xs font-mono space-y-1">
                <span className="text-cine-lime font-bold uppercase text-[10px] block flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> MATCHES YOUR SAVED PREFERENCES
                </span>
                <p className="text-zinc-300 font-inter text-xs leading-relaxed">
                  &ldquo;{currentSelectedOpportunity.reasoning}&rdquo;
                </p>
              </div>

              {/* Action Button: OPEN BOOKING */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={handleOpenBooking}
                  className="w-full py-3.5 px-6 bg-cine-lime hover:bg-[#b0f525] text-black font-space font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 border border-black shadow-brutal transition-transform active:translate-x-0.5 active:translate-y-0.5"
                >
                  <Ticket className="w-5 h-5" />
                  <span>OPEN BOOKING ON {currentSelectedOpportunity.platform.toUpperCase()}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <p className="text-center text-[10px] font-mono text-zinc-500">
                  {appViewMode === 'landing'
                    ? 'Landing page preview. Sign in to track live movies in your city.'
                    : 'Live District MCP booking handoff. You confirm seats and pay securely on District.'}
                </p>
              </div>
            </>
          ) : (
            /* Comparison Tab: Alternative Cinemas */
            <div className="space-y-3 font-mono text-xs">
              <p className="text-zinc-400 font-inter text-xs">
                Spotty ranks all matching venues by your preferences. You can switch to any alternative cinema:
              </p>

              {activeBase.alternatives.map((alt) => (
                <div
                  key={alt.id}
                  className="p-4 border border-cine-border bg-cine-secondary hover:border-cine-lime flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-space font-bold text-sm text-cine-text">{alt.cinemaName}</span>
                      <span className="px-1.5 py-0.2 bg-cine-card border border-cine-border text-cine-lime text-[10px] font-bold">
                        {alt.matchScore}/100 MATCH
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {alt.showtime} • {alt.format} • {alt.seatSummary}
                    </div>
                    <div className="text-[10px] text-zinc-500">Ticketing via {alt.platform}</div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2">
                    <span className="font-space font-black text-cine-lime text-base">₹{alt.pricePerTicket}</span>
                    <button
                      onClick={() => {
                        setCurrentSelectedOpportunity({
                          ...activeBase,
                          cinemaName: alt.cinemaName,
                          showtime: alt.showtime,
                          format: alt.format,
                          seatSummary: alt.seatSummary,
                          pricePerTicket: alt.pricePerTicket,
                          estimatedTotal: alt.pricePerTicket * 2,
                          matchScore: alt.matchScore,
                          platform: alt.platform,
                          reasoning: `Alternative match offering lower price of ₹${alt.pricePerTicket} at ${alt.cinemaName}.`,
                        });
                        setActiveTab('primary');
                      }}
                      className="py-1.5 px-3 bg-cine-card hover:bg-cine-lime hover:text-black border border-cine-border text-[10px] font-bold uppercase transition-colors"
                    >
                      SELECT OPTION
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
