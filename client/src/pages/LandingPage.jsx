import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Wallet,
  IndianRupee,
  Bot,
  PieChart,
  Bell,
  ShieldCheck,
  ChevronDown,
  Activity,
  Github,
  Layers,
  FlaskConical,
  SlidersHorizontal,
  Sunrise,
} from 'lucide-react';
import Hero61 from '../components/originkit/hero-61';
import { useSession } from '../app/SessionContext';
import { apiBase } from '../lib/api';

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
  {
    n: '01',
    icon: Wallet,
    title: 'Add your income',
    desc: 'Salary, freelance, allowance — your balance is always income minus expenses.',
  },
  {
    n: '02',
    icon: SlidersHorizontal,
    title: 'Set your plan',
    desc: 'Pick a budget mode and cycle length. RupeeSense computes your daily allowance.',
  },
  {
    n: '03',
    icon: Sunrise,
    title: 'Spend with clarity',
    desc: 'Every day you get one number — what is safe to spend — plus an evening summary.',
  },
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
    fetch(`${apiBase}/health`)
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

/* Fade-up the moment a block scrolls into view. One-shot. */
function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -48px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

/* Card whose glow follows the cursor — a soft purple light where you point. */
function SpotlightCard({ children, className = '' }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onMouseMove={onMove} className={`spotlight-card ${className}`}>
      <div className="spotlight" aria-hidden="true" />
      {children}
    </div>
  );
}

function SectionHeading({ eyebrow, title, sub, align = 'center' }) {
  return (
    <Reveal>
      <div className={`mb-14 ${align === 'center' ? 'text-center' : ''}`}>
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6A00F4] px-3 py-1.5 rounded-full bg-[#6A00F4]/8 border border-[#6A00F4]/15">
          <span className="w-1.5 h-1.5 rounded-full bg-[#6A00F4]" />
          {eyebrow}
        </span>
        <h2 className="mt-5 text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight leading-[1.12] text-[#0D0D0F]">
          {title}
        </h2>
        {sub && (
          <p className={`mt-4 text-base sm:text-lg text-[#3B3646] leading-relaxed ${align === 'center' ? 'max-w-2xl mx-auto' : ''}`}>
            {sub}
          </p>
        )}
      </div>
    </Reveal>
  );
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
      <section id="features" className="bg-[#FBFBFD] py-24 sm:py-32 scroll-mt-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow="Features"
            title={
              <>
                Everything a daily{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6A00F4] to-[#B18BFF]">money habit</span>{' '}
                needs
              </>
            }
            sub="Built as one focused workflow — record, plan, spend, review — with the math done for you."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 90}>
                <SpotlightCard className="group h-full rounded-card-lg p-6 bg-white border border-[#E7E5EF] shadow-subtle hover:border-[#6A00F4]/35 hover:shadow-card hover:-translate-y-1.5 transition-all duration-300 cursor-default">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-5 ${f.chip} transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
                    <f.icon className={`w-5.5 h-5.5 ${f.tint}`} />
                  </div>
                  <h3 className="text-base font-semibold tracking-tight">{f.title}</h3>
                  <p className="mt-2 text-sm text-[#3B3646] leading-relaxed">{f.desc}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#6A00F4] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                    Learn more <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== How it works ===== */}
      <section id="how" className="bg-white border-y border-[#E7E5EF] py-24 sm:py-32 scroll-mt-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow="How it works"
            title="Three steps to a calm money day"
            sub="No spreadsheets, no exports. Set it up once and RupeeSense keeps the count every single day."
          />
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* connecting line */}
            <div className="hidden md:block absolute top-1/2 left-[16%] right-[16%] border-t-2 border-dashed border-[#6A00F4]/25" aria-hidden="true" />
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 140} className="relative">
                <SpotlightCard className="group relative h-full rounded-card-lg p-7 bg-[#FBFBFD] border border-[#E7E5EF] shadow-subtle hover:border-[#6A00F4]/35 hover:shadow-card hover:-translate-y-1.5 transition-all duration-300 cursor-default">
                  <div className="flex items-center justify-between">
                    <span className="text-[44px] leading-none font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#6A00F4] to-[#B18BFF]/60 select-none">
                      {s.n}
                    </span>
                    <span className="w-11 h-11 rounded-xl flex items-center justify-center bg-white border border-[#E7E5EF] text-[#6A00F4] shadow-subtle transition-transform duration-300 group-hover:scale-110">
                      <s.icon className="w-5 h-5" />
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">{s.title}</h3>
                  <p className="mt-2 text-sm text-[#3B3646] leading-relaxed">{s.desc}</p>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
          <Reveal delay={200}>
            <div className="mt-10 text-center">
              <Link
                to={primaryCta.to}
                className="inline-flex items-center gap-2 text-sm font-semibold px-6 py-3 rounded-xl bg-[#6A00F4] hover:bg-[#5800CC] text-white shadow-glow transition-all active:scale-[0.99]"
              >
                {primaryCta.label} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===== Under the hood ===== */}
      <section id="stack" className="bg-[#FBFBFD] py-24 sm:py-32 scroll-mt-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <Reveal>
            <SpotlightCard className="rounded-card-lg p-8 sm:p-10 bg-white border border-[#E7E5EF] shadow-card">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6A00F4] px-3 py-1.5 rounded-full bg-[#6A00F4]/8 border border-[#6A00F4]/15">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6A00F4]" />
                    Under the hood
                  </span>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight leading-[1.15]">Engineered, not just designed</h2>
                  <p className="mt-4 text-sm sm:text-base text-[#3B3646] leading-relaxed">
                    A layered monorepo: React SPA → Express API (routes → controllers → services → models)
                    → MongoDB. Money math runs in integer paise, dates are timezone-aware, and a cron job
                    keeps daily summaries on schedule — with test coverage over the full user workflow.
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 text-sm shrink-0">
                  <span className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646]">
                    <Layers className="w-4 h-4 text-[#6A00F4]" /> Routes → Controllers → Services → Models
                  </span>
                  <span className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646]">
                    <FlaskConical className="w-4 h-4 text-[#6A00F4]" /> Full workflow API test suite
                  </span>
                  <span className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646]">
                    <Activity className="w-4 h-4 text-[#6A00F4]" /> Live health endpoint · <span className={`w-1.5 h-1.5 rounded-full ${health === 'up' ? 'bg-[#6A00F4] animate-pulse' : 'bg-rose-500'}`} /> {health === 'up' ? 'operational' : 'offline'}
                  </span>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap gap-2.5">
                {STACK.map((s) => (
                  <span key={s} className="text-xs font-medium px-3 py-1.5 rounded-lg bg-[#FBFBFD] border border-[#E7E5EF] text-[#3B3646] hover:border-[#6A00F4]/40 hover:text-[#6A00F4] transition-colors cursor-default">
                    {s}
                  </span>
                ))}
              </div>
            </SpotlightCard>
          </Reveal>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className="bg-white border-y border-[#E7E5EF] py-24 sm:py-32 scroll-mt-6">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow="FAQ"
            title="Good questions, honest answers"
          />
          <div className="space-y-3.5">
            {FAQ.map((item, i) => (
              <Reveal key={item.q} delay={i * 80}>
                <details className="group rounded-card-lg bg-[#FBFBFD] border border-[#E7E5EF] hover:border-[#6A00F4]/35 shadow-subtle overflow-hidden transition-colors">
                  <summary className="flex items-center justify-between gap-4 px-6 py-5 cursor-pointer text-[15px] sm:text-base font-semibold list-none [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown className="w-5 h-5 text-[#6A00F4] transition-transform duration-300 group-open:rotate-180 shrink-0" />
                  </summary>
                  <p className="px-6 pb-5 text-sm text-[#3B3646] leading-relaxed">{item.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Final CTA ===== */}
      <section className="bg-[#FBFBFD] py-24 sm:py-28">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <Reveal>
            <SpotlightCard className="relative rounded-card-lg p-10 sm:p-14 bg-gradient-to-br from-[#2B0060] via-[#6A00F4] to-[#5800CC] shadow-elevated overflow-hidden">
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-56 bg-white/15 blur-3xl pointer-events-none" />
              <h2 className="relative text-3xl sm:text-4xl font-bold tracking-tight text-white leading-[1.15]">
                {authed ? 'Your daily number is waiting.' : 'Start your first money day tonight.'}
              </h2>
              <p className="relative mt-4 text-base sm:text-lg text-violet-100">
                {authed
                  ? 'Jump back in — your plan, records and assistant are ready.'
                  : 'Register in under a minute. No card, no imports, just honest daily numbers.'}
              </p>
              <div className="relative mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  to={primaryCta.to}
                  className="inline-flex items-center justify-center gap-2 text-sm font-semibold px-7 py-3.5 rounded-xl bg-white text-[#6A00F4] hover:bg-violet-50 shadow-lg transition-all active:scale-[0.99]"
                >
                  {primaryCta.label} <ArrowRight className="w-4 h-4" />
                </Link>
                {!authed && (
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-2 text-sm font-semibold px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/25 text-white transition-colors"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </SpotlightCard>
          </Reveal>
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
