import React from 'react';
import type { RiskLevel } from '../types/forensics';

interface TrustScoreGaugeProps {
  score: number | null;
  riskLevel: RiskLevel;
  size?: number;
  label?: string;
}

export const TrustScoreGauge: React.FC<TrustScoreGaugeProps> = ({
  score,
  riskLevel,
  size = 180,
  label = 'Trust Score',
}) => {
  const clamped = score !== null ? Math.max(0, Math.min(100, score)) : 0;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius; // Semi-circle arc
  const dashOffset = score !== null ? circumference * (1 - clamped / 100) : circumference;

  const arcColor =
    score === null
      ? '#475569'
      : riskLevel === 'Low'
      ? '#10B981'
      : riskLevel === 'Medium'
      ? '#F59E0B'
      : riskLevel === 'High'
      ? '#EF4444'
      : '#38BDF8';

  const center = size / 2;

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <div className="relative" style={{ width: size, height: size * 0.64 }}>
        <svg
          width={size}
          height={size * 0.64}
          viewBox={`0 0 ${size} ${size * 0.64}`}
          aria-label={score !== null ? `${label}: ${clamped} out of 100` : `${label}: Pending inference endpoint`}
          role="img"
        >
          <path
            d={`M ${strokeWidth / 2} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${center}`}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {score !== null && (
            <path
              d={`M ${strokeWidth / 2} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${center}`}
              fill="none"
              stroke={arcColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          )}
        </svg>

        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span className="font-mono text-3xl font-semibold tracking-tight text-slate-50 tabular-nums">
            {score !== null ? clamped : '—'}
          </span>
          <span className="text-xs text-slate-400">
            {score !== null ? 'out of 100' : 'Endpoint Required'}
          </span>
        </div>
      </div>
      <span className="mt-2 text-xs font-medium text-slate-300">{label}</span>
    </div>
  );
};
