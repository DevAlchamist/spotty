'use client';

import React, { useState, useMemo } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { AlertType, BookingAlert } from '@/types';
import {
  BellRing,
  CheckCheck,
  Eye,
  Building2,
  RefreshCw,
  Trash2,
} from 'lucide-react';

export function AlertsView() {
  const {
    alerts,
    markAlertAsRead,
    markAllAlertsAsRead,
    clearAllAlerts,
    runQuickScout,
    isQuickScoutRunning,
    unreadAlertCount,
    setInspectedBookingOpportunity,
    setInspectedMovie,
    showtimes,
    movies,
  } = useCinema();

  const [filterType, setFilterType] = useState<string>('ALL');

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      if (filterType === 'ALL') return true;
      if (filterType === 'UNREAD') return !alert.isRead;
      if (filterType === 'PREFERRED_SEATS') {
        return alert.type === 'PREFERRED_SEATS_AVAILABLE' || alert.type === 'PREFERRED_SEATS_FOUND';
      }
      if (filterType === 'CINEMA_OPENED') {
        return (
          alert.type === 'PREFERRED_CINEMA_OPENED' ||
          alert.type === 'PREFERRED_CINEMA_SHOW_ADDED' ||
          alert.type === 'ADVANCE_BOOKING_OPENED'
        );
      }
      if (filterType === 'SEATS_RELEASED') return alert.type === 'SOLD_OUT_SEATS_RELEASED';
      return true;
    });
  }, [alerts, filterType]);

  const handleInspectAlert = (alert: BookingAlert) => {
    markAlertAsRead(alert.id);
    const matchingShowtime = showtimes.find((s) => s.movieId === alert.movieId);
    if (matchingShowtime) {
      setInspectedBookingOpportunity(matchingShowtime);
    } else {
      const parentMovie = movies.find((m) => m.id === alert.movieId);
      if (parentMovie) setInspectedMovie(parentMovie);
    }
  };

  const getAlertBadge = (type: AlertType) => {
    switch (type) {
      case 'PREFERRED_CINEMA_OPENED':
      case 'PREFERRED_CINEMA_SHOW_ADDED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-cine-lime/15 text-cine-lime">
            Priority Theater Update
          </span>
        );
      case 'PREFERRED_SEATS_AVAILABLE':
      case 'PREFERRED_SEATS_FOUND':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-cine-violet/20 text-purple-200">
            Preferred Seats Match
          </span>
        );
      case 'SOLD_OUT_SEATS_RELEASED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-500/15 text-amber-200">
            Cancellation Seat Drop
          </span>
        );
      case 'NEW_SHOWTIME_ADDED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-cyan-500/15 text-cyan-200">
            New Showtime Added
          </span>
        );
      case 'ADVANCE_BOOKING_OPENED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-500/15 text-emerald-200">
            New Theater Popped Up
          </span>
        );
      case 'ADVANCE_BOOKING_OPEN':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-white/[0.06] text-zinc-300">
            Priority Notice
          </span>
        );
    }
  };

  return (
    <div className="space-y-5 sm:space-y-8 pb-14 font-inter">
      {/* Calm Header */}
      <div className="rounded-2xl bg-gradient-to-b from-white/[0.035] via-[#121319]/90 to-[#0e1015] p-4 sm:p-8 shadow-brutal">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BellRing className="w-4 h-4 sm:w-5 sm:h-5 text-cine-lime" />
              <h1 className="font-space font-bold text-xl sm:text-3xl tracking-tight text-cine-text">
                Booking Alerts
              </h1>
            </div>
            <p className="hidden sm:block font-inter text-xs sm:text-sm text-zinc-400 font-light">
              Real-time feed of automated discovery signals, preferred seat matches, and cancellation drops.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={runQuickScout}
              disabled={isQuickScoutRunning}
              className="py-2 sm:py-2.5 px-4 sm:px-5 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-semibold text-[11px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isQuickScoutRunning ? 'animate-spin' : ''}`} />
              <span>{isQuickScoutRunning ? 'Scanning...' : 'Live Scout'}</span>
            </button>

            {unreadAlertCount > 0 && (
              <button
                onClick={markAllAlertsAsRead}
                className="py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 font-inter text-[11px] sm:text-xs flex items-center gap-1.5 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5 text-cine-lime" />
                <span>Mark read ({unreadAlertCount})</span>
              </button>
            )}

            {alerts.length > 0 && (
              <button
                onClick={clearAllAlerts}
                className="py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-full bg-white/[0.04] hover:bg-red-500/15 text-zinc-300 hover:text-red-300 font-inter text-[11px] sm:text-xs flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear all</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs (1-line horizontal scroll on phone) */}
        <div className="mt-4 sm:mt-6 flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pt-3.5 sm:pt-5 border-t border-white/[0.06] text-[11px] sm:text-xs">
          {[
            { id: 'ALL', label: 'All Alerts', count: alerts.length },
            { id: 'UNREAD', label: 'Unread', count: unreadAlertCount },
            {
              id: 'PREFERRED_SEATS',
              label: 'Seat Matches',
              count: alerts.filter(
                (a) => a.type === 'PREFERRED_SEATS_AVAILABLE' || a.type === 'PREFERRED_SEATS_FOUND'
              ).length,
            },
            {
              id: 'CINEMA_OPENED',
              label: 'Priority / New Theaters',
              count: alerts.filter(
                (a) =>
                  a.type === 'PREFERRED_CINEMA_OPENED' ||
                  a.type === 'PREFERRED_CINEMA_SHOW_ADDED' ||
                  a.type === 'ADVANCE_BOOKING_OPENED'
              ).length,
            },
            {
              id: 'SEATS_RELEASED',
              label: 'Seat Drops',
              count: alerts.filter((a) => a.type === 'SOLD_OUT_SEATS_RELEASED').length,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all flex items-center gap-1.5 ${
                filterType === tab.id
                  ? 'bg-cine-lime text-black font-semibold'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  filterType === tab.id ? 'bg-black/15 text-black font-bold' : 'bg-white/[0.06] text-zinc-300'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <div className="p-14 rounded-2xl bg-white/[0.02] text-center space-y-2">
            <BellRing className="w-8 h-8 text-zinc-500 mx-auto" />
            <h3 className="font-space font-semibold text-base text-cine-text">No alerts found in this category</h3>
            <p className="font-inter text-xs text-zinc-400 font-light">
              Click &quot;Run Live Scout&quot; above or track a movie on Discover to start monitoring seats.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              onClick={() => handleInspectAlert(alert)}
              className={`p-5 sm:p-6 rounded-2xl transition-all cursor-pointer flex flex-col md:flex-row gap-5 justify-between items-start md:items-center ${
                !alert.isRead
                  ? 'bg-[#15181f] hover:bg-[#1a1e26] shadow-brutal ring-1 ring-cine-lime/25'
                  : 'bg-white/[0.02] hover:bg-white/[0.04] opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex items-start gap-4 sm:gap-5">
                {alert.moviePoster && (
                  <div className="w-16 sm:w-20 aspect-[2/3] shrink-0 rounded-xl bg-zinc-900 overflow-hidden shadow-lg ring-1 ring-white/10">
                    <img
                      src={alert.moviePoster}
                      alt={alert.movieTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {getAlertBadge(alert.type)}
                    {!alert.isRead && (
                      <span className="w-2 h-2 rounded-full bg-cine-lime animate-ping" />
                    )}
                    <span className="text-[11px] font-mono text-zinc-500">
                      {alert.timestamp}
                    </span>
                  </div>

                  <h3 className="font-space font-semibold text-base sm:text-lg text-cine-text leading-snug hover:text-cine-lime transition-colors">
                    {alert.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-zinc-300 font-inter font-light max-w-2xl">
                    {alert.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-400 pt-1">
                    <span className="flex items-center gap-1.5 text-zinc-200 font-medium">
                      <Building2 className="w-3.5 h-3.5 text-cine-lime" />
                      {alert.cinemaName}
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span>{alert.showtime}</span>
                    <span className="text-zinc-600">•</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/[0.05] text-cine-lime font-mono text-[10px]">
                      {alert.format}
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-500">{alert.platform}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto shrink-0 gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-white/[0.05]">
                {alert.matchedSeats.length > 0 && alert.matchedSeats[0] !== 'TBD' ? (
                  <div className="text-left md:text-right font-inter">
                    <div className="text-[10px] text-zinc-500 uppercase">Seats Matched</div>
                    <div className="text-cine-lime font-space font-semibold text-base">
                      {alert.matchedSeats.join(', ')}
                    </div>
                    <div className="text-xs text-zinc-400">₹{alert.ticketPrice} per ticket</div>
                  </div>
                ) : (
                  <div className="text-left md:text-right text-xs text-zinc-500">
                    <div>Broadcast Alert</div>
                    <div className="text-zinc-300">Live Inventory</div>
                  </div>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInspectAlert(alert);
                  }}
                  className="py-2 px-4 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-semibold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect & Lock</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
