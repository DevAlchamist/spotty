'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { SupportedPlatform } from '@/types';
import {
  ShieldCheck,
  Radio,
  Bell,
  RefreshCw,
  Lock,
  User,
  Send,
  Volume2,
} from 'lucide-react';

export function AccountConnectionsView() {
  const {
    platforms,
    refreshPlatformPing,
    userProfile,
    toggleSignIn,
    updateNotificationSettings,
  } = useCinema();

  const [testingPingPlatform, setTestingPingPlatform] = useState<string | null>(null);

  const handleTestPing = (platformName: SupportedPlatform) => {
    setTestingPingPlatform(platformName);
    setTimeout(() => {
      refreshPlatformPing(platformName);
      setTestingPingPlatform(null);
    }, 600);
  };

  const getStatusBadge = (status: (typeof platforms)[0]['status']) => {
    switch (status) {
      case 'connected':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-cine-lime/15 text-cine-lime flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cine-lime animate-ping" />
            Operational Radar
          </span>
        );
      case 'demo_simulation':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-cine-violet/20 text-purple-200 flex items-center gap-1.5">
            <Radio className="w-2.5 h-2.5" />
            Demo Sandbox
          </span>
        );
      case 'restricted':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.05] text-zinc-400">
            Unavailable / No Public API
          </span>
        );
    }
  };

  return (
    <div className="space-y-9 pb-14 font-inter">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-b from-white/[0.035] via-[#121319]/90 to-[#0e1015] p-6 sm:p-8 shadow-brutal">
        <div className="flex items-center gap-2.5 mb-1">
          <ShieldCheck className="w-5 h-5 text-cine-lime" />
          <h1 className="font-space font-bold text-2xl sm:text-3xl tracking-tight text-cine-text">
            Account, API Bridges & Platform Connections
          </h1>
        </div>
        <p className="font-inter text-xs sm:text-sm text-zinc-400 font-light">
          Manage surveillance bridges, official ticket provider deep-links, and zero-latency notification dispatches.
        </p>
      </div>

      {/* Grid: User Profile Left, Notifications Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl bg-[#14161c]/85 p-6 sm:p-7 shadow-brutal flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-white/[0.06]">
              <h3 className="font-space font-semibold text-sm text-cine-text flex items-center gap-2">
                <User className="w-4 h-4 text-cine-lime" />
                <span>Operative Authentication Status</span>
              </h3>
              <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
                userProfile.isSignedIn
                  ? 'bg-cine-lime/15 text-cine-lime'
                  : 'bg-white/[0.05] text-zinc-400'
              }`}>
                {userProfile.isSignedIn ? 'Session Authenticated' : 'Guest Session'}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-zinc-800 overflow-hidden shrink-0 ring-1 ring-white/10 shadow-lg">
                {userProfile.avatarUrl ? (
                  <img
                    src={userProfile.avatarUrl}
                    alt={userProfile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-6 h-6 text-zinc-500" />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <h4 className="font-space font-semibold text-lg text-cine-text">{userProfile.name}</h4>
                <div className="font-mono text-xs text-zinc-400">{userProfile.email || 'Not signed in'}</div>
                <div className="text-[11px] font-mono text-cine-lime">
                  Surveillance Clearance: Level 4 (Pro)
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-400 max-w-xs font-light">
              Synchronize watchlists and custom seat rankings across desktop and mobile devices.
            </p>

            <button
              onClick={toggleSignIn}
              className={`py-2 px-5 rounded-full font-inter text-xs font-semibold transition-all ${
                userProfile.isSignedIn
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200'
                  : 'bg-cine-lime text-black hover:bg-white'
              }`}
            >
              {userProfile.isSignedIn ? 'Sign Out' : 'Sign In'}
            </button>
          </div>
        </div>

        {/* Real-time Notification Dispatch Settings */}
        <div className="lg:col-span-6 rounded-2xl bg-[#14161c]/85 p-6 sm:p-7 shadow-brutal space-y-5">
          <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.06]">
            <h3 className="font-space font-semibold text-sm text-cine-text flex items-center gap-2">
              <Bell className="w-4 h-4 text-cine-lime" />
              <span>Notification Dispatch Channels</span>
            </h3>
            <span className="font-mono text-[10px] text-cine-lime uppercase tracking-wider">Zero-Latency</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.025] hover:bg-white/[0.05] cursor-pointer transition-colors">
              <div className="flex items-center gap-3">
                <Radio className="w-4 h-4 text-cine-lime" />
                <div>
                  <div className="font-medium text-cine-text">Browser System Push Notification</div>
                  <div className="text-[11px] text-zinc-400 font-light">Desktop and mobile foreground notifications</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={userProfile.notificationSettings.browserPush}
                onChange={(e) => updateNotificationSettings({ browserPush: e.target.checked })}
                className="w-4 h-4 accent-[#C6FF3D]"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.025] hover:bg-white/[0.05] cursor-pointer transition-colors">
              <div className="flex items-center gap-3">
                <Volume2 className="w-4 h-4 text-cine-lime" />
                <div>
                  <div className="font-medium text-cine-text">Audio Radar Chime on Drop</div>
                  <div className="text-[11px] text-zinc-400 font-light">Play distinctive chime when preferred seats open</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={userProfile.notificationSettings.soundChime}
                onChange={(e) => updateNotificationSettings({ soundChime: e.target.checked })}
                className="w-4 h-4 accent-[#C6FF3D]"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.025] hover:bg-white/[0.05] cursor-pointer transition-colors">
              <div className="flex items-center gap-3">
                <Send className="w-4 h-4 text-cine-violet" />
                <div>
                  <div className="font-medium text-cine-text">Telegram Bot Direct Webhook</div>
                  <div className="text-[11px] text-zinc-400 font-light">Receive instant booking alert ping directly on Telegram</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={userProfile.notificationSettings.telegramWebhook}
                onChange={(e) => updateNotificationSettings({ telegramWebhook: e.target.checked })}
                className="w-4 h-4 accent-[#C6FF3D]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Connected Booking Platforms */}
      <div>
        <div className="mb-5 pb-3 border-b border-white/[0.06]">
          <h2 className="font-space font-bold text-lg tracking-tight text-cine-text">
            Connected Booking Platforms & Radar Bridges
          </h2>
          <p className="font-inter text-xs sm:text-sm text-zinc-400 font-light mt-1">
            Architectural boundary: Spotty uses modular providers to track showtime signals. Checkout and payment happen strictly on official provider systems.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {platforms.map((conn) => (
            <div
              key={conn.platform}
              className="rounded-2xl bg-[#14161c]/85 p-6 shadow-brutal flex flex-col justify-between space-y-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-space font-semibold text-base text-cine-text">
                    {conn.displayName}
                  </h3>
                  {getStatusBadge(conn.status)}
                </div>

                <div className="text-xs text-zinc-400 mb-3.5">
                  <span className="text-zinc-500 block text-[11px]">Coverage Targets</span>
                  <strong className="text-cine-text font-medium">{conn.coverageStatus}</strong>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.025] text-xs text-zinc-400 flex items-start gap-2.5 font-light">
                  <Lock className="w-3.5 h-3.5 text-cine-lime shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{conn.disclaimer}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-zinc-500 text-[10px] block">Ping</span>
                    <strong className="text-cine-lime font-mono">{conn.pingMs}ms</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px] block">Last Sync</span>
                    <span className="text-zinc-300 font-mono">{conn.lastSyncTime}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px] block">Cycle</span>
                    <span className="text-zinc-400 font-mono">{conn.scoutFrequency}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleTestPing(conn.platform)}
                  disabled={testingPingPlatform === conn.platform}
                  className="py-1.5 px-3.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-cine-text text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${testingPingPlatform === conn.platform ? 'animate-spin text-cine-lime' : ''}`}
                  />
                  <span>Test Ping</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
