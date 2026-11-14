import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Wallet,
  IndianRupee,
  Bot,
  PieChart,
  Bell,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
  Activity,
  Github,
  Layers,
  FlaskConical,
} from 'lucide-react';
import Hero61 from '../components/originkit/hero-61';
import { useSession } from '../app/SessionContext';

const FEATURES = [
  {
    icon: Wallet,
    title: 'Daily Allowance Engine',
    desc: 'One number every morning: your safe-to-spend. Cycle-aware, adjusts automatically as you earn and spend.',
    tint: 'text-[#6A00F4]',
    chip: 'bg-[#6A00F4]/10 border border-[#6A00F4]/20',
  },
  {
    icon: PieChart,
    title: 'Smart Budget Plans',
    desc: 'Simple or smart mode — subtract fixed commitments and planned savings before your daily number is computed.',
    tint: 'text-sky-600',
    chip: 'bg-sky-500/10 border border-sky-500/20',
  },
  {
    icon: Bot,
    title: 'AI Money Coach',
    desc: 'Ask in plain English. Answers come from verified backend tools against your real records — the AI can never invent numbers.',
    tint: 'text-violet-600',
    chip: 'bg-violet-500/10 border border-violet-500/20',
  },
  {
    icon: IndianRupee,
    title: 'Paise-Accurate Ledger',
    desc: 'Every amount is stored as integer paise. No floating-point drift, INR-first formatting, full edit and delete history.',
    tint: 'text-amber-600',
    chip: 'bg-amber-500/10 border border-amber-500/20',
  },
  {
    icon: Bell,
    title: 'Daily Summaries',
    desc: 'A scheduled job writes your money day into a notification every evening — in your timezone, with missed days backfilled.',
    tint: 'text-rose-600',
    chip: 'bg-rose-500/10 border border-rose-500/20',
  },
  {
    icon: ShieldCheck,
    title: 'Private by Design',
    desc: 'bcrypt-hashed passwords, JWT-scoped records, strict per-account isolation. Your data stays yours.',
    tint: 'text-teal-600',
    chip: 'bg-teal-500/10 border border-teal-500/20',
  },
];

const STEPS = [
  { n: '01', title: 'Add your income', desc: 'Salary, freelance, allowance — your balance is always income minus expenses.' },
  { n: '02', title: 'Set your plan', desc: 'Pick a budget mode and cycle length. RupeeSense computes your daily allowance.' },
  { n: '03', title: 'Spend with clarity', desc: 'Every day you get one number — what is safe to spend — plus an evening summary.' },
];

const STACK = [
  'React 18', 'Vite', 'Tailwind CSS', 'Node.js', 'Express 4', 'MongoDB · Mongoose 8',
  'JWT + bcrypt', 'Google Gemini / OpenAI', 'node-cron', 'Vitest · Supertest',
];

const FAQ = [
  {
    q: 'Is the AI reliable with money questions?',
    a: 'Yes — by construction. The assistant answers through deterministic backend tools that query your real records. If an LLM key is configured it only phrases the answer using that verified data; it is never allowed to invent figures.',
  },
  {
    q: 'Is my data private?',
    a: 'Passwords are hashed server-side with bcrypt. Every record is scoped to your JWT identity, and accounts are strictly isolated from each other.',
  },
  {
    q: 'What does "safe-to-spend" mean?',
    a: 'Your monthly plan is divided across your budget cycle into a daily allowance. The dashboard shows it against what you already spent today, plus your cumulative plan position.',
  },
  {
    q: 'Does it work without a Gemini/OpenAI key?',
    a: 'Fully. Without a key the assistant runs in deterministic mode and still answers balance, spending, allowance and variance questions from your records.',
  },
];

function useBackendHealth() {
  const [state, setState] = useState('checking');
  useEffect(() => {
    let cancelled = false;
    fetch('/health')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad status'))))
      .then((json) => {
        if (!cancelled) setState(json?.data?.status === 'ok' ? 'up' : 'down');
      })
      .catch(() => {
        if (!cancelled) setState('down');
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

export default function LandingPage() {
  const { status } = useSession();
  const health = useBackendHealth();
  const authed = status === 'authenticated';
  const primaryCta = authed ? { to: '/dashboard', label: 'Open Dashboard' } : { to: '/register', label: 'Get Started Free' };

  return (
    <div className="min-h-screen bg-[#FBFBFD] text-[#0D0D0F] font-sans antialiased selection:bg-[#6A00F4]/20">
      {/* ===== Hero — Originkit Hero 61: light wave-grid with pointer ripples ===== */}
      <Hero61 />

      {/* ===== Features ===== */}
      <section id="features" className="bg-[#FBFBFD] py-20 sm:py-28">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6A00F4]">Features</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Everything a daily money habit needs</h2>
            <p className="mt-3 text-sm text-[#3B3646] max-w-xl mx-auto">
              Built as one focused workflow — record, plan, spend, review — with the math done for you.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group rounded-card p-5 bg-white border border-[#E7E5EF] shadow-subtle hover:border-[#6A00F4]/40 hover:shadow-card transition-all duration-200"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${f.chip}`}>
                  <f.icon className={`w-5 h-5 ${f.tint}`} />
                </div>
                <h3 className="text-sm font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-1.5 text-xs text-[#3B3646] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== How it works ===== */}
      <section id="how" className="bg-[#FBFBFD] pb-20 sm:pb-28">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6A00F4]">How it works</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Three steps to a calm money day</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-card p-6 bg-white border border-[#E7E5EF] shadow-subtle">
                <span className="text-3xl font-bold text-[#6A00F4]/30 tracking-tight">{s.n}</span>
                <h3 className="mt-3 text-sm font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-xs text-[#3B3646] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Under the hood ===== */}
      <section id="stack" className="bg-[#FBFBFD] pb-20 sm:pb-28">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="rounded-card-lg p-8 bg-white border border-[#E7E5EF] shadow-card">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6A00F4]">Under the hood</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight">Engineered, not just designed</h2>
                <p className="mt-3 text-xs text-[#3B3646] leading-relaxed">
                  A layered monorepo: React SPA → Express API (routes → controllers → services → models)
                  → MongoDB. Money math runs in integer paise, dates are timezone-aware, and a cron job
                  keeps daily summaries on schedule — with test coverage over the full user workflow.
                </p>
              </div>
              <div className="flex flex-col gap-2 text-xs shrink-0">
                <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646]">
                  <Layers className="w-4 h-4 text-[#6A00F4]" /> Routes → Controllers → Services → Models
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646]">
                  <FlaskConical className="w-4 h-4 text-[#6A00F4]" /> Full workflow API test suite
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646]">
                  <Activity className="w-4 h-4 text-[#6A00F4]" /> Live health endpoint · <span className={`w-1.5 h-1.5 rounded-full ${health === 'up' ? 'bg-[#6A00F4]' : 'bg-rose-500'}`} /> {health === 'up' ? 'operational' : 'offline'}
                </span>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {STACK.map((s) => (
                <span key={s} className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646]">
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className="bg-[#FBFBFD] pb-20 sm:pb-28">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6A00F4]">FAQ</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Good questions, honest answers</h2>
          </div>
          <div className="space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-card bg-white border border-[#E7E5EF] shadow-subtle overflow-hidden">
                <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer text-sm font-medium list-none">
                  {item.q}
                  <ChevronDown className="w-4 h-4 text-[#7A7590] transition-transform group-open:rotate-180 shrink-0" />
                </summary>
                <p className="px-5 pb-4 text-xs text-[#3B3646] leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Final CTA ===== */}
      <section className="bg-[#FBFBFD] pb-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <div className="relative rounded-card-lg p-10 bg-white border border-[#E7E5EF] shadow-card overflow-hidden">
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-[#6A00F4]/10 blur-3xl pointer-events-none" />
            <h2 className="relative text-2xl sm:text-3xl font-bold tracking-tight">
              {authed ? 'Your daily number is waiting.' : 'Start your first money day tonight.'}
            </h2>
            <p className="relative mt-3 text-sm text-[#3B3646]">
              {authed
                ? 'Jump back in — your plan, records and assistant are ready.'
                : 'Register in under a minute. No card, no imports, just honest daily numbers.'}
            </p>
            <div className="relative mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={primaryCta.to}
                className="inline-flex items-center justify-center gap-2 text-sm font-semibold px-6 py-3 rounded-xl bg-[#6A00F4] hover:bg-[#5800CC] text-white shadow-glow transition-all active:scale-[0.99]"
              >
                {primaryCta.label} <ArrowRight className="w-4 h-4" />
              </Link>
              {!authed && (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 text-sm font-semibold px-6 py-3 rounded-xl bg-[#FBFBFD] hover:bg-[#F4F3F8] border border-[#E7E5EF] text-[#3B3646] transition-colors"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===== Footer ===== */}
      <footer className="bg-[#FBFBFD] border-t border-[#E7E5EF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#6A00F4] flex items-center justify-center text-white">
              <IndianRupee className="w-3.5 h-3.5 stroke-[2.25]" />
            </div>
            <div className="leading-tight">
              <span className="text-xs font-bold">RupeeSense</span>
              <p className="text-[10px] text-[#7A7590]">Personal finance & daily money coach</p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-[11px] text-[#7A7590]">
            <a href="#features" className="hover:text-[#0D0D0F] transition-colors">Features</a>
            <a href="#faq" className="hover:text-[#0D0D0F] transition-colors">FAQ</a>
            <span className="flex items-center gap-1.5">
              <Github className="w-3.5 h-3.5" /> Built with React · Node.js · MongoDB
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
