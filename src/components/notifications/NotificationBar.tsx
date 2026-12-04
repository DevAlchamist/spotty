'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Bell,
} from 'lucide-react';

export function NotificationBar() {
  const {
    activeNotifications,
    alerts,
    unreadAlertCount,
    dismissNotification,
    markAllAlertsAsRead,
    markAlertAsRead,
    notificationSoundEnabled,
    setNotificationSoundEnabled,
    osNotificationPermission,
    requestOsNotificationPermission,
    showtimes,
    movies,
    setInspectedMovie,
    setInspectedBookingOpportunity,
    setActiveTab,
    inspectedMovie,
  } = useCinema();

  const [activeIndex, setActiveIndex] = useState(0);

  // Show either live popped alerts or latest unread alerts on desktop & mobile
  const unreadAlerts = alerts.filter((a) => !a.isRead);
  const displayQueue =
    activeNotifications.length > 0 ? activeNotifications : unreadAlerts.slice(0, 5);

  const safeIndex = displayQueue.length > 0 ? activeIndex % displayQueue.length : 0;
  const currentAlert = displayQueue[safeIndex] || null;

  // Hide bar completely if no unread alerts and user already enabled/handled notifications
  if (!currentAlert && osNotificationPermission !== 'default') {
    return null;
  }

  const handleInspect = () => {
    if (!currentAlert) return;
    markAlertAsRead(currentAlert.id);
    const matchingShowtime = showtimes.find((s) => s.movieId === currentAlert.movieId);
    if (matchingShowtime) {
      setInspectedBookingOpportunity(matchingShowtime);
    } else {
      const parentMovie = movies.find((m) => m.id === currentAlert.movieId);
      if (parentMovie) {
        setInspectedMovie(parentMovie);
      } else {
        setActiveTab('alerts');
      }
    }
  };

  // Compact permission opt-in strip when no alerts are active yet (hidden on mobile map view to keep 3D map spacious)
  if (!currentAlert) {
    return (
      <div
        className={`w-full border-b border-white/[0.06] bg-[#0e1016]/90 backdrop-blur-xl px-3 sm:px-6 lg:px-8 py-1.5 sm:py-2 items-center justify-between gap-2 text-[11px] font-mono z-20 ${
          inspectedMovie ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="flex items-center gap-2 text-zinc-300 min-w-0">
          <Bell className="w-3.5 h-3.5 text-cine-lime shrink-0" />
          <span className="truncate text-[10.5px] sm:text-[11px]">
            Enable Spotty live seat alerts
            <span className="hidden sm:inline"> for mobile &amp; desktop openings.</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => requestOsNotificationPermission()}
            className="px-2.5 sm:px-3 py-1 rounded-full bg-cine-lime text-black font-semibold text-[9.5px] sm:text-[10px] uppercase hover:bg-white transition-colors"
          >
            ENABLE
          </button>
          <button
            type="button"
            onClick={() => setNotificationSoundEnabled(!notificationSoundEnabled)}
            title={notificationSoundEnabled ? 'Mute alert chime' : 'Enable alert chime'}
            className="p-1 rounded-full bg-white/[0.05] text-zinc-300 hover:text-white border border-white/10"
          >
            {notificationSoundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-cine-lime" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
            )}
          </button>
        </div>
      </div>
    );
  }

  const badgeLabel =
    currentAlert.type === 'SOLD_OUT_SEATS_RELEASED'
      ? 'NEW SEATS'
      : currentAlert.type === 'ADVANCE_BOOKING_OPENED'
      ? 'NEW THEATER'
      : currentAlert.type === 'PREFERRED_CINEMA_OPENED' ||
        currentAlert.type === 'PREFERRED_CINEMA_SHOW_ADDED' ||
        currentAlert.type === 'ADVANCE_BOOKING_OPEN'
      ? 'PRIORITY THEATER'
      : 'SEAT MATCH';

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full z-20 border-b border-cine-lime/35 bg-gradient-to-r from-emerald-950/85 via-[#131720]/95 to-[#13151c]/95 backdrop-blur-2xl px-3 sm:px-6 lg:px-8 py-1.5 sm:py-2.5 transition-all"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        {/* Left Alert Payload */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-cine-lime/15 border border-cine-lime/45 flex items-center justify-center shrink-0">
            <BellRing className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cine-lime animate-pulse" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-cine-lime text-black font-mono text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider shrink-0">
                {badgeLabel}
              </span>
              <span className="font-space font-semibold text-xs sm:text-sm text-white truncate">
                {currentAlert.title}
              </span>
              {unreadAlertCount > 1 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-zinc-200 font-mono text-[9px] shrink-0">
                  {safeIndex + 1}/{displayQueue.length}
                </span>
              )}
            </div>

            <p className="hidden sm:flex font-mono text-[11px] text-zinc-300 mt-0.5 truncate items-center gap-1.5">
              <MapPin className="w-3 h-3 text-cine-lime shrink-0" />
              <span className="truncate">{currentAlert.description}</span>
              {currentAlert.matchedSeats?.length > 0 && currentAlert.matchedSeats[0] !== 'TBD' && (
                <strong className="text-cine-lime shrink-0">
                  • {currentAlert.matchedSeats.slice(0, 3).join(', ')} (₹{currentAlert.ticketPrice})
                </strong>
              )}
            </p>
          </div>
        </div>

        {/* Right Mobile & Desktop Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {displayQueue.length > 1 && (
            <div className="hidden sm:flex items-center rounded-full bg-white/[0.05] border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + displayQueue.length) % displayQueue.length)
                }
                aria-label="Previous alert"
                className="p-1 text-zinc-300 hover:text-white"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % displayQueue.length)}
                aria-label="Next alert"
                className="p-1 text-zinc-300 hover:text-white"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleInspect}
            className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-cine-lime hover:bg-white text-black font-space font-bold text-[9.5px] sm:text-[11px] uppercase tracking-wider flex items-center gap-1 transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            <span>VIEW</span>
          </button>

          {currentAlert.deepLinkUrl && (
            <a
              href={currentAlert.deepLinkUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:flex px-2.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono text-[10px] uppercase items-center gap-1 transition-colors"
            >
              <span>BOOK</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setNotificationSoundEnabled(!notificationSoundEnabled)}
            title={notificationSoundEnabled ? 'Mute sound alerts' : 'Unmute sound alerts'}
            className="hidden sm:flex p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            {notificationSoundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-cine-lime" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
            )}
          </button>

          {displayQueue.length > 1 && (
            <button
              type="button"
              onClick={markAllAlertsAsRead}
              className="px-2 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-[9.5px] font-mono text-zinc-300 hover:text-white transition-colors"
              title="Mark all unread alerts as read"
            >
              CLEAR
            </button>
          )}

          <button
            type="button"
            onClick={() => dismissNotification(currentAlert.id)}
            aria-label="Dismiss notification"
            className="p-1 sm:p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
