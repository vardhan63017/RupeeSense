import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, AlertCircle, MailCheck, ShieldCheck, ArrowLeft, ClipboardPaste } from 'lucide-react';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import { useSession } from '../app/SessionContext';
import RibbonGlow from '../components/originkit/ui/ribbon-glow';

const RESEND_COOLDOWN_S = 60;

export default function ForgotPasswordPage() {
  const { forgotPassword, resetPassword } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const emailParam = params.get('email') || '';

  const [step, setStep] = useState(1); // 1 = email, 2 = code + new password
  const [email, setEmail] = useState(emailParam);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const inputsRef = useRef([]);

  // Coming from the reset email CTA: jump straight to the code step.
  useEffect(() => {
    if (emailParam) setStep(2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const code = useMemo(() => digits.join(''), [digits]);

  const setDigit = (i, value) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split('');
      const filled = [...digits];
      next.forEach((d, j) => { filled[j] = d; });
      setDigits(filled);
      inputsRef.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    const filled = [...digits];
    filled[i] = clean;
    setDigits(filled);
    if (clean && i < 5) inputsRef.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      inputsRef.current[i - 1]?.focus();
    }
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await forgotPassword(email.trim());
      setStep(2);
      setNotice(`If that email has an account, a reset code is on its way to ${email.trim()}.`);
      setCooldown(RESEND_COOLDOWN_S);
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } catch (err) {
      setError(err.message || 'Could not send the reset code');
    } finally {
      setBusy(false);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const match = (text || '').replace(/\D/g, '');
      if (match.length >= 6) {
        setDigits(match.slice(0, 6).split(''));
        setError('');
      } else {
        setError('Your clipboard doesn\u2019t contain a 6-digit code');
      }
    } catch {
      setError('Couldn\u2019t read the clipboard — type the code instead');
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (code.length !== 6) { setError('Enter the 6-digit code from your email'); return; }
    if (password.length < 8) { setError('New password must be at least 8 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setError('');
    setBusy(true);
    try {
      await resetPassword(email.trim(), code, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Password reset failed');
      setDigits(['', '', '', '', '', '']);
      inputsRef.current[0]?.focus();
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError('');
    setNotice('');
    setResending(true);
    try {
      await forgotPassword(email.trim());
      setNotice(`A fresh reset code is on its way to ${email.trim()}.`);
      setCooldown(RESEND_COOLDOWN_S);
    } catch (err) {
      setError(err.message || 'Could not resend the code');
    } finally {
      setResending(false);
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
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">RupeeSense</h1>
            <p className="text-[11px] text-slate-400 -mt-0.5">Reset your password</p>
          </div>
        </div>

        <div className="bg-surface rounded-card-lg border border-slate-200 shadow-elevated p-6 sm:p-8">
          {step === 1 ? (
            <>
              <h2 className="text-base font-semibold text-slate-900">Forgot your password?</h2>
              <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
                Enter the email on your account and we&apos;ll send you a 6-digit reset code.
              </p>
              <form onSubmit={handleRequest} className="space-y-4">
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

                {error && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <PrimaryButton type="submit" size="lg" disabled={busy} className="w-full justify-center">
                  <span>{busy ? 'Sending…' : 'Send reset code'}</span>
                </PrimaryButton>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-base font-semibold text-slate-900">Check your inbox</h2>
              <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
                Enter the code sent to <span className="font-semibold text-slate-700">{email}</span> and choose a
                new password. The code expires in 10 minutes.
              </p>
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">Reset code</label>
                  <div className="flex gap-2 justify-between">
                    {digits.map((d, i) => (
                      <input
                        key={i}
                        ref={(el) => { inputsRef.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={d}
                        onChange={(e) => setDigit(i, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(i, e)}
                        onFocus={(e) => e.target.select()}
                        className="w-11 h-12 text-center text-lg font-bold text-slate-900 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 outline-none"
                      />
                     ))}
                   </div>
                   <div className="flex justify-center mt-2.5">
                     <SecondaryButton type="button" size="sm" onClick={handlePaste}>
                       <span className="flex items-center gap-1.5">
                         <ClipboardPaste className="w-3.5 h-3.5" /> Paste code
                       </span>
                     </SecondaryButton>
                   </div>
                 </div>
                 <div>
                   <label className="block text-xs font-medium text-slate-700 mb-1">New password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Confirm new password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Repeat the new password"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                {notice && (
                  <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/30 text-violet-700 text-xs flex items-center gap-2">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>{notice}</span>
                  </div>
                )}

                <PrimaryButton type="submit" size="lg" disabled={busy} className="w-full justify-center">
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    {busy ? 'Resetting…' : 'Reset password & sign in'}
                  </span>
                </PrimaryButton>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-200/70 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending || cooldown > 0}
                  className="text-[#6A00F4] font-semibold hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed"
                >
                  {resending ? 'Sending…' : cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                </button>
                <button
                  type="button"
                  onClick={() => { setStep(1); setError(''); setNotice(''); setDigits(['', '', '', '', '', '']); }}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Wrong email?
                </button>
              </div>
            </>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          Remembered it after all?{' '}
          <Link to="/login" className="text-[#6A00F4] font-semibold hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
