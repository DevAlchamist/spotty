'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import { MovieFormat, SupportedPlatform, CinemaChain } from '@/types';
import {
  Building2,
  Star,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

export function CinemasView() {
  const {
    cinemas,
    toggleFavoriteCinema,
    updateCinemaPriority,
    addCinema,
    removeCinema,
  } = useCinema();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newChain, setNewChain] = useState<CinemaChain>('PVR INOX');
  const [newCity, setNewCity] = useState('Mumbai');
  const [newLocality, setNewLocality] = useState('');
  const [newDistance, setNewDistance] = useState(2.5);
  const [newPlatform, setNewPlatform] = useState<SupportedPlatform>('District');
  const [newFormats, setNewFormats] = useState<MovieFormat[]>(['IMAX Laser', 'Dolby Cinema']);

  const allAvailableFormats: MovieFormat[] = [
    'IMAX 70mm',
    'IMAX Laser',
    'Dolby Cinema',
    '4DX',
    'RealD 3D',
    '2D 4K',
  ];

  const handleToggleFormat = (fmt: MovieFormat) => {
    if (newFormats.includes(fmt)) {
      setNewFormats(newFormats.filter((f) => f !== fmt));
    } else {
      setNewFormats([...newFormats, fmt]);
    }
  };

  const handleCreateCinema = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newLocality.trim()) return;

    addCinema({
      name: newName,
      chain: newChain,
      city: newCity,
      locality: newLocality,
      distanceKm: Number(newDistance),
      formatsSupported: newFormats.length > 0 ? newFormats : ['2D 4K'],
      bookingPlatform: newPlatform,
      isFavorite: true,
      priorityRank: cinemas.length + 1,
    });

    setNewName('');
    setNewLocality('');
    setIsAddModalOpen(false);
  };

  const sortedCinemas = [...cinemas].sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    return a.priorityRank - b.priorityRank;
  });

  return (
    <div className="space-y-5 sm:space-y-8 pb-14 font-inter">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-b from-white/[0.035] via-[#121319]/90 to-[#0e1015] p-4 sm:p-8 shadow-brutal">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-cine-lime" />
              <h1 className="font-space font-bold text-xl sm:text-3xl tracking-tight text-cine-text">
                Cinema Preferences
              </h1>
            </div>
            <p className="hidden sm:block font-inter text-xs sm:text-sm text-zinc-400 font-light">
              Configure prioritized auditoriums. When booking unlocks, high-priority cinemas are scanned first.
            </p>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="py-2 sm:py-2.5 px-4 sm:px-5 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-semibold text-[11px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 shadow-sm transition-all self-start md:self-auto"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Add Cinema</span>
          </button>
        </div>
      </div>

      {/* Cinema Cards Grid (calm tonal depth, no noisy borders) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
        {sortedCinemas.map((cinema) => (
          <div
            key={cinema.id}
            className={`rounded-2xl p-4 sm:p-6 transition-all duration-300 flex flex-col justify-between ${
              cinema.isFavorite
                ? 'bg-gradient-to-br from-[#171d17] via-[#14161c] to-[#111318] shadow-brutal ring-1 ring-cine-lime/25'
                : 'bg-white/[0.025] hover:bg-white/[0.04]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => toggleFavoriteCinema(cinema.id)}
                    title={cinema.isFavorite ? 'Unmark Favorite' : 'Mark as Favorite'}
                    className={`p-2 rounded-full transition-all ${
                      cinema.isFavorite
                        ? 'bg-cine-lime text-black shadow-sm'
                        : 'bg-white/[0.05] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${cinema.isFavorite ? 'fill-black' : ''}`} />
                  </button>

                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.05] text-zinc-300">
                    {cinema.chain}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs font-inter">
                  <span className="text-zinc-500 text-[11px]">Priority</span>
                  <select
                    value={cinema.priorityRank}
                    onChange={(e) => updateCinemaPriority(cinema.id, Number(e.target.value))}
                    className="rounded-full bg-white/[0.05] text-cine-lime font-medium text-xs px-3 py-1 focus:outline-none border border-white/[0.08]"
                  >
                    <option value={1} className="bg-[#121318]">#1 Primary</option>
                    <option value={2} className="bg-[#121318]">#2 Secondary</option>
                    <option value={3} className="bg-[#121318]">#3 Tertiary</option>
                    <option value={4} className="bg-[#121318]">#4 Low</option>
                    <option value={5} className="bg-[#121318]">#5 Standby</option>
                  </select>
                </div>
              </div>

              <h3 className="font-space font-semibold text-lg text-cine-text tracking-tight">
                {cinema.name}
              </h3>

              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <MapPin className="w-3.5 h-3.5 text-cine-lime shrink-0" />
                <span className="truncate">{cinema.locality}, {cinema.city}</span>
                <span className="text-zinc-600">•</span>
                <span className="text-cine-lime font-medium">{cinema.distanceKm} km away</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {cinema.formatsSupported.map((fmt) => (
                  <span
                    key={fmt}
                    className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.04] text-zinc-300"
                  >
                    {fmt}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs font-inter">
              <div className="flex items-center gap-3 text-zinc-400">
                <span>{cinema.bookingPlatform}</span>
                <span className="text-zinc-600">•</span>
                <span className="text-cine-lime font-mono text-[11px]">{cinema.lastPingMs}ms</span>
              </div>

              <button
                onClick={() => removeCinema(cinema.id)}
                title="Remove Cinema Target"
                className="text-zinc-500 hover:text-red-300 p-1.5 rounded-full hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Add New Cinema */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="rounded-2xl bg-[#12141b]/95 border border-white/[0.1] w-full max-w-lg shadow-brutal p-6 relative">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-5 border-b border-white/[0.07] pb-3.5">
              <Building2 className="w-5 h-5 text-cine-lime" />
              <h2 className="font-space font-bold text-lg tracking-tight text-cine-text">
                Add Cinema Surveillance Target
              </h2>
            </div>

            <form onSubmit={handleCreateCinema} className="space-y-4 font-inter text-xs">
              <div>
                <label className="block text-zinc-400 mb-1.5">Cinema Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. INOX Megaplex Laser IMAX"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-xl bg-black/40 border border-white/10 focus:border-cine-lime/60 p-3 text-cine-text text-sm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1.5">Cinema Chain</label>
                  <select
                    value={newChain}
                    onChange={(e) => setNewChain(e.target.value as any)}
                    className="w-full rounded-xl bg-black/40 border border-white/10 p-2.5 text-cine-text focus:outline-none"
                  >
                    <option value="PVR INOX" className="bg-[#121318]">PVR INOX</option>
                    <option value="Cinepolis" className="bg-[#121318]">Cinépolis</option>
                    <option value="District" className="bg-[#121318]">District</option>
                    <option value="Independent" className="bg-[#121318]">Independent / Heritage</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1.5">Ticketing Platform</label>
                  <select
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value as any)}
                    className="w-full rounded-xl bg-black/40 border border-white/10 p-2.5 text-cine-text focus:outline-none"
                  >
                    <option value="District" className="bg-[#121318]">District Ticketing</option>
                    <option value="PVR INOX" className="bg-[#121318]">PVR INOX Native</option>
                    <option value="Cinepolis" className="bg-[#121318]">Cinépolis Native</option>
                    <option value="BookMyShow" className="bg-[#121318]">BookMyShow</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1.5">Locality / Landmark</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bandra Kurla Complex"
                    value={newLocality}
                    onChange={(e) => setNewLocality(e.target.value)}
                    className="w-full rounded-xl bg-black/40 border border-white/10 p-2.5 text-cine-text focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1.5">Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={newDistance}
                    onChange={(e) => setNewDistance(Number(e.target.value))}
                    className="w-full rounded-xl bg-black/40 border border-white/10 p-2.5 text-cine-text focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-2">Supported Formats</label>
                <div className="flex flex-wrap gap-1.5">
                  {allAvailableFormats.map((fmt) => (
                    <button
                      type="button"
                      key={fmt}
                      onClick={() => handleToggleFormat(fmt)}
                      className={`px-3 py-1 rounded-full text-[11px] transition-all ${
                        newFormats.includes(fmt)
                          ? 'bg-cine-lime text-black font-semibold'
                          : 'bg-white/[0.05] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-semibold uppercase tracking-wider"
                >
                  Register Cinema
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
