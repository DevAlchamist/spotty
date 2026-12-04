'use client';

import React from 'react';
import { CinemaProvider, useCinema } from '@/context/CinemaContext';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopNav } from '@/components/layout/TopNav';
import { RightActivityPanel } from '@/components/layout/RightActivityPanel';
import { BottomNav } from '@/components/layout/BottomNav';
import { NotificationBar } from '@/components/notifications/NotificationBar';
import { LandingPage } from '@/components/landing/LandingPage';
import { AuthView } from '@/components/auth/AuthView';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { TicketRadarDashboard } from '@/components/dashboard/TicketRadarDashboard';
import { DiscoverView } from '@/components/discover/DiscoverView';
import { WatchlistView } from '@/components/watchlist/WatchlistView';
import { CinemasView } from '@/components/cinemas/CinemasView';
import { SeatPreferencesView } from '@/components/preferences/SeatPreferencesView';
import { AlertsView } from '@/components/alerts/AlertsView';
import { AccountConnectionsView } from '@/components/account/AccountConnectionsView';
import { BookingOpportunityModal } from '@/components/modals/BookingOpportunityModal';
import { MovieCinemaMapPage } from '@/components/map/MovieCinemaMapPage';
import { TrackingConfigModal } from '@/components/modals/TrackingConfigModal';
import { BookingSuggestionModal } from '@/components/modals/BookingSuggestionModal';
import { BookingHandoffModal } from '@/components/modals/BookingHandoffModal';

function MainAppShell() {
  const { appViewMode, activeTab, isAuthChecking, inspectedMovie } = useCinema();

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-cine-bg text-cine-text flex flex-col items-center justify-center p-6 font-mono">
        <div className="w-10 h-10 rounded-xl bg-cine-lime text-black flex items-center justify-center font-black text-base shadow-brutal mb-4 animate-pulse">
          SP
        </div>
        <div className="text-xs uppercase tracking-widest text-zinc-400">
          INITIALIZING SPOTTY SESSION...
        </div>
      </div>
    );
  }

  // 1. First-time visit Landing Page
  if (appViewMode === 'landing') {
    return (
      <>
        <LandingPage />
        <BookingSuggestionModal />
        <BookingHandoffModal />
      </>
    );
  }

  // 2. Authentication View
  if (appViewMode === 'auth') {
    return <AuthView />;
  }

  // 3. Multi-Step Onboarding Wizard
  if (appViewMode === 'onboarding') {
    return <OnboardingWizard />;
  }

  // 4. Main Control Room Dashboard with Navigation Tabs
  const renderActiveView = () => {
    switch (activeTab) {
      case 'discover':
        return <DiscoverView />;
      case 'cinemas':
        return <CinemasView />;
      case 'preferences':
        return <SeatPreferencesView />;
      case 'alerts':
        return <AlertsView />;
      case 'account':
        return <AccountConnectionsView />;
      case 'watchlist':
        return <WatchlistView />;
      default:
        return <TicketRadarDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-cine-bg flex text-cine-text">
      <Sidebar />

      <div className={`flex-1 flex flex-col min-w-0 ${inspectedMovie ? 'pb-0 lg:pb-4' : 'pb-20 lg:pb-6'}`}>
        <TopNav />
        <NotificationBar />

        <main
          className={`flex-1 w-full mx-auto ${
            inspectedMovie
              ? 'p-0 lg:p-3 max-w-[1720px]'
              : 'p-3 sm:p-6 lg:p-8 max-w-7xl'
          }`}
        >
          {inspectedMovie ? <MovieCinemaMapPage /> : renderActiveView()}
        </main>

        {!inspectedMovie && (
          <footer className="border-t border-white/[0.06] px-4 sm:px-6 py-6 text-center text-xs font-mono text-zinc-500 max-w-7xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-space font-bold text-cine-text">SPOTTY</span>
              <span>• PERSONAL MOVIE-TICKET BOOKING INTELLIGENCE ASSISTANT</span>
            </div>
            <div>POWERED BY DISTRICT MCP • LIVE RADAR</div>
          </footer>
        )}
      </div>

      {!inspectedMovie && <RightActivityPanel />}
      {!inspectedMovie && <BottomNav />}

      <BookingOpportunityModal />
      <TrackingConfigModal />
      <BookingSuggestionModal />
      <BookingHandoffModal />
    </div>
  );
}

export default function Home() {
  return (
    <CinemaProvider>
      <MainAppShell />
    </CinemaProvider>
  );
}
