import React, { useState } from 'react';
import { Menu, Calendar, PlusCircle, MinusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SearchInput from '../ui/SearchInput';
import NotificationButton from '../ui/NotificationButton';
import ProfileMenu from '../ui/ProfileMenu';
import PrimaryButton from '../ui/PrimaryButton';
import SecondaryButton from '../ui/SecondaryButton';

const LOGO = '/rupeesense-logo.png';

// Last 12 months, newest first — generated from the real current date.
function buildMonthOptions() {
  const fmt = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });
  const out = [];
  const d = new Date();
  for (let i = 0; i < 12; i++) {
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ value, label: fmt.format(d) });
    d.setMonth(d.getMonth() - 1);
  }
  return out;
}

export default function Topbar({
  onOpenMobileMenu,
  onOpenTransactionModal,
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const monthOptions = React.useMemo(buildMonthOptions, []);
  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0].value);

  // Search jumps to the transactions list pre-filtered by the query.
  const submitSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/transactions?search=${encodeURIComponent(q)}`);
  };

  // Month picker opens the transactions list scoped to that month (from → to).
  const changeMonth = (value) => {
    setSelectedMonth(value);
    navigate(`/transactions?month=${value}`);
  };

  return (
    <header className="h-16 bg-surface border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Left: Mobile hamburger & Greeting */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <img
          src={LOGO}
          alt="RupeeSense"
          className="h-8 w-auto lg:hidden"
        />

        <div className="hidden md:flex items-center gap-2 text-slate-700">
          <span className="text-xs font-semibold text-[#6A00F4] px-2 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/30">
            INR Workspace
          </span>
          <span className="text-xs text-slate-500">•</span>
          <span className="text-xs text-slate-500 font-medium">Deterministic Records</span>
        </div>
      </div>

      {/* Middle: Search & Month Selector */}
      <form onSubmit={submitSearch} className="flex-1 max-w-md hidden sm:flex items-center gap-2">
        <SearchInput
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery('')}
          placeholder="Search transactions… (press Enter)"
          className="flex-1"
        />

        {/* Month Selector */}
        <div className="relative shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedMonth}
              onChange={(e) => changeMonth(e.target.value)}
              aria-label="Filter transactions by month"
              className="bg-transparent text-slate-800 text-xs font-medium outline-none cursor-pointer pr-1"
            >
              {monthOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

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
