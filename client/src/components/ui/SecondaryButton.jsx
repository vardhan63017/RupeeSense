import React from 'react';

export default function SecondaryButton({
  children,
  onClick,
  icon: Icon,
  size = 'md',
  disabled = false,
  className = '',
  type = 'button',
  title,
}) {
  const baseClasses = 'inline-flex items-center justify-center font-medium bg-surface hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none shadow-subtle active:scale-[0.99]';

  const sizeClasses = {
    sm: 'text-xs px-3 py-1.5 rounded-lg gap-1.5',
    md: 'text-sm px-4 py-2 rounded-xl gap-2',
    lg: 'text-base px-5 py-2.5 rounded-xl gap-2.5',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${baseClasses} ${sizeClasses[size] || sizeClasses.md} ${className}`}
    >
      {Icon && <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4 text-slate-500'} />}
      <span>{children}</span>
    </button>
  );
}
