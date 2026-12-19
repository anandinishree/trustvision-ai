import React from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AnalysisRecord } from '../types/forensics';
import { formatTimestamp } from '../utils/fileHelpers';
import { RiskBadge } from './RiskBadge';
import { TrustScoreGauge } from './TrustScoreGauge';

interface AnalysisResultCardProps {
  record: AnalysisRecord;
  showActions?: boolean;
}

export const AnalysisResultCard: React.FC<AnalysisResultCardProps> = ({
  record,
  showActions = true,
}) => {
  const realPct = record.realProbability !== null ? Math.round(record.realProbability * 100) : null;
  const fakePct = record.fakeProbability !== null ? Math.round(record.fakeProbability * 100) : null;
  const missingScore = record.status === 'queued' || record.status === 'processing' ? 'Processing' : 'Unavailable';

  return (
    <div className="glass-panel rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-400">
            <span className="font-mono">{record.id}</span>
            <span aria-hidden="true"> · </span>
            <span className="capitalize">{record.mediaType} Examination</span>
          </p>
          <h3 className="mt-1.5 font-display text-xl font-semibold text-slate-50">
            Classification: {record.prediction}
          </h3>
        </div>
        <RiskBadge level={record.riskLevel} size="md" />
      </div>

      {record.errorMessage && (
        <p role="status" className="rounded-lg border border-amber-500/25 bg-amber-950/15 px-3 py-2 text-sm text-amber-200">
          {record.errorMessage}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 items-center">
        <div className="flex justify-center py-2">
          <TrustScoreGauge score={record.trustScore} riskLevel={record.riskLevel} label={record.scoreBasis || 'Trust Score'} />
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-300">Authentic Likelihood</span>
              <span className="font-mono text-emerald-300 tabular-nums">
                {realPct !== null ? `${realPct}%` : missingScore}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${realPct ?? 0}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-300">Synthetic / Manipulation Likelihood</span>
              <span className="font-mono text-rose-300 tabular-nums">
                {fakePct !== null ? `${fakePct}%` : missingScore}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-rose-500 transition-all duration-500"
                style={{ width: `${fakePct ?? 0}%` }}
              />
            </div>
          </div>

          <dl className="pt-2 border-t border-slate-800/80 space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-400">Model Architecture</dt>
              <dd className="text-slate-200 text-right truncate max-w-[220px]" title={record.modelName}>
                {record.modelName}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-400">Recorded Timestamp</dt>
              <dd className="font-mono text-slate-300 tabular-nums">{formatTimestamp(record.analyzedAt)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {showActions && (
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-800/80">
          <Link
            to={`/reports/${encodeURIComponent(record.id)}`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Open Forensic Dossier</span>
          </Link>
          <Link
            to={`/results/${encodeURIComponent(record.id)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shadow-md shadow-blue-950/40"
          >
            <span>Inspect Attribution</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
};
