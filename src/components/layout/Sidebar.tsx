'use client';

import React from 'react';
import { useCinema } from '@/context/CinemaContext';
import {
  Compass,
  Bookmark,
  Building2,
  Armchair,
  BellRing,
  ShieldCheck,
  RefreshCw,
  LayoutTemplate,
} from 'lucide-react';

export function Sidebar() {
  const {
    activeTab,
    setActiveTab,
    watchlistMovies,
    unreadAlertCount,
    isQuickScoutRunning,
    runQuickScout,
    lastScoutTime,
    cinemas,
    platforms,
    setAppViewMode,
  } = useCinema();

  const navItems = [
    {
      id: 'watchlist',
      label: 'Watchlist Control',
      sublabel: 'Active surveillance',
      icon: Bookmark,
      badge: watchlistMovies.length > 0 ? watchlistMovies.length : null,
      badgeTone: 'text-cine-lime bg-cine-lime/10',
    },
    {
      id: 'discover',
      label: 'Discover Movies',
      sublabel: 'Multi-platform catalog',
      icon: Compass,
      badge: null,
    },
    {
      id: 'cinemas',
      label: 'Cinema Preferences',
      sublabel: 'Favourite auditoriums',
      icon: Building2,
      badge:
        cinemas.filter((c) => c.isFavorite).length > 0
          ? `${cinemas.filter((c) => c.isFavorite).length} Fav`
          : null,
      badgeTone: 'text-zinc-300 bg-white/[0.05]',
    },
    {
      id: 'preferences',
      label: 'Seat Preferences',
      sublabel: 'Sightline & budget',
      icon: Armchair,
      badge: 'PRO',
      badgeTone: 'text-purple-200 bg-cine-violet/15',
    },
    {
      id: 'alerts',
      label: 'Booking Alerts',
      sublabel: 'Instant intercept feed',
      icon: BellRing,
      badge: unreadAlertCount > 0 ? `${unreadAlertCount} new` : null,
      badgeTone: 'text-black bg-cine-lime font-semibold',
    },
    {
      id: 'account',
      label: 'Platform Connections',
      sublabel: 'District MCP, PVR, Cinépolis',
      icon: ShieldCheck,
      badge: `${platforms.filter((p) => p.status === 'connected').length} Active`,
      badgeTone: 'text-zinc-400 bg-white/[0.04]',
    },
  ] as const;

  return (
    <aside className="hidden lg:flex flex-col w-72 h-screen sticky top-0 bg-[#0d0e12]/95 backdrop-blur-2xl border-r border-white/[0.05] z-30 select-none">
      {/* Editorial Brand Header */}
      <div className="px-6 pt-6 pb-5 border-b border-white/[0.05]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-cine-lime/95 flex items-center justify-center font-space font-bold text-black text-xs tracking-tight shadow-sm">
              SP
            </div>
            <div>
              <span className="font-space font-semibold tracking-tight text-lg text-cine-text leading-none block">
                Spotty
              </span>
              <span className="text-[10px] font-inter text-zinc-500 tracking-wide">
                Cinema Surveillance
              </span>
            </div>
          </div>
          <span className="font-mono text-[9px] px-2 py-0.5 rounded-full bg-white/[0.04] text-zinc-400 tracking-wider">
            v3.0
          </span>
        </div>

        {/* Calm Live Status Line */}
        <div className="mt-5 flex items-center justify-between text-[11px] font-inter">
          <div className="flex items-center gap-2">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cine-lime opacity-70" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cine-lime" />
            </span>
            <span className="text-zinc-300 font-medium">Radar online</span>
          </div>
          <span className="text-zinc-500 text-[10px] font-mono truncate max-w-[125px]">{lastScoutTime}</span>
        </div>
      </div>

      {/* Main Navigation with Intentional Spacing & Subtle Active Bar */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-inter uppercase tracking-[0.16em] text-zinc-500">
          Navigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative w-full group text-left px-3.5 py-3 rounded-xl transition-all duration-200 flex items-center justify-between ${
                isActive
                  ? 'bg-white/[0.06] text-white'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.025]'
              }`}
            >
              {/* Subtle vertical luxury indicator */}
              {isActive && (
                <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-cine-lime" />
              )}

              <div className="flex items-center gap-3.5 min-w-0">
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 transition-colors duration-200 ${
                    isActive ? 'text-cine-lime' : 'text-zinc-500 group-hover:text-zinc-300'
                  }`}
                />
                <div className="truncate">
                  <div className={`text-[13px] font-space tracking-tight leading-snug ${isActive ? 'font-semibold text-cine-text' : 'font-medium'}`}>
                    {item.label}
                  </div>
                  <div className="text-[11px] font-inter text-zinc-500 truncate mt-0.5">
                    {item.sublabel}
                  </div>
                </div>
              </div>

              {item.badge !== null && (
                <span
                  className={`ml-2 px-2 py-0.5 text-[10px] font-mono rounded-full shrink-0 ${
                    item.badgeTone || 'bg-white/[0.05] text-zinc-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-5 mt-4 border-t border-white/[0.05]">
          <button
            onClick={() => setAppViewMode('landing')}
            className="w-full text-left px-3.5 py-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.03] font-inter text-xs flex items-center gap-3 transition-colors"
          >
            <LayoutTemplate className="w-4 h-4 text-cine-lime/80" />
            <span>View Landing Page</span>
          </button>
        </div>
      </nav>

      {/* Clean Bottom Account / Scout Controls (zero box-within-box) */}
      <div className="px-5 py-5 border-t border-white/[0.05] space-y-3.5 bg-white/[0.01]">
        <button
          onClick={runQuickScout}
          disabled={isQuickScoutRunning}
          className={`w-full py-2.5 px-4 rounded-xl bg-white/[0.05] hover:bg-cine-lime/15 text-cine-text hover:text-cine-lime font-inter text-xs font-medium tracking-wide flex items-center justify-center gap-2 transition-all duration-200 ${
            isQuickScoutRunning ? 'opacity-60 cursor-wait' : ''
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isQuickScoutRunning ? 'animate-spin text-cine-lime' : ''}`} />
          <span>{isQuickScoutRunning ? 'Scouting hubs...' : 'Force Radar Scan'}</span>
        </button>

        <div className="flex items-center justify-between px-1 text-[11px] font-mono text-zinc-500">
          <span>Latency <strong className="text-cine-lime font-normal">34ms</strong></span>
          <span>4 Verified</span>
        </div>
      </div>
    </aside>
  );
}
