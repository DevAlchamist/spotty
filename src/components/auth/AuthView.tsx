'use client';

import React, { useState } from 'react';
import { useCinema } from '@/context/CinemaContext';
import {
  ArrowLeft,
  Mail,
  AlertTriangle,
  Lock,
  User as UserIcon,
} from 'lucide-react';

export function AuthView() {
  const { signInWithCredentials, setAppViewMode } = useCinema();

  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [googleNameInput, setGoogleNameInput] = useState('');

  const handleGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleEmailInput.trim()) return;
    setIsLoading(true);
    setAuthError(null);
    const res = await signInWithCredentials({
      email: googleEmailInput.trim(),
      name: googleNameInput.trim() || undefined,
      provider: 'google',
    });
    setIsLoading(false);
    if (!res.success) {
      setAuthError(res.error || 'Google authentication failed.');
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setIsLoading(true);
    setAuthError(null);

    const res = await signInWithCredentials({
      name: nameInput.trim() || undefined,
      email: emailInput.trim(),
      provider: 'email',
    });

    setIsLoading(false);
    if (!res.success) {
      setAuthError(res.error || 'Unable to sign in with email.');
    }
  };

  return (
    <div className="min-h-screen bg-cine-bg flex flex-col justify-center items-center p-4 sm:p-6 select-none font-inter relative overflow-hidden">
      <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[420px] bg-cine-lime/[0.045] rounded-full blur-3xl" />

      {/* Return to Landing Button */}
      <button
        onClick={() => setAppViewMode('landing')}
        className="mb-6 flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-white transition-colors relative z-10"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Return to Introductory Page</span>
      </button>

      {/* Main Authentication Card */}
      <div className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#13151b]/85 backdrop-blur-2xl p-7 sm:p-9 shadow-brutal space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-cine-lime text-black flex items-center justify-center font-black text-base mx-auto shadow-brutal-sm">
            SP
          </div>
          <h2 className="font-space font-bold text-2xl uppercase tracking-tight text-cine-text pt-1">
            SIGN IN OR CREATE ACCOUNT
          </h2>
          <p className="font-inter text-xs text-cine-muted font-light leading-relaxed">
            Create your personal Spotty profile to configure your location, cinemas, and seat preferences.
          </p>
        </div>

        {/* Auth Error Alert Box */}
        {authError && (
          <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/35 text-xs font-mono text-red-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-cine-error shrink-0 mt-0.5" />
            <div className="flex-1">{authError}</div>
          </div>
        )}

        {/* Primary Action: Google Sign-In */}
        {!showGoogleModal ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowGoogleModal(true)}
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-zinc-200 text-black font-space font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-3 shadow-brutal-sm transition-all disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
              </svg>
              <span>CONTINUE WITH GOOGLE</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleGoogleSubmit} className="p-4 rounded-xl bg-white/[0.03] border border-cine-lime/40 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-cine-lime font-semibold uppercase text-[10px]">GOOGLE ACCOUNT SIGN-IN</span>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="text-zinc-400 hover:text-white text-[10px]"
              >
                Cancel
              </button>
            </div>
            <input
              type="text"
              placeholder="Your Full Name"
              value={googleNameInput}
              onChange={(e) => setGoogleNameInput(e.target.value)}
              className="w-full rounded-lg bg-black/40 border border-white/10 focus:border-cine-lime/60 p-2.5 text-cine-text focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="you@gmail.com"
              value={googleEmailInput}
              onChange={(e) => setGoogleEmailInput(e.target.value)}
              className="w-full rounded-lg bg-black/40 border border-white/10 focus:border-cine-lime/60 p-2.5 text-cine-text focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-lg bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold uppercase tracking-wider transition-all"
            >
              {isLoading ? 'SIGNING IN...' : 'CONFIRM GOOGLE ACCOUNT'}
            </button>
          </form>
        )}

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-white/[0.08]" />
          <span className="bg-[#13151b] px-3 text-[10px] font-mono text-zinc-500 uppercase tracking-widest absolute">
            OR VIA EMAIL
          </span>
        </div>

        {/* Email Sign In / Sign Up */}
        <form onSubmit={handleEmailSignIn} className="space-y-3.5 font-mono text-xs">
          <div>
            <label className="block text-zinc-400 uppercase mb-1.5 text-[10px]">
              Your Name
            </label>
            <div className="relative">
              <UserIcon className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/10 focus:border-cine-lime/60 pl-10 pr-3 py-2.5 text-cine-text focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 uppercase mb-1.5 text-[10px]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/10 focus:border-cine-lime/60 pl-10 pr-3 py-2.5 text-cine-text focus:outline-none transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-cine-lime hover:bg-[#d2ff61] text-black font-space font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{isLoading ? 'CREATING PROFILE...' : 'CONTINUE TO ONBOARDING'}</span>
          </button>
        </form>

        {/* Transparent Boundaries Disclaimer */}
        <div className="pt-4 border-t border-white/[0.07] text-[11px] font-inter text-zinc-400 flex items-start gap-2.5 font-light">
          <Lock className="w-4 h-4 text-cine-lime shrink-0 mt-0.5" />
          <p className="leading-snug">
            Signing into Spotty is completely separate from connecting booking providers like District or PVR INOX. We will never ask for your ticketing passwords.
          </p>
        </div>
      </div>
    </div>
  );
}
