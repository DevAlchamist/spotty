'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import {
  Search,
  MapPin,
  Bell,
  User,
  Sparkles,
  ChevronDown,
  X,
  LayoutTemplate,
  Ticket,
} from 'lucide-react';

export function TopNav() {
  const {
    searchQuery,
    setSearchQuery,
    searchLiveMovies,
    isSearchingLive,
    selectedCity,
    setSelectedCity,
    unreadAlertCount,
    setActiveTab,
    userProfile,
    setAppViewMode,
    resetToFirstTimeVisit,
    setOnboardingStep,
    openBookingSuggestion,
    goldenSuggestion,
    runQuickScout,
    isQuickScoutRunning,
    inspectedMovie,
  } = useCinema();

  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const cities = ['Delhi NCR', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata'];

  return (
    <header className="sticky top-0 z-30 w-full bg-[#0b0c0f]/90 backdrop-blur-2xl border-b border-white/[0.06] px-3 sm:px-4 lg:px-8 py-2 sm:py-3 select-none">
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        {/* Mobile Brand / Desktop breadcrumb */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="lg:hidden flex items-center gap-1.5 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-cine-lime text-black flex items-center justify-center font-black text-xs shadow-brutal-sm">
              SP
            </div>
            <span className="font-space font-bold text-sm sm:text-base tracking-tight">SPOTTY</span>
          </div>

          {/* City selector dropdown */}
          <div className="relative min-w-0">
            <button
              onClick={() => setIsCityDropdownOpen(!isCityDropdownOpen)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-cine-lime/40 text-[11px] sm:text-xs font-mono text-cine-text transition-all max-w-[120px] sm:max-w-none"
            >
              <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cine-lime shrink-0" />
              <span className="font-medium tracking-tight truncate">{selectedCity}</span>
              <ChevronDown className="w-3 h-3 text-cine-muted shrink-0" />
            </button>

            {isCityDropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-48 rounded-xl bg-[#13151b]/95 backdrop-blur-2xl border border-white/10 shadow-brutal z-50 py-1.5 overflow-hidden">
                <div className="px-3.5 py-1.5 text-[10px] font-mono uppercase text-cine-muted tracking-wider border-b border-white/[0.06]">
                  Select Metro Zone
                </div>
                {cities.map((city) => (
                  <button
                    key={city}
                    onClick={() => {
                      setSelectedCity(city);
                      setIsCityDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs font-mono transition-colors flex items-center justify-between ${
                      selectedCity === city
                        ? 'bg-cine-lime/15 text-cine-lime font-semibold'
                        : 'text-cine-text/80 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <span>{city}</span>
                    {selectedCity === city && <span className="text-[10px]">●</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Switch to Landing Page button */}
          <button
            onClick={() => setAppViewMode('landing')}
            title="View first-time introductory landing page"
            className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-[11px] font-mono text-zinc-400 hover:text-white transition-all"
          >
            <LayoutTemplate className="w-3 h-3 text-cine-lime" />
            <span>Landing Page</span>
          </button>
        </div>

        {/* Global Search Bar */}
        <div className="flex-1 max-w-xl mx-2 hidden sm:block">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cine-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim().length >= 2) {
                  setActiveTab('discover');
                  searchLiveMovies(searchQuery);
                }
              }}
              placeholder="Search movies on District (press Enter for live catalog search)..."
              className="w-full rounded-full bg-white/[0.04] border border-white/[0.08] focus:border-cine-lime/50 focus:bg-white/[0.06] focus:outline-none pl-10 pr-24 py-2 text-xs text-cine-text placeholder-cine-muted font-mono transition-all"
            />
            {searchQuery ? (
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setActiveTab('discover');
                    searchLiveMovies(searchQuery);
                  }}
                  disabled={isSearchingLive}
                  className="px-2 py-0.5 rounded-full bg-cine-lime text-black text-[9px] font-mono font-bold uppercase"
                >
                  {isSearchingLive ? '...' : 'LIVE'}
                </button>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-cine-muted hover:text-white p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:inline-block px-2 py-0.5 rounded-full text-[9px] font-mono text-zinc-500 bg-white/[0.04] border border-white/[0.07]">
                ENTER
              </kbd>
            )}
          </div>
        </div>

        {/* Quick Intelligence Actions & User */}
        <div className="flex items-center gap-2.5">
          {/* Best Match Suggestion Trigger */}
          {goldenSuggestion && (
            <button
              onClick={openBookingSuggestion}
              title={`Open ${goldenSuggestion.matchScore}/100 Best Match Opportunity`}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cine-lime/12 border border-cine-lime/35 text-cine-lime hover:bg-cine-lime hover:text-black font-mono text-[11px] font-semibold tracking-tight transition-all"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>BEST MATCH ({goldenSuggestion.matchScore}%)</span>
            </button>
          )}

          {/* Mobile compact search trigger */}
          {!inspectedMovie && (
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle Search"
              className={`sm:hidden p-2 rounded-full border transition-all ${
                mobileSearchOpen
                  ? 'bg-cine-lime text-black border-cine-lime'
                  : 'bg-white/[0.04] border-white/[0.08] text-cine-muted hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Live Radar Scan Button */}
          <button
            onClick={runQuickScout}
            disabled={isQuickScoutRunning}
            title="Run live District MCP scout across tracked watchlist"
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-zinc-300 hover:text-white hover:border-cine-lime/40 font-mono text-[11px] tracking-tight transition-all disabled:opacity-60"
          >
            <Sparkles className={`w-3.5 h-3.5 text-cine-lime ${isQuickScoutRunning ? 'animate-spin' : ''}`} />
            <span>{isQuickScoutRunning ? 'SCANNING...' : 'RUN RADAR'}</span>
          </button>

          {/* Alert Center Trigger */}
          <button
            onClick={() => setActiveTab('alerts')}
            className="relative p-2 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-cine-text hover:border-cine-lime/40 transition-all"
            aria-label="View Booking Alerts"
          >
            <Bell className="w-4 h-4 text-cine-muted" />
            {unreadAlertCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cine-lime text-black font-mono font-bold text-[10px] flex items-center justify-center animate-pulse">
                {unreadAlertCount}
              </span>
            )}
          </button>

          {/* User profile toggle & dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-mono text-cine-text transition-all group"
            >
              <div className="w-5 h-5 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center overflow-hidden">
                {userProfile.isSignedIn ? (
                  <img src={userProfile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-3 h-3 text-zinc-400" />
                )}
              </div>
              <span className="hidden md:inline font-medium group-hover:text-cine-lime">
                {userProfile.isSignedIn ? userProfile.name.split(' ')[0] : 'Sign In'}
              </span>
              <ChevronDown className="w-3 h-3 text-zinc-500" />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-[#13151b]/95 backdrop-blur-2xl border border-white/10 shadow-brutal z-50 py-2 font-mono text-xs overflow-hidden">
                <div className="px-4 py-2 border-b border-white/[0.06]">
                  <div className="font-semibold text-white text-xs truncate">{userProfile.name}</div>
                  <div className="text-[10px] text-zinc-400 truncate">{userProfile.email}</div>
                  <div className="text-[9px] text-cine-lime mt-1">
                    {userProfile.isSignedIn ? '● SESSION ACTIVE' : '○ GUEST MODE'}
                  </div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setOnboardingStep(1);
                      setAppViewMode('onboarding');
                    }}
                    className="w-full text-left px-4 py-2 text-zinc-300 hover:text-white hover:bg-white/[0.05] flex items-center gap-2 text-[11px]"
                  >
                    <span>⚡ Re-Run Onboarding Flow</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setAppViewMode('landing');
                    }}
                    className="w-full text-left px-4 py-2 text-zinc-300 hover:text-white hover:bg-white/[0.05] flex items-center gap-2 text-[11px]"
                  >
                    <span>🏠 View Introductory Landing Page</span>
                  </button>
                </div>

                <div className="pt-1 border-t border-white/[0.06]">
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      resetToFirstTimeVisit();
                    }}
                    className="w-full text-left px-4 py-2 text-red-400 hover:text-red-300 hover:bg-red-950/30 flex items-center gap-2 text-[11px]"
                  >
                    <span>🚪 Sign Out & Reset Session</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Mobile Search Input */}
      {mobileSearchOpen && !inspectedMovie && (
        <div className="mt-2 sm:hidden">
          <div className="relative flex items-center gap-1.5">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cine-muted" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim().length >= 2) {
                  setActiveTab('discover');
                  searchLiveMovies(searchQuery);
                }
              }}
              placeholder="Search movies or venues..."
              className="w-full rounded-full bg-white/[0.05] border border-white/[0.1] focus:border-cine-lime/50 focus:outline-none pl-9 pr-16 py-1.5 text-xs text-cine-text font-mono"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('discover');
                  searchLiveMovies(searchQuery);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-full bg-cine-lime text-black text-[9px] font-mono font-bold uppercase"
              >
                GO
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
