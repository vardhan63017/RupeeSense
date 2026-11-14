import React, { useEffect, useState } from 'react';
import { Settings, User as UserIcon, Shield, IndianRupee, Check, AlertCircle, Bell, CalendarRange, Coins, Info, Loader2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import { useSession } from '../app/SessionContext';
import { useTransactionModal } from '../app/TransactionContext';
import { api, ApiRequestError } from '../lib/api';
import { formatInputDate } from '../lib/money';

export default function SettingsPage() {
  const { user, setUser } = useSession();
  const { bumpDataVersion, dataVersion } = useTransactionModal();

  // Budget plan state
  const [planLoaded, setPlanLoaded] = useState(false);
  const [mode, setMode] = useState('simple');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [fixedCommitments, setFixedCommitments] = useState('');
  const [plannedSavings, setPlannedSavings] = useState('');
  const [cycleStartDate, setCycleStartDate] = useState(() => formatInputDate(new Date()));
  const [cycleDays, setCycleDays] = useState('30');
  const [dailyAllowancePreview, setDailyAllowancePreview] = useState(null);

  // Notification state
  const [notificationTime, setNotificationTime] = useState('21:00');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const [displayName, setDisplayName] = useState(user?.name || '');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.name || '');
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get('/budget-plan/current'), api.get('/auth/me')]).then(([planData, meData]) => {
      if (cancelled) return;
      const plan = planData.plan;
      if (plan) {
        setMode(plan.mode);
        setMonthlyIncome(String(plan.monthlyIncome));
        setFixedCommitments(String((plan.fixedCommitmentsPaise || 0) / 100));
        setPlannedSavings(String((plan.plannedSavingsPaise || 0) / 100));
        setCycleStartDate(plan.cycleStartDate);
        setCycleDays(String(plan.cycleDays));
      }
      if (meData?.user?.settings) {
        setNotificationTime(meData.user.settings.notificationTime);
        setNotificationsEnabled(meData.user.settings.notificationsEnabled);
      }
      setPlanLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [dataVersion]);

  const showFlash = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  const savePlan = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = {
        mode,
        monthlyIncome: parseFloat(monthlyIncome),
        cycleDays: parseInt(cycleDays, 10),
        cycleStartDate,
      };
      if (mode === 'smart') {
        payload.fixedCommitments = parseFloat(fixedCommitments || '0');
        payload.plannedSavings = parseFloat(plannedSavings || '0');
      }
      const data = await api.post('/budget-plan', payload);
      setDailyAllowancePreview(data.today?.allowancePaise ?? null);
      bumpDataVersion();
      showFlash(
        data.today?.allowancePaise != null && data.today.hasPlan
          ? `Budget saved. Your daily allowance is ₹${(data.today.allowancePaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}.`
          : 'Budget plan saved.',
      );
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not save the budget plan');
    } finally {
      setBusy(false);
    }
  };

  const saveNotifications = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post('/notifications/preferences', {
        notificationTime,
        notificationsEnabled,
      });
      showFlash('Notification preferences saved.');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not save notification preferences');
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api.patch('/auth/me', { name: displayName.trim() });
      setUser(data.user);
      showFlash('Profile updated.');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not update profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader title="Settings & Preferences" subtitle="Your daily money plan, budget cycle, notifications and profile" />

      {feedback && (
        <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/30 text-[#6A00F4] text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Daily Money Plan */}
      <div className="bg-surface rounded-card p-6 border border-slate-200 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200/70">
          <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-[#6A00F4] flex items-center justify-center">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Daily Money Plan</h3>
            <p className="text-xs text-slate-500">Budget cycle that computes your daily allowance (kept separate from your records)</p>
          </div>
        </div>

        {planLoaded && (
          <form onSubmit={savePlan} className="space-y-4" noValidate>
            {/* Mode */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Budgeting Mode</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  ['simple', 'Simple (default)', 'Daily allowance = monthly income ÷ cycle days'],
                  ['smart', 'Smart', '(Income − fixed commitments − planned savings) ÷ cycle days'],
                ].map(([value, title, desc]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMode(value)}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      mode === value
                        ? 'border-violet-500 bg-violet-500/10 ring-1 ring-[#6A00F4]/30'
                        : 'border-slate-200 bg-surface hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900">{title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Monthly Budget Income (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  placeholder="e.g. 15000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Budget Cycle (days) *</label>
                <input
                  type="number"
                  min="1"
                  max="366"
                  required
                  value={cycleDays}
                  onChange={(e) => setCycleDays(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Cycle Start Date *</label>
                <input
                  type="date"
                  required
                  value={cycleStartDate}
                  onChange={(e) => setCycleStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
                />
              </div>
              {mode === 'smart' && (
                <div className="grid grid-cols-2 gap-3 sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Fixed Commitments (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={fixedCommitments}
                      onChange={(e) => setFixedCommitments(e.target.value)}
                      placeholder="rent, EMI, bills"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-surface focus:border-violet-500 text-sm text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Planned Savings (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={plannedSavings}
                      onChange={(e) => setPlannedSavings(e.target.value)}
                      placeholder="moved to savings yourself"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-surface focus:border-violet-500 text-sm text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0" />
              The daily allowance is <strong>not</strong> deducted from your main balance — only real expenses and income change your balance. Unspent allowance is not treated as savings.
            </p>

            <div className="flex justify-end">
              <PrimaryButton type="submit" size="sm" disabled={busy || !monthlyIncome}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Coins className="w-4 h-4" />}
                Save Budget Plan
              </PrimaryButton>
            </div>
          </form>
        )}
      </div>

      {/* Notifications */}
      <div className="bg-surface rounded-card p-6 border border-slate-200 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200/70">
          <div className="w-8 h-8 rounded-lg bg-amber-400/10 text-amber-600 flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Nightly Money Summary</h3>
            <p className="text-xs text-slate-500">A daily in-app notification telling you how your day went</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Summary Time (HH:MM, 24-hour, Asia/Kolkata)</label>
            <input
              type="time"
              value={notificationTime}
              onChange={(e) => setNotificationTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-slate-900 bg-surface outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Daily Summary</label>
            <button
              type="button"
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                notificationsEnabled ? 'bg-violet-500/10 border-violet-500/30 text-[#6A00F4]' : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <span className={`w-8 h-4.5 rounded-full flex items-center px-0.5 transition-all ${notificationsEnabled ? 'bg-[#6A00F4] justify-end' : 'bg-slate-300 justify-start'}`}>
                <span className="w-3.5 h-3.5 rounded-full bg-surface shadow block" />
              </span>
              {notificationsEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <PrimaryButton size="sm" onClick={saveNotifications} disabled={busy}>
            <Bell className="w-4 h-4" />
            Save Notification Settings
          </PrimaryButton>
        </div>
      </div>

      {/* Profile */}
      <div className="bg-surface rounded-card p-6 border border-slate-200 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200/70">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
            <UserIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Profile Information</h3>
            <p className="text-xs text-slate-500">Your account identity</p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4" noValidate>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-xs sm:text-sm text-slate-900 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Registered Email</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-500 cursor-not-allowed"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <PrimaryButton type="submit" size="sm" disabled={busy}>
              Save Profile
            </PrimaryButton>
          </div>
        </form>
      </div>

      {/* Security & Isolation */}
      <div className="bg-surface rounded-card p-6 border border-slate-200 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200/70">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Security & Isolation</h3>
            <p className="text-xs text-slate-500">Authentication state and data boundaries</p>
          </div>
        </div>

        <div className="space-y-3 text-xs text-slate-700">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">Password & Encryption</p>
              <p className="text-slate-500 mt-0.5">Passwords are hashed server-side using bcrypt (cost 10). Plaintext passwords are never stored.</p>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
            <Settings className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">Data Isolation</p>
              <p className="text-slate-500 mt-0.5">All records are user-scoped via JWT tokens. No cross-account data leaks.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
