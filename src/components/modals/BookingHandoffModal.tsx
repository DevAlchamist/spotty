'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { GOLDEN_BOOKING_SUGGESTION } from '@/lib/mockData';
import {
  X,
  ExternalLink,
  ShieldCheck,
  Lock,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Info,
  RotateCcw,
  Compass,
} from 'lucide-react';

export function BookingHandoffModal() {
  const {
    isHandoffModalOpen,
    setIsHandoffModalOpen,
    selectedHandoffOpportunity,
    markOpportunityAsBooked,
    goldenSuggestion,
  } = useCinema();

  const [handoffLevel, setHandoffLevel] = useState<1 | 2 | 3>(2);
  const [hasSimulatedDeepLinkFailed, setHasSimulatedDeepLinkFailed] = useState(false);

  if (!isHandoffModalOpen) return null;

  const opportunity = selectedHandoffOpportunity || goldenSuggestion || GOLDEN_BOOKING_SUGGESTION;
  const platformName = (opportunity as any).platform || 'District';
  const targetUrl = (opportunity as any).deepLinkUrl || 'https://www.district.in';
  const webUrl = (opportunity as any).officialWebUrl || 'https://www.district.in';

  const handleLaunchDeepLink = () => {
    if (hasSimulatedDeepLinkFailed) {
      window.open(webUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto font-inter select-none">
      <div className="rounded-2xl bg-[#12141b]/95 border border-white/[0.1] w-full max-w-xl shadow-brutal relative my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={() => {
            setIsHandoffModalOpen(false);
            setHasSimulatedDeepLinkFailed(false);
          }}
          className="absolute top-4 right-4 z-10 text-zinc-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="p-5 border-b border-white/[0.07] bg-white/[0.02] flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-cine-lime text-black flex items-center justify-center font-black text-xs shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-space font-black text-base uppercase text-cine-text">
              OFFICIAL PLATFORM HANDOFF PROTOCOL
            </h3>
            <p className="font-mono text-[10px] text-zinc-400">
              Transferring session parameters to {platformName}
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4 font-mono text-xs">
          {/* Integration Level Selector & Explanation (Section 12) */}
          <div className="space-y-1.5">
            <span className="text-zinc-400 uppercase text-[10px]">
              Supported Integration Tier:
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { lvl: 1 as const, title: 'LEVEL 1', desc: 'Direct Movie Page' },
                { lvl: 2 as const, title: 'LEVEL 2', desc: 'Prefilled Booking' },
                { lvl: 3 as const, title: 'LEVEL 3', desc: 'Seat-Assisted Hold' },
              ].map((item) => (
                <button
                  key={item.lvl}
                  type="button"
                  onClick={() => setHandoffLevel(item.lvl)}
                  className={`p-2 text-center border transition-all ${
                    handoffLevel === item.lvl
                      ? 'bg-cine-lime text-black border-black font-bold shadow-sm'
                      : 'bg-cine-secondary text-zinc-400 border-cine-border'
                  }`}
                >
                  <div className="text-[11px]">{item.title}</div>
                  <div className="text-[9px] mt-0.5 opacity-80">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Deep link Failure Fallback State (Section 12 & 14) */}
          {hasSimulatedDeepLinkFailed ? (
            <div className="p-3.5 bg-red-950/70 border border-red-800 space-y-2 text-red-200">
              <div className="flex items-center gap-2 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-cine-error" />
                <span>Deep link protocol failed to open native app.</span>
              </div>
              <p className="text-[11px] font-inter text-zinc-300">
                Fallback initiated: Launch official web portal for {platformName} with movie &ldquo;{(opportunity as any).movieTitle}&rdquo; and venue &ldquo;{(opportunity as any).cinemaName}&rdquo; (Showtime: {(opportunity as any).showtime}).
              </p>
              <button
                onClick={handleLaunchDeepLink}
                className="py-1.5 px-3 bg-red-900 hover:bg-red-800 text-white font-bold uppercase text-[10px] flex items-center gap-1.5 border border-red-700"
              >
                <span>OPEN OFFICIAL WEB PORTAL INSTEAD</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="p-3 bg-cine-secondary border border-cine-border space-y-1.5 text-zinc-300">
              <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                <span>Cinema Venue:</span>
                <strong className="text-white">{(opportunity as any).cinemaName}</strong>
              </div>
              <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                <span>Showtime:</span>
                <strong className="text-cine-lime">{(opportunity as any).showtime} ({(opportunity as any).format})</strong>
              </div>
              <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                <span>Target Seats:</span>
                <strong className="text-white">{(opportunity as any).seatSummary || 'Row G Centre'}</strong>
              </div>
            </div>
          )}

          {/* Compliance & Zero-Fake Guarantee */}
          <div className="p-3 bg-black/60 border border-zinc-800 text-[11px] font-inter text-zinc-400 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-cine-lime shrink-0 mt-0.5" />
            <p className="leading-snug">
              Spotty never reserves seats automatically or stores credit cards. You will review final allocations, taxes, and complete payment safely on the official {platformName} interface.
            </p>
          </div>

          {/* Action Row */}
          <div className="pt-2 space-y-2">
            <button
              onClick={handleLaunchDeepLink}
              className="w-full py-3 px-4 bg-cine-lime hover:bg-[#b0f525] text-black font-space font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 border border-black shadow-brutal transition-all"
            >
              <span>CONTINUE TO OFFICIAL {platformName.toUpperCase()} CHECKOUT</span>
              <ExternalLink className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setHasSimulatedDeepLinkFailed(!hasSimulatedDeepLinkFailed)}
                className="text-[10px] text-zinc-500 hover:text-zinc-400 underline"
              >
                {hasSimulatedDeepLinkFailed ? 'Reset Fallback State' : 'Simulate Deep Link Failure'}
              </button>

              <button
                onClick={() => markOpportunityAsBooked(opportunity.id)}
                className="text-[11px] text-cine-lime hover:underline font-bold uppercase flex items-center gap-1"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>I Booked This! Mark As Booked</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
