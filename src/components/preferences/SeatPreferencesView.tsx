'use client';

import React, { useState, useMemo } from 'react';
import { useCinema } from '@/context/CinemaContext';
import {
  RowZone,
  SeatZone,
  MovieFormat,
  Seat,
} from '@/types';
import { generateCinemaHall, DEFAULT_HALL_CONFIG } from '@/services/seatIntelligence';
import {
  Armchair,
  Check,
  RotateCcw,
  Sparkles,
  Sliders,
  Info,
  DollarSign,
  Maximize2,
  Layers,
  Building2,
  Users,
} from 'lucide-react';

export function SeatPreferencesView() {
  const { userPreferences, updatePreferences, resetPreferences, cinemas } = useCinema();

  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [selectedSimulationVenue, setSelectedSimulationVenue] = useState(cinemas[0]?.id || 'cin_01');
  const [showMobileSimulator, setShowMobileSimulator] = useState(false);

  // Generate simulated seat map based on user's current preferences
  const hallSimulation = useMemo(() => {
    return generateCinemaHall(`venue_${selectedSimulationVenue}_sim`, userPreferences, DEFAULT_HALL_CONFIG);
  }, [selectedSimulationVenue, userPreferences]);

  const rowZones: { id: RowZone; label: string; desc: string }[] = [
    { id: 'back', label: 'Back Rows', desc: 'Higher elevation, wide overview' },
    { id: 'middle-back', label: 'Middle-Back', desc: 'Optimal acoustic & visual sweet spot' },
    { id: 'middle', label: 'Middle Rows', desc: 'Direct center field-of-view' },
    { id: 'front', label: 'Front Rows', desc: 'Close immersion, high peripheral fill' },
  ];

  const horizontalZones: { id: SeatZone; label: string; desc: string }[] = [
    { id: 'center', label: 'Geometrical Center', desc: 'True zero azimuth alignment' },
    { id: 'center-aisle', label: 'Center-Aisle', desc: 'Slightly offset, convenient egress' },
    { id: 'aisle', label: 'Aisle Seats', desc: 'Quick exit, leg room freedom' },
    { id: 'wings', label: 'Wing Seats', desc: 'Outer peripheral sightlines' },
  ];

  const allFormats: MovieFormat[] = [
    'IMAX 70mm',
    'IMAX Laser',
    'Dolby Cinema',
    '4DX',
    'RealD 3D',
    '2D 4K',
  ];

  const toggleRowZone = (zone: RowZone) => {
    if (userPreferences.preferredRows.includes(zone)) {
      if (userPreferences.preferredRows.length === 1) return; // keep at least 1
      updatePreferences({ preferredRows: userPreferences.preferredRows.filter((r) => r !== zone) });
    } else {
      updatePreferences({ preferredRows: [...userPreferences.preferredRows, zone] });
    }
  };

  const toggleHorizontalZone = (zone: SeatZone) => {
    if (userPreferences.preferredSeatPositions.includes(zone)) {
      if (userPreferences.preferredSeatPositions.length === 1) return;
      updatePreferences({
        preferredSeatPositions: userPreferences.preferredSeatPositions.filter((p) => p !== zone),
      });
    } else {
      updatePreferences({
        preferredSeatPositions: [...userPreferences.preferredSeatPositions, zone],
      });
    }
  };

  const toggleFormat = (fmt: MovieFormat) => {
    if (userPreferences.preferredFormats.includes(fmt)) {
      if (userPreferences.preferredFormats.length === 1) return;
      updatePreferences({
        preferredFormats: userPreferences.preferredFormats.filter((f) => f !== fmt),
      });
    } else {
      updatePreferences({
        preferredFormats: [...userPreferences.preferredFormats, fmt],
      });
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="rounded-2xl bg-gradient-to-b from-white/[0.035] via-[#121319]/90 to-[#0e1015] p-6 sm:p-8 shadow-brutal">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <Armchair className="w-5 h-5 text-cine-lime" />
              <h1 className="font-space font-bold text-2xl sm:text-3xl tracking-tight text-cine-text">
                Seat Intelligence Engine & Preferences
              </h1>
            </div>
            <p className="font-inter text-xs sm:text-sm text-zinc-400 font-light">
              Configure algorithmic seat prioritization. Spotty scores every auditorium seat against optical axis, vertical elevation, and ticket price ceilings.
            </p>
          </div>

          <button
            onClick={resetPreferences}
            className="py-2 px-4 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 hover:text-white font-inter text-xs flex items-center gap-2 transition-all self-start md:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default Sweetspot</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Controls Left, Live Simulator Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-inter">
        {/* Left Column: Preference Configuration Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* 1. Ticket Count & Price Ceiling */}
          <div className="rounded-2xl bg-[#14161c]/85 p-6 shadow-brutal space-y-5">
            <h3 className="font-space font-semibold text-sm text-cine-text flex items-center justify-between">
              <span>Party Size & Budget Ceiling</span>
              <span className="font-mono text-cine-lime/90 text-[11px]">01</span>
            </h3>

            {/* Seat count selector */}
            <div>
              <label className="block text-xs text-zinc-400 mb-2.5">
                Number of Contiguous Seats: <strong className="text-cine-lime">{userPreferences.seatCount} seats</strong>
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 6].map((count) => (
                  <button
                    key={count}
                    onClick={() => updatePreferences({ seatCount: count })}
                    className={`py-2 rounded-xl text-xs font-mono transition-all ${
                      userPreferences.seatCount === count
                        ? 'bg-cine-lime text-black font-semibold shadow-sm'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    {count} {count === 1 ? 'seat' : 'seats'}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Ticket Price Slider */}
            <div className="pt-3 border-t border-white/[0.06]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-zinc-400">Maximum Price Threshold</span>
                <span className="text-cine-lime font-space font-bold text-base">₹{userPreferences.maxTicketPrice}</span>
              </div>
              <input
                type="range"
                min="250"
                max="1500"
                step="50"
                value={userPreferences.maxTicketPrice}
                onChange={(e) => updatePreferences({ maxTicketPrice: Number(e.target.value) })}
                className="w-full accent-[#C6FF3D] cursor-pointer bg-zinc-800"
              />
              <div className="flex justify-between text-[10px] font-mono text-zinc-500 mt-1.5">
                <span>₹250 (Standard)</span>
                <span>₹750 (Prime IMAX)</span>
                <span>₹1,500 (Director&apos;s Cut)</span>
              </div>
            </div>
          </div>

          {/* 2. Vertical Elevation (Row Zones) */}
          <div className="rounded-2xl bg-[#14161c]/85 p-6 shadow-brutal space-y-3.5">
            <h3 className="font-space font-semibold text-sm text-cine-text flex items-center justify-between">
              <span>Preferred Row Elevation</span>
              <span className="font-mono text-cine-lime/90 text-[11px]">02</span>
            </h3>
            <p className="text-xs text-zinc-400 font-light">
              Select one or more vertical tiers to target. Spotty prioritizes middle-back rows for optimal eye-level perspective.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {rowZones.map((zone) => {
                const isSelected = userPreferences.preferredRows.includes(zone.id);
                return (
                  <button
                    key={zone.id}
                    onClick={() => toggleRowZone(zone.id)}
                    className={`p-3.5 rounded-xl text-left transition-all ${
                      isSelected
                        ? 'bg-cine-lime/12 ring-1 ring-cine-lime/45 text-cine-text'
                        : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={isSelected ? 'text-cine-lime' : ''}>{zone.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-cine-lime" />}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-1 leading-snug font-light">{zone.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Horizontal Sightline Alignment */}
          <div className="rounded-2xl bg-[#14161c]/85 p-6 shadow-brutal space-y-3.5">
            <h3 className="font-space font-semibold text-sm text-cine-text flex items-center justify-between">
              <span>Horizontal Sightline Sweetspot</span>
              <span className="font-mono text-cine-lime/90 text-[11px]">03</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              {horizontalZones.map((zone) => {
                const isSelected = userPreferences.preferredSeatPositions.includes(zone.id);
                return (
                  <button
                    key={zone.id}
                    onClick={() => toggleHorizontalZone(zone.id)}
                    className={`p-3.5 rounded-xl text-left transition-all ${
                      isSelected
                        ? 'bg-cine-lime/12 ring-1 ring-cine-lime/45 text-cine-text'
                        : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={isSelected ? 'text-cine-lime' : ''}>{zone.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-cine-lime" />}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-1 leading-snug font-light">{zone.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Prioritization Ranking Mode */}
          <div className="rounded-2xl bg-[#14161c]/85 p-6 shadow-brutal space-y-3.5">
            <h3 className="font-space font-semibold text-sm text-cine-text flex items-center justify-between">
              <span>Algorithm Weighting Criteria</span>
              <span className="font-mono text-cine-lime/90 text-[11px]">04</span>
            </h3>

            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { id: 'position_first', label: 'Position First', desc: 'Best visual axis over price' },
                { id: 'balanced', label: 'Balanced', desc: 'Weighted 50/50 ratio' },
                { id: 'price_first', label: 'Price First', desc: 'Best seat under low budget' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => updatePreferences({ priorityMode: mode.id as any })}
                  className={`p-3 rounded-xl text-center transition-all ${
                    userPreferences.priorityMode === mode.id
                      ? 'bg-cine-lime text-black font-semibold shadow-sm'
                      : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="font-semibold text-[11px]">{mode.label}</div>
                  <div className={`text-[10px] mt-1 leading-tight ${userPreferences.priorityMode === mode.id ? 'text-black/75' : 'text-zinc-500'}`}>
                    {mode.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Simulator Toggle Button */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setShowMobileSimulator((v) => !v)}
            className="w-full py-2.5 px-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-cine-lime font-mono text-xs uppercase flex items-center justify-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{showMobileSimulator ? 'Hide Live Hall Simulator' : 'Preview Live Seat Map Simulator'}</span>
          </button>
        </div>

        {/* Right Column: Interactive Seat Map Simulator */}
        <div className={`${showMobileSimulator ? 'block' : 'hidden lg:block'} lg:col-span-7 space-y-4`}>
          <div className="rounded-2xl bg-[#14161c]/90 p-6 shadow-brutal">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4 mb-4">
              <div>
                <h3 className="font-space font-semibold text-base text-cine-text tracking-tight flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cine-lime" />
                  <span>Auditorium Seat Map Simulator</span>
                </h3>
                <p className="text-xs text-zinc-400 font-light mt-0.5">
                  Visual projection with dynamic scoring for each coordinate.
                </p>
              </div>

              <select
                value={selectedSimulationVenue}
                onChange={(e) => setSelectedSimulationVenue(e.target.value)}
                className="rounded-full bg-white/[0.05] border border-white/[0.09] text-cine-text text-xs font-inter px-3.5 py-1.5 focus:outline-none focus:border-cine-lime/50"
              >
                {cinemas.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#121318]">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Visual Curved Cinema Screen */}
            <div className="relative py-4 flex flex-col items-center">
              <div className="w-4/5 h-2.5 bg-gradient-to-r from-transparent via-cine-lime/50 to-transparent rounded-t-full border-t-2 border-cine-lime/70 shadow-[0_-6px_20px_rgba(198,255,61,0.22)]" />
              <span className="font-mono text-[9.5px] tracking-[0.25em] text-zinc-500 uppercase mt-2">
                70MM DUAL-LASER IMAX CURVED SCREEN
              </span>
            </div>

            {/* Seat Map Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 py-2.5 border-y border-white/[0.05] text-[11px] text-zinc-400">
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 rounded-[3px] bg-cine-lime shadow-sm" />
                <span className="text-cine-lime font-medium">Top Recommended</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 rounded-[3px] bg-cine-violet" />
                <span className="text-purple-300 font-medium">Closest Alternative</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 rounded-[3px] bg-zinc-700" />
                <span>Available</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 rounded-[3px] bg-zinc-900 opacity-60" />
                <span className="text-zinc-500">Booked / Locked</span>
              </div>
            </div>

            {/* Interactive Auditorium Grid */}
            <div className="overflow-x-auto py-6 px-2 flex justify-center">
              <div className="inline-block space-y-1.5 min-w-[500px]">
                {DEFAULT_HALL_CONFIG.rows.map((row) => {
                  const rowSeats = hallSimulation.seats.filter((s) => s.row === row);
                  const isTopMatchRow = hallSimulation.bestMatches[0]?.some((s) => s.row === row);
                  const tier = DEFAULT_HALL_CONFIG.tierMap[row];

                  return (
                    <div key={row} className="flex items-center gap-2">
                      {/* Row Label */}
                      <span className="w-6 font-mono font-bold text-xs text-zinc-400 text-center shrink-0">
                        {row}
                      </span>

                      {/* Row Seats */}
                      <div className="flex items-center gap-1">
                        {rowSeats.map((seat) => {
                          const isRecommended = seat.status === 'recommended';
                          const isAlternative = hallSimulation.closestAlternative?.some((s) => s.id === seat.id);
                          const isSelected = selectedSeat?.id === seat.id;
                          const isBooked = seat.status === 'booked';
                          const isHeld = seat.status === 'held';

                          // Aisle separator
                          const isAisle = DEFAULT_HALL_CONFIG.aisleAfterCols.includes(seat.col);

                          let seatClasses =
                            'w-5 h-5 text-[9px] font-mono flex items-center justify-center transition-all cursor-pointer select-none';

                          if (isRecommended) {
                            seatClasses +=
                              ' bg-cine-lime text-black font-black border border-black shadow-[0_0_8px_#C6FF3D] animate-pulse';
                          } else if (isAlternative) {
                            seatClasses +=
                              ' bg-cine-violet text-white font-bold border border-white shadow-sm';
                          } else if (isSelected) {
                            seatClasses += ' bg-white text-black font-bold border-2 border-cine-lime scale-125 z-10';
                          } else if (isBooked) {
                            seatClasses +=
                              ' bg-zinc-950 text-zinc-700 border border-zinc-900 cursor-not-allowed opacity-50';
                          } else if (isHeld) {
                            seatClasses += ' bg-amber-950/60 text-amber-500 border border-amber-800';
                          } else {
                            seatClasses +=
                              ' bg-zinc-800 text-zinc-300 border border-zinc-700 hover:border-cine-lime hover:bg-zinc-700';
                          }

                          return (
                            <React.Fragment key={seat.id}>
                              <button
                                onClick={() => setSelectedSeat(seat)}
                                title={`Seat ${seat.id} (${seat.tier}) • ₹${seat.price} • ${seat.score}% Match`}
                                className={seatClasses}
                              >
                                {seat.col}
                              </button>
                              {isAisle && <div className="w-3 shrink-0" />}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      {/* Tier Tag */}
                      <span className="ml-2 font-mono text-[9px] uppercase text-zinc-500 w-16 text-right shrink-0">
                        {tier}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Selected Seat or Top Recommendation Inspector Card */}
            <div className="mt-4 p-4 rounded-xl bg-white/[0.03] border border-white/[0.06]">
              {selectedSeat ? (
                <div>
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-space font-semibold text-sm text-cine-text">
                        Inspecting Seat {selectedSeat.id}
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-cine-lime/12 text-cine-lime font-medium">
                        {selectedSeat.tier} Tier
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-cine-lime text-base">
                        {selectedSeat.score}% MATCH SCORE
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono text-zinc-400 mb-3">
                    <div>
                      <span className="text-zinc-500 text-[10px] block">PRICE:</span>
                      <strong className="text-cine-text">₹{selectedSeat.price}</strong>
                    </div>
                    <div>
                      <span className="text-zinc-500 text-[10px] block">STATUS:</span>
                      <strong className="text-cine-lime uppercase">{selectedSeat.status}</strong>
                    </div>
                    <div>
                      <span className="text-zinc-500 text-[10px] block">BUDGET DELTA:</span>
                      <strong className={selectedSeat.price <= userPreferences.maxTicketPrice ? 'text-cine-lime' : 'text-cine-error'}>
                        {selectedSeat.price <= userPreferences.maxTicketPrice
                          ? `₹${userPreferences.maxTicketPrice - selectedSeat.price} under`
                          : `₹${selectedSeat.price - userPreferences.maxTicketPrice} over`}
                      </strong>
                    </div>
                    <div>
                      <span className="text-zinc-500 text-[10px] block">RECOMMENDATION:</span>
                      <span className="text-zinc-300">
                        {selectedSeat.status === 'recommended' ? 'Primary Group' : 'Candidate'}
                      </span>
                    </div>
                  </div>

                  {selectedSeat.matchReasons && (
                    <div className="text-[11px] font-mono text-zinc-300 space-y-1">
                      <span className="text-zinc-500 block uppercase text-[10px]">Algorithmic Evaluation:</span>
                      <ul className="list-disc list-inside space-y-0.5 text-zinc-400">
                        {selectedSeat.matchReasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-space font-bold text-xs uppercase text-cine-text flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cine-lime" />
                      <span>TOP RECOMMENDATION: SEATS {hallSimulation.bestMatches[0]?.map((s) => s.id).join(', ')}</span>
                    </div>
                    <p className="font-mono text-[11px] text-cine-muted mt-0.5">
                      Contiguous block of {userPreferences.seatCount} seats perfectly aligned with your sightline and budget criteria.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-xs font-bold text-cine-lime block">98% OPTICAL MATCH</span>
                    <span className="font-mono text-[10px] text-zinc-400">Click any seat above to inspect</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
