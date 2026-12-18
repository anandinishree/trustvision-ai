import React from 'react';
import { AlertTriangle, HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RiskLevel } from '../types/forensics';

interface RiskBadgeProps {
  level: RiskLevel;
  size?: 'sm' | 'md';
}

const RISK_CONFIG: Record<
  RiskLevel,
  {
    label: string;
    classes: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Low: {
    label: 'Low Risk',
    classes: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    Icon: ShieldCheck,
  },
  Medium: {
    label: 'Medium Risk',
    classes: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    Icon: AlertTriangle,
  },
  High: {
    label: 'High Risk',
    classes: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    Icon: ShieldAlert,
  },
  Inconclusive: {
    label: 'Inconclusive',
    classes: 'bg-slate-500/10 text-slate-300 border-slate-500/25',
    Icon: HelpCircle,
  },
};

export const RiskBadge: React.FC<RiskBadgeProps> = ({ level, size = 'sm' }) => {
  const config = RISK_CONFIG[level] || RISK_CONFIG.Inconclusive;
  const { Icon } = config;
  const padding = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap shrink-0 ${padding} ${config.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
};
