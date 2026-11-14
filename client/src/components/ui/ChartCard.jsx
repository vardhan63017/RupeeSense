import React from 'react';

export default function ChartCard({
  title,
  subtitle,
  children,
  action,
  className = '',
  isFixture = false,
}) {
  return (
    <div
      className={`bg-surface rounded-card p-5 border border-slate-200 shadow-subtle flex flex-col justify-between ${className}`}
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900 tracking-tight">
              {title}
            </h3>
            {isFixture && (
              <span className="text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-700 border border-amber-500/30">
                Fixture Preview
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>

      <div className="flex-1 w-full flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}
