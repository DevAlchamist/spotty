'use client';

import React from 'react';
import { BookingStatus } from '@/types';
import { Sparkles, AlertCircle, Clock, Lock } from 'lucide-react';

interface StatusBadgeProps {
  status: BookingStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function StatusBadge({ status, size = 'md', className = '' }: StatusBadgeProps) {
  const sizeClasses = {
    sm: 'text-[10px] px-2.5 py-0.5 tracking-widest font-mono font-medium',
    md: 'text-[11px] px-3 py-1 tracking-widest font-mono font-semibold',
    lg: 'text-xs px-3.5 py-1.5 tracking-widest font-mono font-semibold',
  };

  switch (status) {
    case 'BOOKING_OPEN':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-cine-lime/15 text-cine-lime border border-cine-lime/40 backdrop-blur-md uppercase ${sizeClasses[size]} ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-cine-lime animate-pulse" />
          <span>BOOKING OPEN</span>
        </span>
      );

    case 'PRE_BOOKING':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-cine-violet/20 text-purple-200 border border-cine-violet/45 backdrop-blur-md uppercase ${sizeClasses[size]} ${className}`}
        >
          <Sparkles className="w-3 h-3 text-purple-200" />
          <span>PRE-BOOKING</span>
        </span>
      );

    case 'FEW_SEATS':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-200 border border-amber-400/40 backdrop-blur-md uppercase ${sizeClasses[size]} ${className}`}
        >
          <AlertCircle className="w-3 h-3 text-amber-300" />
          <span>FEW SEATS LEFT</span>
        </span>
      );

    case 'SOLD_OUT':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-red-500/15 text-red-200 border border-red-400/35 backdrop-blur-md uppercase ${sizeClasses[size]} ${className}`}
        >
          <Lock className="w-3 h-3 text-red-300" />
          <span>SOLD OUT</span>
        </span>
      );

    case 'MONITORING':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 text-cyan-200 border border-cyan-400/30 backdrop-blur-md uppercase ${sizeClasses[size]} ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
          <span>MONITORING RADAR</span>
        </span>
      );

    case 'COMING_SOON':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] text-cine-muted border border-white/10 backdrop-blur-md uppercase ${sizeClasses[size]} ${className}`}
        >
          <Clock className="w-3 h-3 text-cine-muted" />
          <span>COMING SOON</span>
        </span>
      );
  }
}
