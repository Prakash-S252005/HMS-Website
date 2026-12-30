import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  label?: string;
  compact?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  label = 'Loading data...',
  compact = false,
}) => {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
        <span>{label}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-slate-500">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
};
