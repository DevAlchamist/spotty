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
  LucideIcon,
} from 'lucide-react';

interface BottomNavTab {
  id: 'discover' | 'watchlist' | 'cinemas' | 'preferences' | 'alerts' | 'account';
  label: string;
  icon: LucideIcon;
  badge?: number | null;
}

export function BottomNav() {
  const { activeTab, setActiveTab, watchlistMovies, unreadAlertCount } = useCinema();

  const tabs: BottomNavTab[] = [
    { id: 'discover', label: 'Discover', icon: Compass, badge: null },
    {
      id: 'watchlist',
      label: 'Watchlist',
      icon: Bookmark,
      badge: watchlistMovies.length > 0 ? watchlistMovies.length : null,
    },
    { id: 'cinemas', label: 'Cinemas', icon: Building2, badge: null },
    { id: 'preferences', label: 'Seats', icon: Armchair, badge: null },
    {
      id: 'alerts',
      label: 'Alerts',
      icon: BellRing,
      badge: unreadAlertCount > 0 ? unreadAlertCount : null,
    },
    { id: 'account', label: 'APIs', icon: ShieldCheck, badge: null },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0b0c0f]/90 backdrop-blur-2xl border-t border-white/[0.07] px-2 py-2 flex items-center justify-around select-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl relative transition-all ${
              isActive ? 'text-cine-lime bg-cine-lime/10' : 'text-cine-muted hover:text-white'
            }`}
          >
            <div className="relative">
              <Icon className="w-4 h-4" />
              {tab.badge != null && (
                <span className="absolute -top-1.5 -right-2 bg-cine-lime text-black font-mono text-[9px] font-bold px-1 rounded-full">
                  {tab.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono tracking-tight mt-0.5">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
