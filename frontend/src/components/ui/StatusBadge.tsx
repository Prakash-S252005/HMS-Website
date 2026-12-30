import React from 'react';
import type { AppointmentStatus } from '../../types/hms';

interface StatusBadgeProps {
  status?: AppointmentStatus;
}

const STATUS_STYLES: Record<string, string> = {
  BOOKED: 'bg-sky-50 text-sky-700 border-sky-200/80',
  PENDING: 'bg-sky-50 text-sky-700 border-sky-200/80',
  CONFIRMED: 'bg-teal-50 text-teal-700 border-teal-200/80',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200/80',
};

const DOT_STYLES: Record<string, string> = {
  BOOKED: 'bg-sky-500',
  PENDING: 'bg-sky-500',
  CONFIRMED: 'bg-teal-500',
  COMPLETED: 'bg-emerald-500',
  CANCELLED: 'bg-rose-500',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status = 'PENDING' }) => {
  const normalized = status.toUpperCase();
  const badgeStyle = STATUS_STYLES[normalized] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  const dotStyle = DOT_STYLES[normalized] ?? 'bg-slate-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tracking-wide ${badgeStyle}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
      {normalized}
    </span>
  );
};
