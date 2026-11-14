import React from 'react';
import { Search, X } from 'lucide-react';

export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search transactions, categories...',
  className = '',
  onClear,
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full text-xs sm:text-sm pl-9 pr-8 py-2 rounded-xl bg-slate-50 hover:bg-slate-200/60 focus:bg-surface border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-slate-900 placeholder:text-slate-400 transition-all outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2.5 text-slate-500 hover:text-slate-700 p-0.5 rounded-full hover:bg-slate-200/70"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
