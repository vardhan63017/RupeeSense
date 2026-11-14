import React from 'react';

export default function LoadingSkeleton({ variant = 'card', count = 1, className = '' }) {
  const items = Array.from({ length: count });

  if (variant === 'card') {
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
        {items.map((_, i) => (
          <div
            key={i}
            className="bg-surface rounded-card p-5 border border-slate-200 shadow-subtle animate-pulse space-y-4"
          >
            <div className="flex justify-between items-center">
              <div className="h-3 w-20 bg-slate-200 rounded"></div>
              <div className="h-7 w-7 bg-slate-200 rounded-lg"></div>
            </div>
            <div className="h-7 w-32 bg-slate-200 rounded"></div>
            <div className="pt-3 border-t border-slate-200/70 flex justify-between">
              <div className="h-3 w-24 bg-slate-200 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className={`bg-surface rounded-card p-5 border border-slate-200 shadow-subtle animate-pulse space-y-3 ${className}`}>
        <div className="h-4 w-40 bg-slate-200 rounded mb-4"></div>
        {items.map((_, i) => (
          <div key={i} className="flex items-center justify-between py-2 border-b border-slate-200/70 last:border-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-200"></div>
              <div className="space-y-1.5">
                <div className="h-3.5 w-32 bg-slate-200 rounded"></div>
                <div className="h-2.5 w-20 bg-slate-200 rounded"></div>
              </div>
            </div>
            <div className="h-4 w-16 bg-slate-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'chart') {
    return (
      <div className={`bg-surface rounded-card p-5 border border-slate-200 shadow-subtle animate-pulse space-y-4 ${className}`}>
        <div className="h-4 w-32 bg-slate-200 rounded"></div>
        <div className="h-48 w-full bg-slate-100 rounded-xl flex items-center justify-center">
          <div className="h-24 w-24 rounded-full border-4 border-slate-200"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-2 animate-pulse ${className}`}>
      {items.map((_, i) => (
        <div key={i} className="h-4 bg-slate-200 rounded w-full"></div>
      ))}
    </div>
  );
}
