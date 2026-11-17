import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  Tags,
  PieChart,
  Settings,
  Shield,
} from 'lucide-react';

const LOGO = '/rupeesense-logo.png';

export const navigationItems = [
  { name: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
  { name: 'Transactions', to: '/transactions', icon: Receipt },
  { name: 'Income', to: '/income', icon: Wallet },
  { name: 'Categories', to: '/categories', icon: Tags },
  { name: 'Analytics', to: '/analytics', icon: PieChart },
  { name: 'Settings', to: '/settings', icon: Settings },
];

export default function Sidebar({ onNavigate }) {
  return (
    <aside className="w-64 h-full bg-surface border-r border-slate-200 flex flex-col justify-between selection:bg-violet-500/20">
      {/* Brand Header */}
      <div>
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200/70">
          <NavLink to="/dashboard" className="flex items-center gap-3 min-w-0" onClick={onNavigate}>
            <img src={LOGO} alt="RupeeSense — Smart Finance Tracker" className="h-9 w-auto" />
          </NavLink>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Navigation
          </div>
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                    isActive
                      ? 'bg-[#6A00F4] text-white shadow-xs font-semibold'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/60'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-700'
                      }`}
                    />
                    <span className="flex-1 truncate">{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer System Status Card */}
      <div className="p-4 border-t border-slate-200/70">
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80">
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-3.5 h-3.5 text-[#6A00F4]" />
            <span className="text-xs font-semibold text-slate-800">
              Manual Tracking
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">
            Deterministic records only. No PIN or credentials required.
          </p>
        </div>
      </div>
    </aside>
  );
}
