import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, AlertCircle } from 'lucide-react';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import { useSession } from '../app/SessionContext';
import RibbonGlow from '../components/originkit/ui/ribbon-glow';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register: registerAccount } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) {
        await registerAccount(name.trim(), email.trim(), password);
        navigate(`/verify?email=${encodeURIComponent(email.trim())}`, { replace: true });
      } else {
        await login(email.trim(), password);
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        navigate(`/verify?email=${encodeURIComponent(email.trim())}`, { replace: true });
        return;
      }
      setError(err.message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden">
      <RibbonGlow
        style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', minWidth: 0, minHeight: 0 }}
        background="#0B0A10"
        color1="#2FD3F2"
        color2="#6A00F4"
      />
      <div className="w-full max-w-md relative z-10">
        <div className="flex items-center gap-2 justify-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#6A00F4] text-white flex items-center justify-center shadow-xs">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">RupeeSense</h1>
            <p className="text-[11px] text-slate-400 -mt-0.5">Your daily money coach</p>
          </div>
        </div>

        <div className="bg-surface rounded-card-lg border border-slate-200 shadow-elevated p-6 sm:p-8">
          <h2 className="text-base font-semibold text-slate-900">{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            {isRegister
              ? 'Sign up to start tracking income, expenses and your daily allowance.'
              : 'Sign in to resume your daily money plan.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <PrimaryButton type="submit" size="lg" disabled={busy} className="w-full justify-center">
              <span>{busy ? 'Please wait…' : isRegister ? 'Create Account' : 'Sign In'}</span>
            </PrimaryButton>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-200/70 text-center text-xs text-slate-500">
            {isRegister ? (
              <span>
                Already have an account?{' '}
                <button type="button" onClick={() => navigate('/login')} className="text-[#6A00F4] font-semibold hover:underline">
                  Sign in
                </button>
              </span>
            ) : (
              <span className="flex flex-col items-center gap-2">
                <span>
                  New to RupeeSense?{' '}
                  <button type="button" onClick={() => navigate('/register')} className="text-[#6A00F4] font-semibold hover:underline">
                    Create an account
                  </button>
                </span>
                <button type="button" onClick={() => navigate('/forgot-password')} className="text-slate-500 hover:text-slate-800 font-medium hover:underline">
                  Forgot password?
                </button>
              </span>
            )}
          </div>
        </div>
        <p className="mt-4 text-center text-[11px] text-slate-400">
          Passwords are hashed server-side. Your financial records are isolated per account.
        </p>
      </div>
    </div>
  );
}
