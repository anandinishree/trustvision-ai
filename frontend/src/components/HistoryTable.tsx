import React, { useState } from 'react';
import { ArrowRight, ExternalLink, Eye, FileText, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import type { AnalysisRecord } from '../types/forensics';
import { formatBytes, formatTimestamp } from '../utils/fileHelpers';
import { RiskBadge } from './RiskBadge';
import { TrustScoreGauge } from './TrustScoreGauge';

interface HistoryTableProps {
  records: AnalysisRecord[];
  compact?: boolean;
  onDelete?: (id: string) => void;
}

export const HistoryTable: React.FC<HistoryTableProps> = ({
  records,
  compact = false,
  onDelete,
}) => {
  const navigate = useNavigate();
  const [peekRecord, setPeekRecord] = useState<AnalysisRecord | null>(null);

  return (
    <>
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/90 bg-slate-900/50 text-xs font-medium text-slate-400">
                <th className="py-3 px-4">Case Identifier</th>
                <th className="py-3 px-4">Media Artifact</th>
                <th className="py-3 px-4">Modality</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4 text-right">Trust Score</th>
                <th className="py-3 px-4">Risk Tier</th>
                {!compact && <th className="py-3 px-4">Status</th>}
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {records.map((record) => (
                <tr
                  key={record.id}
                  onClick={() => navigate(`/results/${encodeURIComponent(record.id)}`)}
                  className="hover:bg-slate-800/45 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono text-xs text-sky-300 whitespace-nowrap">
                    <Link
                      to={`/results/${encodeURIComponent(record.id)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="hover:underline"
                    >
                      {record.id}
                    </Link>
                  </td>
                  <td className="py-3 px-4 max-w-[230px]">
                    <p className="font-medium text-slate-100 truncate" title={record.metadata.fileName}>
                      {record.metadata.fileName}
                    </p>
                    <p className="text-xs text-slate-400 font-mono truncate tabular-nums">
                      {formatBytes(record.metadata.fileSizeBytes)} · {record.sha256Hash.slice(0, 12)}…
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300 capitalize whitespace-nowrap">
                    {record.mediaType === 'pdf' ? 'PDF' : record.mediaType}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-slate-200 whitespace-nowrap">
                    {record.prediction}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-100 tabular-nums whitespace-nowrap">
                    {record.trustScore !== null ? `${record.trustScore}/100` : '—'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <RiskBadge level={record.riskLevel} />
                  </td>
                  {!compact && (
                    <td className="py-3 px-4 text-xs text-slate-300 capitalize whitespace-nowrap">
                      {record.status}
                    </td>
                  )}
                  <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                    {formatTimestamp(record.analyzedAt)}
                  </td>
                  <td
                    className="py-3 px-4 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPeekRecord(record)}
                        aria-label={`Quick inspect ${record.metadata.fileName}`}
                        title="Open summary inspection drawer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
                      >
                        <Eye className="h-3 w-3 text-blue-400" aria-hidden="true" />
                        <span>Summary</span>
                      </button>
                      <Link
                        to={`/results/${encodeURIComponent(record.id)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
                      >
                        <span>Examine</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      <Link
                        to={`/reports/${encodeURIComponent(record.id)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-slate-800 transition-colors"
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        <span>Dossier</span>
                      </Link>
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(record.id)}
                          aria-label={`Remove ${record.metadata.fileName}`}
                          title="Remove local record"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 p-1 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Quick-Inspect Drawer */}
      <AnimatePresence>
        {peekRecord && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-end p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label={`Quick inspect ${peekRecord.metadata.fileName}`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setPeekRecord(null)}
              className="fixed inset-0 bg-[#030509]/75 backdrop-blur-xs"
              aria-hidden="true"
            />

            <motion.aside
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl floating-glass p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-sky-300">{peekRecord.id}</p>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-50 truncate">
                    {peekRecord.metadata.fileName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPeekRecord(null)}
                  aria-label="Close quick inspect"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/70 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors shrink-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <TrustScoreGauge score={peekRecord.trustScore} riskLevel={peekRecord.riskLevel} size={148} label={peekRecord.scoreBasis || 'Trust Score'} />
                <div className="space-y-2 text-right">
                  <RiskBadge level={peekRecord.riskLevel} size="md" />
                  <p className="text-xs text-slate-300 font-medium">
                    Classification: {peekRecord.prediction}
                  </p>
                  <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {formatBytes(peekRecord.metadata.fileSizeBytes)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs border-t border-slate-800/80 pt-4">
                <p className="text-slate-400">SHA-256 Cryptographic Digest</p>
                <p className="font-mono text-sky-300 break-all">{peekRecord.sha256Hash}</p>
              </div>

              <div className="space-y-2 text-xs border-t border-slate-800/80 pt-4">
                <p className="font-medium text-slate-300">Evidentiary Summary</p>
                <ul className="space-y-1.5 text-slate-400 leading-relaxed">
                  {peekRecord.evidenceSummary.slice(0, 3).map((line, idx) => (
                    <li key={idx}>
                      <span className="font-mono text-blue-400 mr-1.5">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800/80">
                <Link
                  to={`/reports/${encodeURIComponent(peekRecord.id)}`}
                  onClick={() => setPeekRecord(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>Forensic Dossier</span>
                </Link>
                <Link
                  to={`/results/${encodeURIComponent(peekRecord.id)}`}
                  onClick={() => setPeekRecord(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
                >
                  <span>Full Findings</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
