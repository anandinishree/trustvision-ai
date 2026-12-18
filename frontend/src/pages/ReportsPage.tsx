import React, { useState } from 'react';
import { Check, Copy, Download, FileCode, FileText, Printer } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { RiskBadge } from '../components/RiskBadge';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  downloadForensicReportJson,
  downloadForensicReportMarkdown,
  formatBytes,
  formatDuration,
  formatTimestamp,
} from '../utils/fileHelpers';

export const ReportsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { analyses, getAnalysisById, preferences, session } = useForensicsStore();
  const [copiedHash, setCopiedHash] = useState(false);

  const record = id ? getAnalysisById(id) : analyses[0];

  const handleCopyHash = async () => {
    if (!record) return;
    try {
      await navigator.clipboard.writeText(record.sha256Hash);
      setCopiedHash(true);
      window.setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  const handlePrimaryDownload = () => {
    if (!record) return;
    if (preferences.defaultReportFormat === 'markdown') {
      downloadForensicReportMarkdown(record);
    } else {
      downloadForensicReportJson(record);
    }
  };

  return (
    <DashboardLayout title="Forensic Dossiers" breadcrumb="Dossiers">
      {analyses.length > 0 && (
        <div className="no-print sticky top-20 sm:top-22 z-20 floating-glass rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <label htmlFor="report-case-select" className="text-xs font-medium text-slate-400 whitespace-nowrap">
              Dossier Case Identifier:
            </label>
            <select
              id="report-case-select"
              value={record?.id || ''}
              onChange={(e) => navigate(`/reports/${encodeURIComponent(e.target.value)}`)}
              className="rounded-lg border border-slate-700 bg-[#080C14] px-3 py-1.5 text-xs font-mono text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 max-w-full"
            >
              {analyses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} — {item.metadata.fileName}
                </option>
              ))}
            </select>
          </div>

          {record && (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/results/${encodeURIComponent(record.id)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0F1A]/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <span>Return to Findings</span>
              </Link>
              <button
                type="button"
                onClick={handlePrimaryDownload}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shadow-md shadow-blue-950/40"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Dossier ({preferences.defaultReportFormat.toUpperCase()})</span>
              </button>
              <button
                type="button"
                onClick={() => downloadForensicReportJson(record)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0F1A]/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <FileCode className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={() => downloadForensicReportMarkdown(record)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0F1A]/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>Markdown</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0F1A]/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print</span>
              </button>
            </div>
          )}
        </div>
      )}

      {!record ? (
        <EmptyState
          title="No Forensic Dossiers Available"
          description="Submit an image, video, or audio artifact for examination prior to generating a verifiable SHA-256 forensic dossier."
          actionLabel="Proceed to Media Examination"
          onAction={() => navigate('/analyze')}
        />
      ) : (
        <article className="glass-panel print-panel rounded-2xl p-6 sm:p-8 space-y-8">
          {/* Report Header */}
          <header className="border-b border-slate-800/80 pb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-blue-400">
                TrustVision AI <span aria-hidden="true">·</span> Digital Media Forensic Dossier
              </p>
              <h2 className="font-display text-2xl font-semibold text-slate-50">
                Case Identifier: <span className="font-mono">{record.id}</span>
              </h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                Recorded Timestamp: {formatTimestamp(record.analyzedAt)} ({record.analyzedAt})
              </p>
              {session && (
                <p className="text-xs text-slate-400">
                  Reviewing Investigator: <span className="text-slate-200">{session.fullName}</span> ({session.institution}) · Account {session.username}
                </p>
              )}
            </div>
            <div className="flex flex-col items-start sm:items-end gap-2">
              <RiskBadge level={record.riskLevel} size="md" />
              <span className="text-xs text-slate-400">
                {record.backendConnected
                  ? 'Verified Inference Endpoint'
                  : 'Client Provenance Only'}
              </span>
            </div>
          </header>

          {/* SHA-256 Provenance */}
          <section className="space-y-2.5">
            <h3 className="font-display text-sm font-semibold text-slate-200">
              01. Cryptographic Integrity (SHA-256)
            </h3>
            <div className="rounded-xl border border-slate-800 bg-[#080C14]/75 px-4 py-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <code className="font-mono text-xs sm:text-sm text-sky-300 break-all">
                {record.sha256Hash}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyHash()}
                className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {copiedHash ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Hash</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* File Metadata & Model Info */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-200">
                02. File Metadata
              </h3>
              <dl className="rounded-xl border border-slate-800 bg-slate-900/40 divide-y divide-slate-800/70 text-xs">
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">File Name</dt>
                  <dd className="font-mono text-slate-100 text-right break-all">{record.metadata.fileName}</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Media Modality</dt>
                  <dd className="capitalize text-slate-100">{record.mediaType}</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Container / MIME</dt>
                  <dd className="font-mono text-slate-100">
                    {record.metadata.extension} ({record.metadata.mimeType})
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Byte Size</dt>
                  <dd className="font-mono text-slate-100 tabular-nums">
                    {formatBytes(record.metadata.fileSizeBytes)} ({record.metadata.fileSizeBytes.toLocaleString()} B)
                  </dd>
                </div>
                {record.metadata.width && record.metadata.height && (
                  <div className="px-4 py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-400">Resolution</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {record.metadata.width} × {record.metadata.height} px
                    </dd>
                  </div>
                )}
                {record.metadata.durationSeconds !== undefined && (
                  <div className="px-4 py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-400">Duration</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {formatDuration(record.metadata.durationSeconds)}
                    </dd>
                  </div>
                )}
                {record.metadata.sampleRateHz && (
                  <div className="px-4 py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-400">Audio Stream</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {record.metadata.sampleRateHz} Hz · {record.metadata.channels ?? 1} ch
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-200">
                03. Model &amp; Prediction Summary
              </h3>
              <dl className="rounded-xl border border-slate-800 bg-slate-900/40 divide-y divide-slate-800/70 text-xs">
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Model Architecture</dt>
                  <dd className="text-slate-100 text-right">{record.modelName}</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Pipeline Version</dt>
                  <dd className="font-mono text-slate-100">{record.pipelineVersion}</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Prediction</dt>
                  <dd className="font-semibold text-slate-50">{record.prediction}</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Trust Score</dt>
                  <dd className="font-mono text-slate-100 tabular-nums">
                    {record.trustScore !== null ? `${record.trustScore} / 100` : 'Pending Inference'}
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Authentic / Synthetic Likelihood</dt>
                  <dd className="font-mono text-slate-100 tabular-nums">
                    {record.realProbability !== null && record.fakeProbability !== null
                      ? `${Math.round(record.realProbability * 100)}% Authentic / ${Math.round(record.fakeProbability * 100)}% Synthetic`
                      : 'Pending Inference'}
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-400">Risk Level</dt>
                  <dd className="text-slate-100">{record.riskLevel}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Evidence */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-200">
              04. Recorded Evidence &amp; Explainability Notes
            </h3>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-3">
              <ul className="space-y-2 text-sm text-slate-300">
                {record.evidenceSummary.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-xs text-blue-400 mt-1 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="pt-3 border-t border-slate-800/80 text-xs text-slate-400">
                <strong className="text-slate-300 font-medium">Explainability Status:</strong>{' '}
                {record.explainability.summary}
              </p>
            </div>
          </section>

          <footer className="no-print pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>TrustVision AI Forensic Dossier</span>
            <Link
              to={`/results/${encodeURIComponent(record.id)}`}
              className="text-blue-400 hover:text-sky-300 font-medium"
            >
              Return to Analytical Findings
            </Link>
          </footer>
        </article>
      )}
    </DashboardLayout>
  );
};
