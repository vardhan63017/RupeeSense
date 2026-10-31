import React, { useState } from 'react';
import { Menu, Calendar, PlusCircle, MinusCircle } from 'lucide-react';
import SearchInput from '../ui/SearchInput';
import NotificationButton from '../ui/NotificationButton';
import ProfileMenu from '../ui/ProfileMenu';
import PrimaryButton from '../ui/PrimaryButton';
import SecondaryButton from '../ui/SecondaryButton';

export default function Topbar({
  onOpenMobileMenu,
  onOpenTransactionModal,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('2026-10');

  const months = [
    { value: '2026-10', label: 'October 2026' },
    { value: '2026-09', label: 'September 2026' },
    { value: '2026-08', label: 'August 2026' },
    { value: '2026-07', label: 'July 2026' },
  ];

  return (
    <header className="h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Left: Mobile hamburger & Greeting */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden md:flex items-center gap-2 text-slate-700">
          <span className="text-xs font-semibold text-[#0F5132] px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/60">
            INR Workspace
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-slate-500 font-medium">Deterministic Records</span>
        </div>
      </div>

      {/* Middle: Search & Month Selector */}
      <div className="flex-1 max-w-md hidden sm:flex items-center gap-2">
        <SearchInput
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery('')}
          className="flex-1"
        />

        {/* Month Selector */}
        <div className="relative shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/90 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-slate-800 text-xs font-medium outline-none cursor-pointer pr-1"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Right: Quick Actions, Notifications, Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Add Buttons */}
        <div className="hidden xl:flex items-center gap-2">
          <SecondaryButton
            size="sm"
            icon={MinusCircle}
            onClick={() => onOpenTransactionModal('expense')}
            title="Record an expense"
          >
            Add Expense
          </SecondaryButton>
          <PrimaryButton
            size="sm"
            icon={PlusCircle}
            onClick={() => onOpenTransactionModal('income')}
            title="Record income"
          >
            Add Income
          </PrimaryButton>
        </div>

        <NotificationButton />
        <div className="h-6 w-px bg-slate-200" />
        <ProfileMenu />
      </div>
    </header>
  );
}
