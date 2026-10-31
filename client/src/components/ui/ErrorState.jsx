import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import SecondaryButton from './SecondaryButton';

export default function ErrorState({
  title = 'Failed to load financial records',
  description = 'An error occurred while communicating with the service. Please try again.',
  onRetry,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 sm:p-10 border border-rose-200 rounded-card bg-rose-50/50 ${className}`}
    >
      <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
        <AlertCircle className="w-5 h-5 stroke-[2]" />
      </div>
      <h4 className="text-sm font-semibold text-rose-950 tracking-tight mb-1">
        {title}
      </h4>
      <p className="text-xs sm:text-sm text-rose-700/90 max-w-sm mb-5 leading-relaxed">
        {description}
      </p>
      {onRetry && (
        <SecondaryButton
          size="sm"
          onClick={onRetry}
          icon={RefreshCw}
          className="border-rose-200 text-rose-800 hover:bg-rose-100/60"
        >
          Try Again
        </SecondaryButton>
      )}
    </div>
  );
}
