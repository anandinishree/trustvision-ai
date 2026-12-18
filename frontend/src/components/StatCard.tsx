import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  caption: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'cobalt' | 'emerald' | 'rose' | 'amber' | 'cyan';
}

const TONE_MAP: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'text-slate-300 bg-slate-800/70 border-slate-700/60',
  cobalt: 'text-blue-400 bg-blue-500/12 border-blue-500/25',
  emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  cyan: 'text-sky-400 bg-sky-500/12 border-sky-500/25',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  caption,
  icon: Icon,
  tone = 'neutral',
}) => {
  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-slate-700/80">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-slate-300">{title}</span>
        <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${TONE_MAP[tone]}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div>
        <div className="font-mono text-3xl font-semibold tracking-tight text-slate-50 tabular-nums">
          {value}
        </div>
        <p className="mt-1.5 text-xs text-slate-400">{caption}</p>
      </div>
    </div>
  );
};
