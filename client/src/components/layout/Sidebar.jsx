import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  Tags,
  PieChart,
  Bot,
  Settings,
  Sparkles,
  Shield,
  IndianRupee,
} from 'lucide-react';

export const navigationItems = [
  { name: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
  { name: 'Transactions', to: '/transactions', icon: Receipt },
  { name: 'Income', to: '/income', icon: Wallet },
  { name: 'Categories', to: '/categories', icon: Tags },
  { name: 'Analytics', to: '/analytics', icon: PieChart },
  { name: 'AI Money Assistant', to: '/assistant', icon: Bot, isAi: true },
  { name: 'Settings', to: '/settings', icon: Settings },
];

export default function Sidebar({ onNavigate }) {
  return (
    <aside className="w-64 h-full bg-surface border-r border-slate-200 flex flex-col justify-between selection:bg-violet-500/20">
      {/* Brand Header */}
      <div>
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-200/70">
          <div className="w-9 h-9 rounded-xl bg-[#6A00F4] flex items-center justify-center text-white shadow-xs ring-1 ring-[#6A00F4]/20">
            <IndianRupee className="w-5 h-5 stroke-[2.25]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-slate-900">
                RupeeSense
              </span>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded bg-violet-500/10 text-[#6A00F4] border border-violet-500/30">
                Phase 1
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Smart Finance Tracker</p>
          </div>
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
                        isActive
                          ? 'text-white'
                          : item.isAi
                          ? 'text-[#6A00F4] group-hover:text-violet-800'
                          : 'text-slate-500 group-hover:text-slate-700'
                      }`}
                    />
                    <span className="flex-1 truncate">{item.name}</span>
                    {item.isAi && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-semibold flex items-center gap-0.5 ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-violet-500/10 text-violet-700 border border-violet-500/30'
                        }`}
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        AI
                      </span>
                    )}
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
