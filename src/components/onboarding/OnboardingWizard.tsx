'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import {
  MapPin,
  Building2,
  Armchair,
  Bell,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Star,
  Check,
  Search,
  Sliders,
  DollarSign,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { RowZone, SeatZone, SeatCategory } from '@/types';

export function OnboardingWizard() {
  const {
    onboardingStep,
    setOnboardingStep,
    completeOnboarding,
    userProfile,
    updateLocation,
    cinemas,
    toggleFavoriteCinema,
    updateCinemaPriority,
    userPreferences,
    updatePreferences,
    updateNotificationSettings,
  } = useCinema();

  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [isSyncingLocation, setIsSyncingLocation] = useState(false);
  const [locationSyncSummary, setLocationSyncSummary] = useState<string | null>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [locationResults, setLocationResults] = useState<Array<{ name: string; address: string; lat: number; lng: number }>>([]);
  const [manualSearchCinema, setManualSearchCinema] = useState('');

  // Location presets
  const metroCities = [
    { city: 'Delhi NCR', state: 'Delhi', areas: ['Connaught Place', 'Chanakyapuri', 'Saket', 'Noida'], lat: 28.6139, lng: 77.209 },
    { city: 'Mumbai', state: 'Maharashtra', areas: ['Lower Parel', 'Bandra', 'Andheri', 'Navi Mumbai'], lat: 19.076, lng: 72.8777 },
    { city: 'Bengaluru', state: 'Karnataka', areas: ['Koramangala', 'Whitefield', 'Indiranagar'], lat: 12.9716, lng: 77.5946 },
    { city: 'Hyderabad', state: 'Telangana', areas: ['Hitec City', 'Banjara Hills', 'Gachibowli'], lat: 17.385, lng: 78.4867 },
    { city: 'Chennai', state: 'Tamil Nadu', areas: ['T. Nagar', 'Anna Nagar', 'Velachery'], lat: 13.0827, lng: 80.2707 },
    { city: 'Pune', state: 'Maharashtra', areas: ['Koregaon Park', 'Hinjewadi', 'Viman Nagar'], lat: 18.5204, lng: 73.8567 },
  ];

  const applyLocationAndSync = async (loc: {
    city: string;
    state: string;
    lat?: number;
    lng?: number;
    preferredAreas: string[];
    isAutoDetected: boolean;
  }) => {
    setIsSyncingLocation(true);
    setLocationSyncSummary(`Connecting to District MCP for ${loc.city}...`);
    const result = await updateLocation(loc);
    setIsSyncingLocation(false);
    setLocationSyncSummary(
      `✓ Live District sync complete for ${loc.city}: ${result.cinemasCount ?? 0} cinemas & ${result.moviesCount ?? 0} movies loaded.`
    );
  };

  const handleSearchPlaces = async (q: string) => {
    setLocationQuery(q);
    if (q.trim().length < 3) {
      setLocationResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/location?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setLocationResults(data.places || []);
      }
    } catch {
      setLocationResults([]);
    }
  };

  const handleDetectLocation = () => {
    setIsDetectingLocation(true);
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const revRes = await fetch(`/api/location?lat=${latitude}&lng=${longitude}`);
            const revData = await revRes.json();
            const resolved = revData.resolved || { city: 'Delhi NCR', state: 'Delhi', area: 'Central' };
            setIsDetectingLocation(false);
            await applyLocationAndSync({
              city: resolved.city,
              state: resolved.state,
              lat: latitude,
              lng: longitude,
              preferredAreas: [resolved.area],
              isAutoDetected: true,
            });
          } catch {
            setIsDetectingLocation(false);
            await applyLocationAndSync({
              city: 'Delhi NCR',
              state: 'Delhi',
              lat: latitude,
              lng: longitude,
              preferredAreas: ['Detected Location'],
              isAutoDetected: true,
            });
          }
        },
        async () => {
          setIsDetectingLocation(false);
          setLocationSyncSummary('Browser location permission was denied. Please search or select your city below.');
        },
        { timeout: 10000 }
      );
    } else {
      setIsDetectingLocation(false);
      setLocationSyncSummary('Geolocation is not supported in this browser. Please select or search your city below.');
    }
  };

  // Filter cinemas for current city
  const nearbyCinemas = cinemas.filter((c) =>
    c.city.toLowerCase().includes(userProfile.location.city.toLowerCase().split(' ')[0])
  );

  const displayedCinemas = nearbyCinemas.length > 0 ? nearbyCinemas : cinemas;

  return (
    <div className="min-h-screen bg-cine-bg text-cine-text p-4 sm:p-8 flex flex-col justify-center items-center select-none font-inter relative overflow-hidden">
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[680px] h-[420px] bg-cine-lime/[0.04] rounded-full blur-3xl" />
      <div className="w-full max-w-2xl rounded-2xl border border-white/[0.09] bg-[#13151b]/85 backdrop-blur-2xl shadow-brutal overflow-hidden relative z-10">
        {/* Progress Step Header */}
        <div className="border-b border-white/[0.07] bg-white/[0.02] p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cine-lime text-black flex items-center justify-center font-black text-xs shadow-brutal-sm">
              SP
            </div>
            <div>
              <h2 className="font-space font-bold text-sm uppercase tracking-wider text-cine-text">
                SURVEILLANCE ONBOARDING • STEP {onboardingStep} OF 5
              </h2>
              <div className="text-[10px] font-mono text-zinc-400">
                {onboardingStep === 1 && 'METRO LOCATION & PREFERRED AUDITORIUM AREAS'}
                {onboardingStep === 2 && 'TARGET CINEMAS & CHAIN PRIORITIZATION'}
                {onboardingStep === 3 && 'ALGORITHMIC SEAT SWEETSPOT & BUDGET'}
                {onboardingStep === 4 && 'INSTANT DISPATCH NOTIFICATION CHANNELS'}
                {onboardingStep === 5 && 'CONFIRMATION & SURVEILLANCE PROFILE'}
              </div>
            </div>
          </div>

          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-cine-lime/10 border border-cine-lime/30 text-cine-lime font-semibold">
            {Math.round((onboardingStep / 5) * 100)}%
          </span>
        </div>

        {/* Content Body Based on Step */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* STEP 1: LOCATION PREFERENCES */}
          {onboardingStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="font-space font-black text-xl uppercase text-cine-text">
                  WHERE DO YOU USUALLY WATCH MOVIES?
                </h3>
                <p className="font-mono text-xs text-zinc-400 mt-1">
                  Spotty uses your location to monitor local cinema clusters rather than querying the entire country.
                </p>
              </div>

              {/* Automatic Location Detection */}
              <button
                onClick={handleDetectLocation}
                disabled={isDetectingLocation || isSyncingLocation}
                className="w-full py-3 px-4 bg-cine-secondary hover:bg-zinc-800 border border-cine-border hover:border-cine-lime text-xs font-mono font-bold text-cine-text flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              >
                <MapPin className="w-4 h-4 text-cine-lime" />
                <span>
                  {isDetectingLocation
                    ? 'DETECTING COORDINATES VIA BROWSER GPS...'
                    : isSyncingLocation
                    ? `SYNCING DISTRICT CINEMAS & MOVIES FOR ${userProfile.location.city.toUpperCase()}...`
                    : userProfile.location.isAutoDetected
                    ? `DETECTED: ${userProfile.location.city} (${userProfile.location.preferredAreas?.[0] || 'GPS'})`
                    : 'USE PRECISE AUTO-LOCATION DETECTION (GPS)'}
                </span>
              </button>

              {/* Search Any City / Locality via District MCP */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono uppercase text-zinc-400">
                  Or search your city / neighborhood on District:
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Type a city or locality (e.g. Bandra, Pune, Indiranagar, Jaipur)..."
                    value={locationQuery}
                    onChange={(e) => handleSearchPlaces(e.target.value)}
                    className="w-full bg-cine-secondary border border-cine-border pl-9 pr-3 py-2 text-xs font-mono text-cine-text focus:outline-none focus:border-cine-lime"
                  />
                </div>
                {locationResults.length > 0 && (
                  <div className="border border-cine-border bg-cine-secondary max-h-36 overflow-y-auto divide-y divide-cine-border/50">
                    {locationResults.slice(0, 6).map((place, idx) => (
                      <button
                        key={`${place.name}-${idx}`}
                        type="button"
                        onClick={() => {
                          setLocationQuery(place.name);
                          setLocationResults([]);
                          applyLocationAndSync({
                            city: place.name,
                            state: place.address,
                            lat: place.lat,
                            lng: place.lng,
                            preferredAreas: [place.name],
                            isAutoDetected: false,
                          });
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-mono hover:bg-[#1b2612] flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-white">{place.name}</div>
                          <div className="text-[10px] text-zinc-400 truncate max-w-md">{place.address}</div>
                        </div>
                        <span className="text-[10px] text-cine-lime uppercase">SELECT</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Metro Cities Selection */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-2">
                  Or pick a major metro hub:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {metroCities.map((item) => {
                    const isSelected = userProfile.location.city === item.city;
                    return (
                      <button
                        key={item.city}
                        onClick={() =>
                          applyLocationAndSync({
                            city: item.city,
                            state: item.state,
                            lat: item.lat,
                            lng: item.lng,
                            preferredAreas: item.areas,
                            isAutoDetected: false,
                          })
                        }
                        className={`p-3 text-left border transition-all ${
                          isSelected
                            ? 'bg-[#1b2612] border-cine-lime text-cine-text shadow-sm'
                            : 'bg-cine-secondary border-cine-border text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="font-space font-bold text-xs uppercase flex items-center justify-between">
                          <span className={isSelected ? 'text-cine-lime' : ''}>{item.city}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-cine-lime" />}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500 mt-1 truncate">
                          {item.areas.join(' • ')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {locationSyncSummary && (
                <div className="p-3 bg-[#14200d] border border-cine-lime/50 font-mono text-xs text-cine-lime">
                  {locationSyncSummary}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: PREFERRED CINEMAS */}
          {onboardingStep === 2 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-space font-black text-xl uppercase text-cine-text">
                    SELECT YOUR FAVOURITE CINEMAS
                  </h3>
                  <p className="font-mono text-xs text-zinc-400 mt-1">
                    Live District auditoriums in <strong className="text-white">{userProfile.location.city}</strong> ({cinemas.length} found).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    applyLocationAndSync({
                      city: userProfile.location.city,
                      state: userProfile.location.state,
                      lat: userProfile.location.lat,
                      lng: userProfile.location.lng,
                      preferredAreas: userProfile.location.preferredAreas,
                      isAutoDetected: userProfile.location.isAutoDetected,
                    })
                  }
                  disabled={isSyncingLocation}
                  className="px-3 py-1.5 bg-cine-secondary border border-cine-border hover:border-cine-lime text-[10px] font-mono text-cine-lime uppercase"
                >
                  {isSyncingLocation ? 'FETCHING...' : 'REFRESH LIVE CINEMAS'}
                </button>
              </div>

              {/* Quick Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Filter cinemas by name or locality..."
                  value={manualSearchCinema}
                  onChange={(e) => setManualSearchCinema(e.target.value)}
                  className="w-full bg-cine-secondary border border-cine-border pl-9 pr-3 py-2 text-xs font-mono text-cine-text focus:outline-none focus:border-cine-lime"
                />
              </div>

              {/* List of Cinemas */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {displayedCinemas
                  .filter((c) => c.name.toLowerCase().includes(manualSearchCinema.toLowerCase()))
                  .map((cinema) => (
                    <div
                      key={cinema.id}
                      className={`p-3 border flex items-center justify-between transition-all ${
                        cinema.isFavorite
                          ? 'bg-[#182310] border-cine-lime'
                          : 'bg-cine-secondary border-cine-border opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleFavoriteCinema(cinema.id)}
                          className={`p-1.5 border ${
                            cinema.isFavorite
                              ? 'bg-cine-lime text-black border-black'
                              : 'bg-cine-card text-zinc-500 border-cine-border'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${cinema.isFavorite ? 'fill-black' : ''}`} />
                        </button>

                        <div>
                          <h4 className="font-space font-bold text-xs text-cine-text">
                            {cinema.name}
                          </h4>
                          <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-2">
                            <span>{cinema.locality}</span>
                            <span>•</span>
                            <span className="text-cine-lime">{cinema.distanceKm} km</span>
                            <span>•</span>
                            <span className="text-zinc-500">{cinema.bookingPlatform}</span>
                          </div>
                        </div>
                      </div>

                      {cinema.isFavorite && (
                        <div className="flex items-center gap-1 font-mono text-[10px]">
                          <span className="text-zinc-400 uppercase">PRIORITY:</span>
                          <select
                            value={cinema.priorityRank}
                            onChange={(e) => updateCinemaPriority(cinema.id, Number(e.target.value))}
                            className="bg-cine-card border border-cine-border text-cine-lime px-1.5 py-0.5 focus:outline-none font-bold"
                          >
                            <option value={1}>#1 Primary</option>
                            <option value={2}>#2 Secondary</option>
                            <option value={3}>#3 Tertiary</option>
                          </select>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* STEP 3: SEAT PREFERENCES */}
          {onboardingStep === 3 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-space font-black text-xl uppercase text-cine-text">
                  CONFIGURE SEATING SWEETSPOT
                </h3>
                <p className="font-mono text-xs text-zinc-400 mt-1">
                  Spotty looks for the best available seats matching your sightline, elevation, and price threshold.
                </p>
              </div>

              {/* Rows Elevation */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1.5">
                  Preferred Row Elevation
                </label>
                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  {[
                    { id: 'middle-back' as RowZone, label: 'Middle-Back', desc: 'Acoustic Sweetspot' },
                    { id: 'middle' as RowZone, label: 'Middle Rows', desc: 'Center Screen Sightline' },
                    { id: 'back' as RowZone, label: 'Back Rows', desc: 'Elevated Wide View' },
                  ].map((row) => {
                    const isSelected = userPreferences.preferredRows.includes(row.id);
                    return (
                      <button
                        key={row.id}
                        onClick={() => {
                          if (isSelected && userPreferences.preferredRows.length === 1) return;
                          updatePreferences({
                            preferredRows: isSelected
                              ? userPreferences.preferredRows.filter((r) => r !== row.id)
                              : [...userPreferences.preferredRows, row.id],
                          });
                        }}
                        className={`p-2.5 text-left border ${
                          isSelected ? 'bg-[#182310] border-cine-lime text-white' : 'bg-cine-secondary border-cine-border text-zinc-400'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between text-[11px]">
                          <span className={isSelected ? 'text-cine-lime' : ''}>{row.label}</span>
                          {isSelected && <Check className="w-3 h-3 text-cine-lime" />}
                        </div>
                        <div className="text-[9px] text-zinc-500 mt-0.5">{row.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seat Position & Count */}
              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div>
                  <label className="block text-[10px] uppercase text-zinc-400 mb-1.5">
                    Horizontal Sightline
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'center' as SeatZone, label: 'True Center' },
                      { id: 'center-aisle' as SeatZone, label: 'Center-Aisle' },
                    ].map((pos) => {
                      const isSelected = userPreferences.preferredSeatPositions.includes(pos.id);
                      return (
                        <button
                          key={pos.id}
                          onClick={() => updatePreferences({ preferredSeatPositions: [pos.id] })}
                          className={`py-2 text-center border font-bold text-[11px] ${
                            isSelected ? 'bg-cine-lime text-black border-black' : 'bg-cine-secondary text-zinc-400 border-cine-border'
                          }`}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-zinc-400 mb-1.5">
                    Ticket Count (Mandatory Adjacent)
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((count) => (
                      <button
                        key={count}
                        onClick={() => updatePreferences({ seatCount: count })}
                        className={`py-2 text-center border font-bold text-[11px] ${
                          userPreferences.seatCount === count
                            ? 'bg-cine-lime text-black border-black'
                            : 'bg-cine-secondary text-zinc-400 border-cine-border'
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Budget Ceiling Slider */}
              <div className="p-3 bg-cine-secondary border border-cine-border font-mono text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400 uppercase">Maximum Price Per Ticket:</span>
                  <strong className="text-cine-lime font-bold text-sm">₹{userPreferences.maxTicketPrice}</strong>
                </div>
                <input
                  type="range"
                  min="250"
                  max="1200"
                  step="50"
                  value={userPreferences.maxTicketPrice}
                  onChange={(e) => updatePreferences({ maxTicketPrice: Number(e.target.value) })}
                  className="w-full accent-[#C6FF3D]"
                />
              </div>
            </div>
          )}

          {/* STEP 4: NOTIFICATION PREFERENCES */}
          {onboardingStep === 4 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-space font-black text-xl uppercase text-cine-text">
                  NOTIFICATIONS & ZERO-LATENCY ALERTS
                </h3>
                <p className="font-mono text-xs text-zinc-400 mt-1">
                  Decide what triggers an alert. Even if browser notifications are denied, alerts appear inside your dashboard.
                </p>
              </div>

              <div className="space-y-2.5 font-mono text-xs">
                {[
                  {
                    key: 'advanceBookingOpened' as const,
                    title: 'Advance Booking Has Opened',
                    desc: 'Instant notice when tickets are unlocked for a tracked release.',
                  },
                  {
                    key: 'preferredSeatsAvailable' as const,
                    title: 'Preferred Seats Are Available',
                    desc: 'Triggered when middle-row centre seats match your criteria.',
                  },
                  {
                    key: 'soldOutSeatsReleased' as const,
                    title: 'Cancellation Drops Detected',
                    desc: 'When seats unexpectedly become available on a sold-out show.',
                  },
                  {
                    key: 'lowerPriceOptionAppeared' as const,
                    title: 'Matching Lower-Priced Option Appears',
                    desc: 'Alert if an alternative showtime opens under your price ceiling.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="p-3 bg-cine-secondary border border-cine-border flex items-center justify-between cursor-pointer hover:border-zinc-500"
                  >
                    <div>
                      <div className="font-bold text-cine-text text-xs">{item.title}</div>
                      <div className="text-[10px] text-zinc-400">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={userProfile.notificationSettings[item.key]}
                      onChange={(e) => updateNotificationSettings({ [item.key]: e.target.checked })}
                      className="w-4 h-4 accent-[#C6FF3D]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW PREFERENCES */}
          {onboardingStep === 5 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-space font-black text-xl uppercase text-cine-text">
                  YOUR SURVEILLANCE PROFILE SUMMARY
                </h3>
                <p className="font-mono text-xs text-zinc-400 mt-1">
                  Review your configured radar settings. You can edit any parameter or continue straight to the dashboard.
                </p>
              </div>

              <div className="p-4 bg-cine-secondary border border-cine-border space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-cine-border/60 pb-2">
                  <span className="text-zinc-400">Target Metro Location:</span>
                  <strong className="text-white">{userProfile.location.city} ({userProfile.location.state})</strong>
                </div>

                <div className="flex items-center justify-between border-b border-cine-border/60 pb-2">
                  <span className="text-zinc-400">Favourite Cinemas:</span>
                  <strong className="text-cine-lime">{cinemas.filter((c) => c.isFavorite).length} Selected</strong>
                </div>

                <div className="flex items-center justify-between border-b border-cine-border/60 pb-2">
                  <span className="text-zinc-400">Preferred Position:</span>
                  <strong className="text-white">Middle Rows / Geometrical Center</strong>
                </div>

                <div className="flex items-center justify-between border-b border-cine-border/60 pb-2">
                  <span className="text-zinc-400">Budget Ceiling:</span>
                  <strong className="text-cine-lime">Max ₹{userPreferences.maxTicketPrice} / ticket</strong>
                </div>

                <div className="flex items-center justify-between border-b border-cine-border/60 pb-2">
                  <span className="text-zinc-400">Ticket Quantity:</span>
                  <strong className="text-white">{userPreferences.seatCount} Adjacent Seats</strong>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Live Notifications:</span>
                  <strong className="text-cine-lime">Enabled (Real-time Scout)</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Navigation Footer */}
        <div className="border-t border-white/[0.07] bg-white/[0.02] p-4 sm:px-6 flex items-center justify-between">
          {onboardingStep > 1 ? (
            <button
              onClick={() => setOnboardingStep(onboardingStep - 1)}
              className="px-4 py-2 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 font-mono text-xs uppercase border border-white/10 flex items-center gap-1.5 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <button
              onClick={() => completeOnboarding()}
              className="text-zinc-500 hover:text-white text-xs font-mono uppercase transition-colors"
            >
              Skip Setup (Use Defaults)
            </button>
          )}

          {onboardingStep < 5 ? (
            <button
              onClick={() => setOnboardingStep(onboardingStep + 1)}
              className="px-5 py-2.5 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-brutal-sm transition-all"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={() => completeOnboarding()}
              className="px-6 py-3 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-brutal-lime transition-all"
            >
              <span>CONTINUE TO DASHBOARD</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
