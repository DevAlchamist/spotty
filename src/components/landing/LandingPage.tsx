'use client';

import React from 'react';
import { useCinema } from '@/context/CinemaContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  ArrowRight,
  ShieldCheck,
  Armchair,
  Building2,
  BellRing,
  Radio,
  Sparkles,
  ChevronRight,
  Check,
  Film,
} from 'lucide-react';

export function LandingPage() {
  const { setAppViewMode, openBookingSuggestion } = useCinema();

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-cine-bg text-cine-text font-inter select-none relative overflow-x-hidden">
      {/* Subtle atmospheric theater glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[520px] bg-gradient-to-b from-cine-lime/[0.06] via-cine-violet/[0.03] to-transparent blur-3xl" />

      {/* 1. Top Editorial Bar */}
      <header className="border-b border-white/[0.06] bg-[#0b0c0f]/80 backdrop-blur-2xl sticky top-0 z-40 px-4 sm:px-6 lg:px-12 py-3.5 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-8 h-8 rounded-lg bg-cine-lime text-black flex items-center justify-center font-black text-xs shadow-brutal-sm">
            SP
          </div>
          <div>
            <span className="font-space font-bold tracking-tight text-base sm:text-lg text-cine-text">
              SPOTTY<span className="font-editorial italic text-cine-lime font-normal text-lg sm:text-xl ml-1">Radar</span>
            </span>
            <span className="ml-2.5 font-mono text-[9px] px-2.5 py-0.5 rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 uppercase tracking-widest hidden sm:inline">
              SURVEILLANCE ASSISTANT
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <button
            onClick={() => setAppViewMode('dashboard')}
            className="hidden sm:inline-block px-3.5 py-1.5 rounded-full text-zinc-400 hover:text-white transition-colors"
          >
            Direct Dashboard View
          </button>
          <button
            onClick={() => setAppViewMode('auth')}
            className="px-5 py-2 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-semibold uppercase tracking-wider shadow-brutal-sm transition-all"
          >
            GET STARTED
          </button>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative px-6 lg:px-12 pt-16 pb-20 max-w-7xl mx-auto border-b border-white/[0.06]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hero Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-cine-lime font-mono text-[11px] uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-cine-lime animate-pulse" />
              <span>MULTI-PLATFORM BOOKING RADAR</span>
            </div>

            <h1 className="font-space font-bold text-4xl sm:text-5xl lg:text-6xl text-cine-text tracking-tight leading-[1.02]">
              <span className="uppercase">Never miss</span> <br />
              <span className="font-editorial italic font-normal text-5xl sm:text-6xl lg:text-7xl text-cine-lime lowercase">
                the best seats.
              </span>
            </h1>

            <p className="font-inter text-base sm:text-lg text-zinc-300/90 max-w-xl leading-relaxed font-light">
              Spotty tracks movie booking openings across multiple ticket platforms, monitors your preferred cinemas, identifies prime center seats and alerts you the instant booking doors unlock.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => setAppViewMode('auth')}
                className="py-3.5 px-7 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold text-sm uppercase tracking-wider flex items-center gap-2 shadow-brutal-lime transition-all"
              >
                <span>GET STARTED</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={scrollToHowItWorks}
                className="py-3.5 px-6 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-cine-text font-mono text-xs uppercase tracking-widest border border-white/10 flex items-center gap-2 transition-all"
              >
                <span>HOW IT WORKS</span>
              </button>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-4 text-xs font-mono text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-cine-lime" /> Zero spam
              </span>
              <span className="text-zinc-700">•</span>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-cine-lime" /> No passwords stored
              </span>
              <span className="text-zinc-700">•</span>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-cine-lime" /> Real official deep links
              </span>
            </div>
          </div>

          {/* Hero Live Product Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/[0.09] bg-[#14161d]/80 backdrop-blur-2xl p-6 shadow-brutal relative overflow-hidden group">
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cine-lime animate-pulse" />
                  <span className="font-mono text-[11px] font-medium text-cine-text uppercase tracking-wider">
                    ACTIVE SURVEILLANCE PREVIEW
                  </span>
                </div>
                <span className="font-mono text-[10px] text-cine-muted">SYNCED 1:45 PM</span>
              </div>

              {/* Monitored Movie Card */}
              <div className="flex gap-4 items-start">
                <div className="w-20 aspect-[2/3] rounded-lg bg-zinc-900 border border-white/10 overflow-hidden shrink-0 shadow-lg">
                  <img
                    src="https://m.media-amazon.com/images/M/MV5BMjA5MTk3YTgtN2RiNS00Y2IxLWIxZWEtMjA2MzZkMWQ0NWI5XkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg"
                    alt="Chhaava"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge status="BOOKING_OPEN" size="sm" />
                    <span className="font-mono text-[9px] text-zinc-400">IMAX LASER</span>
                  </div>

                  <h3 className="font-editorial italic text-2xl text-cine-text truncate">
                    Chhaava
                  </h3>

                  <p className="text-[11px] font-mono text-zinc-400">
                    Monitoring 8 Preferred Cinemas in Delhi NCR
                  </p>

                  <div className="flex items-center gap-2 text-[10px] font-mono text-cine-lime pt-1">
                    <Radio className="w-3 h-3 animate-ping" />
                    <span>Live Scouts checking District MCP & PVR INOX</span>
                  </div>
                </div>
              </div>

              {/* Notification Overlay: Matching Seats Found */}
              <div className="mt-5 p-4 rounded-xl bg-gradient-to-br from-emerald-500/15 via-cine-lime/[0.06] to-transparent border border-cine-lime/35 relative">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase text-cine-lime flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> 98/100 MATCH DETECTED
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">Just now</span>
                </div>

                <div className="font-space font-semibold text-xs text-white">
                  PVR INOX, Select Citywalk — 07:15 PM
                </div>

                <div className="text-[11px] font-mono text-zinc-300 mt-1 flex items-center justify-between">
                  <span>Seats: <strong className="text-cine-lime">Row G (Centre) • 2 Adjacent</strong></span>
                  <strong className="text-white">₹420 / seat</strong>
                </div>

                <button
                  onClick={() => openBookingSuggestion()}
                  className="mt-3.5 w-full py-2.5 rounded-lg bg-cine-lime text-black font-space font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-white transition-colors"
                >
                  <span>INSPECT BOOKING MATCH</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Core Capabilities & Main Benefits */}
      <section className="px-6 lg:px-12 py-20 max-w-7xl mx-auto border-b border-white/[0.06]">
        <div className="mb-12 text-center max-w-2xl mx-auto">
          <span className="font-mono text-[11px] uppercase text-cine-lime tracking-[0.2em] block mb-2.5">
            INTELLIGENCE DASHBOARD • NOT A TICKET SELLER
          </span>
          <h2 className="font-space font-bold text-3xl sm:text-4xl uppercase tracking-tight text-cine-text">
            HOW SPOTTY OUTPERFORMS MANUAL REFRESHING
          </h2>
          <p className="font-inter text-sm text-cine-muted mt-3 font-light leading-relaxed">
            The user should not have to repeatedly check District, PVR INOX or Cinepolis. Spotty does the work and brings the best opportunity to you.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Film,
              title: 'Unified Discovery',
              desc: 'Blockbusters like Ramayana and Avengers appearing across District, PVR INOX, and Cinepolis are synced into real-time movie intelligence dossiers.',
            },
            {
              icon: Building2,
              title: 'Prioritized Cinemas',
              desc: 'Target your favourite auditoriums (e.g. Select Citywalk Saket or Nexus Seawoods) with customized priority rankings.',
            },
            {
              icon: Armchair,
              title: 'Algorithmic Seat Ranking',
              desc: 'Evaluates middle rows, geometrical center eye-lines, mandatory adjacent seats, and your maximum price budget ceiling.',
            },
            {
              icon: BellRing,
              title: 'Zero-Latency Alerts',
              desc: 'Browser push and instant notifications when advance booking opens or unexpected cancellation seats drop.',
            },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border border-white/[0.07] bg-gradient-to-b from-white/[0.03] to-transparent p-6 shadow-brutal space-y-3 hover:border-white/[0.14] transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-cine-lime">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-space font-semibold text-base text-cine-text uppercase tracking-tight">
                  {b.title}
                </h3>
                <p className="text-xs font-inter text-zinc-400 leading-relaxed font-light">
                  {b.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. How It Works (4 Steps) */}
      <section id="how-it-works-section" className="px-6 lg:px-12 py-20 max-w-7xl mx-auto border-b border-white/[0.06]">
        <div className="mb-12">
          <span className="font-mono text-[11px] uppercase text-cine-lime tracking-[0.2em] block mb-1.5">
            THE 4-STEP SURVEILLANCE LOOP
          </span>
          <h2 className="font-space font-bold text-3xl sm:text-4xl uppercase tracking-tight text-cine-text">
            EFFORTLESS INTELLIGENCE IN ACTION
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              num: '01',
              title: 'SELECT A MOVIE',
              desc: 'Browse upcoming titles and mark any anticipated release as "Interested".',
            },
            {
              num: '02',
              title: 'SET PREFERENCES',
              desc: 'Configure favorite halls, preferred middle rows, ticket count and maximum budget.',
            },
            {
              num: '03',
              title: 'BACKGROUND SCOUT',
              desc: 'Spotty queries providers 24/7 without needing you to keep the website open.',
            },
            {
              num: '04',
              title: 'BOOKING RECOMMENDATION',
              desc: 'Get an instant match recommendation and deep-link directly into official checkout.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] space-y-2.5"
            >
              <span className="text-cine-lime font-editorial italic text-4xl block">
                {step.num}
              </span>
              <h4 className="font-space font-semibold text-sm text-cine-text uppercase tracking-wide">
                {step.title}
              </h4>
              <p className="text-xs text-zinc-400 font-inter leading-relaxed font-light">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Supported Booking Providers Ticker & Privacy Guarantee */}
      <section className="px-6 lg:px-12 py-16 max-w-7xl mx-auto">
        <div className="p-7 sm:p-10 rounded-2xl border border-white/[0.08] bg-gradient-to-r from-white/[0.03] via-[#13151b] to-transparent shadow-brutal flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-cine-lime" />
              <h3 className="font-space font-bold text-lg uppercase text-cine-text tracking-tight">
                STRICT PRIVACY & TRANSPARENCY GUARANTEE
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl font-inter leading-relaxed font-light">
              Spotty never asks for your booking platform passwords, does not perform unauthorized automated charges, and never stores financial data. You confirm all seats and payments on official provider platforms.
            </p>
            <div className="pt-2 flex flex-wrap gap-2 text-[10px] font-mono text-zinc-300">
              <span className="px-3 py-1 rounded-full bg-cine-lime/15 text-cine-lime font-semibold border border-cine-lime/35">District MCP Live Partner</span>
              <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/10">PVR INOX Direct</span>
              <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/10">Cinépolis Luxury</span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <button
              onClick={() => setAppViewMode('auth')}
              className="py-3 px-6 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-brutal-sm transition-all"
            >
              <span>GET STARTED WITH GOOGLE</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAppViewMode('dashboard')}
              className="py-3 px-5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 font-mono text-xs uppercase border border-white/10 text-center transition-all"
            >
              EXPLORE LIVE RADAR
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
