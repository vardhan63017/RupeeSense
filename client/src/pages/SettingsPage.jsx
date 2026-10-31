import React, { useState } from 'react';
import {
  Settings,
  User,
  Shield,
  IndianRupee,
  Database,
  Check,
  AlertCircle,
  Lock,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';

export default function SettingsPage() {
  const [displayName, setDisplayName] = useState('Shanmuka Vardhana');
  const [currency, setCurrency] = useState('INR');
  const [monthStartDay, setMonthStartDay] = useState('1');
  const [feedback, setFeedback] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    setFeedback('Preferences saved locally (preview mode).');
    setTimeout(() => setFeedback(''), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Settings & Preferences"
        subtitle="Manage your profile, currency defaults, and security configuration"
      />

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0F5132] text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Profile Section */}
      <div className="bg-white rounded-card p-6 border border-slate-200/90 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Profile Information</h3>
            <p className="text-xs text-slate-500">Your account identity</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-xs sm:text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Registered Email
            </label>
            <input
              type="email"
              disabled
              value="shanmuka@example.com"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-500 cursor-not-allowed"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <PrimaryButton type="submit" size="sm">
              Save Profile
            </PrimaryButton>
          </div>
        </form>
      </div>

      {/* Currency & Financial Preferences */}
      <div className="bg-white rounded-card p-6 border border-slate-200/90 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#0F5132] flex items-center justify-center">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Financial Preferences</h3>
            <p className="text-xs text-slate-500">Currency, calculation base, and cycle rules</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Primary Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-slate-900 bg-white outline-none"
            >
              <option value="INR">INR — Indian Rupee (₹)</option>
              <option value="USD" disabled>USD — US Dollar ($) [Phase 2]</option>
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              RupeeSense operates strictly in INR with integer paise arithmetic.
            </p>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Financial Month Start Day
            </label>
            <select
              value={monthStartDay}
              onChange={(e) => setMonthStartDay(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-slate-900 bg-white outline-none"
            >
              <option value="1">1st of the month (Standard calendar)</option>
              <option value="25">25th of the month (Salary credit cycle)</option>
              <option value="30">Last day of the month</option>
            </select>
          </div>
        </div>
      </div>

      {/* Security & Data Protection */}
      <div className="bg-white rounded-card p-6 border border-slate-200/90 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Security & Isolation</h3>
            <p className="text-xs text-slate-500">Authentication state and data boundaries</p>
          </div>
        </div>

        <div className="space-y-3 text-xs text-slate-600">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">Password & Encryption</p>
              <p className="text-slate-500 mt-0.5">
                Passwords hashed server-side using bcrypt in Stage 4. Plaintext passwords never stored.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
            <Database className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">Data Isolation</p>
              <p className="text-slate-500 mt-0.5">
                All records user-scoped via verified session/JWT tokens. No cross-tenant data leaks.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
