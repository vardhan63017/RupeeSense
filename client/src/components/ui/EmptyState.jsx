import React from 'react';
import PrimaryButton from './PrimaryButton';
import SecondaryButton from './SecondaryButton';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 sm:p-12 border-2 border-dashed border-slate-200 rounded-card bg-slate-50/60 ${className}`}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-xl bg-white shadow-subtle border border-slate-200/80 flex items-center justify-center text-slate-500 mb-4">
          <Icon className="w-6 h-6 stroke-[1.75]" />
        </div>
      )}
      <h4 className="text-base font-semibold text-slate-900 tracking-tight mb-1">
        {title}
      </h4>
      <p className="text-xs sm:text-sm text-slate-500 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {actionLabel && onAction && (
          <PrimaryButton onClick={onAction}>
            {actionLabel}
          </PrimaryButton>
        )}
        {secondaryActionLabel && onSecondaryAction && (
          <SecondaryButton onClick={onSecondaryAction}>
            {secondaryActionLabel}
          </SecondaryButton>
        )}
      </div>
    </div>
  );
}
