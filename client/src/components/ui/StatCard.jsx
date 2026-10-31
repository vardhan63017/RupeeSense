import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export default function StatCard({
  title,
  value,
  trend,
  trendDirection = 'neutral', // 'up' | 'down' | 'neutral'
  trendLabel = 'vs last month',
  subtitle,
  icon: Icon,
  variant = 'default', // 'default' | 'income' | 'expense' | 'savings'
  badge,
  isFixture = false,
}) {
  const variantStyles = {
    default: {
      iconBg: 'bg-slate-100 text-slate-700',
      borderAccent: 'border-slate-200/80',
    },
    income: {
      iconBg: 'bg-emerald-50 text-emerald-700',
      borderAccent: 'border-emerald-100 hover:border-emerald-300',
    },
    expense: {
      iconBg: 'bg-rose-50 text-rose-700',
      borderAccent: 'border-rose-100 hover:border-rose-300',
    },
    savings: {
      iconBg: 'bg-[#0F5132]/10 text-[#0F5132]',
      borderAccent: 'border-[#0F5132]/20 hover:border-[#0F5132]/40',
    },
  };

  const style = variantStyles[variant] || variantStyles.default;

  return (
    <div
      className={`relative bg-white rounded-card p-5 border border-slate-200/90 shadow-subtle hover:shadow-card transition-all duration-200 flex flex-col justify-between ${style.borderAccent}`}
    >
      {isFixture && (
        <span className="absolute top-2.5 right-3 text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/60">
          Sample
        </span>
      )}

      <div>
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">
            {title}
          </span>
          {Icon && (
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${style.iconBg}`}>
              <Icon className="w-4 h-4" />
            </div>
          )}
        </div>

        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </span>
          {badge && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {badge}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        {trend !== undefined && trend !== null ? (
          <div className="flex items-center gap-1.5 font-medium">
            <span
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                trendDirection === 'up'
                  ? 'bg-emerald-50 text-emerald-700'
                  : trendDirection === 'down'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {trendDirection === 'up' && <ArrowUpRight className="w-3 h-3" />}
              {trendDirection === 'down' && <ArrowDownRight className="w-3 h-3" />}
              {trendDirection === 'neutral' && <Minus className="w-3 h-3" />}
              {trend}
            </span>
            <span className="text-slate-400 font-normal">{trendLabel}</span>
          </div>
        ) : (
          <span className="text-slate-500">{subtitle || 'Updated just now'}</span>
        )}
      </div>
    </div>
  );
}
