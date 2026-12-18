import React from 'react';
import {
  Activity,
  ArrowRight,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  HelpCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AnalyticsCharts } from '../components/AnalyticsCharts';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { HistoryTable } from '../components/HistoryTable';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { StatCard } from '../components/StatCard';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { DashboardLayout } from '../layouts/DashboardLayout';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    analyses,
    isLoadingAnalyses,
    lastError,
    refreshAnalyses,
  } = useForensicsStore();

  const totalCount = analyses.length;
  const realCount = analyses.filter((a) => a.prediction === 'Real').length;
  const manipulatedCount = analyses.filter((a) => a.prediction === 'Fake').length;
  const inconclusiveCount = analyses.filter(
    (a) => a.prediction === 'Inconclusive' || a.prediction === 'Pending Backend'
  ).length;

  const recentRecords = [...analyses]
    .sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime())
    .slice(0, 5);

  return (
    <DashboardLayout title="Executive Forensic Overview" breadcrumb="Overview">
      {lastError && (
        <ErrorBanner
          title="Service Synchronization Notice"
          message={lastError}
          onRetry={() => void refreshAnalyses()}
        />
      )}

      {/* Quick Start Actions */}
      <section aria-label="Examination initiation shortcuts" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          to="/analyze?tab=image"
          className="glass-surface-subtle rounded-2xl px-4 py-3.5 flex items-center gap-3 hover:border-blue-500/45 hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
        >
          <span className="h-9 w-9 rounded-xl border border-blue-500/30 bg-blue-500/12 flex items-center justify-center text-blue-400 shrink-0">
            <FileImage className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-100 truncate">Examine Image</p>
            <p className="text-[11px] text-slate-400 truncate">JPG, PNG, WEBP</p>
          </div>
        </Link>

        <Link
          to="/analyze?tab=video"
          className="glass-surface-subtle rounded-2xl px-4 py-3.5 flex items-center gap-3 hover:border-sky-500/45 hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
        >
          <span className="h-9 w-9 rounded-xl border border-sky-500/25 bg-sky-500/10 flex items-center justify-center text-sky-400 shrink-0">
            <FileVideo className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-100 truncate">Examine Video</p>
            <p className="text-[11px] text-slate-400 truncate">MP4, MOV</p>
          </div>
        </Link>

        <Link
          to="/analyze?tab=audio"
          className="glass-surface-subtle rounded-2xl px-4 py-3.5 flex items-center gap-3 hover:border-sky-500/45 hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
        >
          <span className="h-9 w-9 rounded-xl border border-sky-500/25 bg-sky-500/10 flex items-center justify-center text-sky-400 shrink-0">
            <FileAudio className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-100 truncate">Examine Audio</p>
            <p className="text-[11px] text-slate-400 truncate">WAV, MP3</p>
          </div>
        </Link>

        <Link
          to="/analyze?tab=pdf"
          className="glass-surface-subtle rounded-2xl px-4 py-3.5 flex items-center gap-3 hover:border-blue-500/45 hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
        >
          <span className="h-9 w-9 rounded-xl border border-blue-500/30 bg-blue-500/12 flex items-center justify-center text-blue-300 shrink-0">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-100 truncate">Examine PDF</p>
            <p className="text-[11px] text-slate-400 truncate">PDF · Scripts &amp; Signatures</p>
          </div>
        </Link>
      </section>

      {/* KPI Strip */}
      <section aria-labelledby="kpi-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="kpi-heading" className="font-display text-sm font-semibold text-slate-200">Analysis Summary</h2>
          <button
            type="button"
            onClick={() => void refreshAnalyses()}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingAnalyses ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh SQLite Records</span>
          </button>
        </div>

        {isLoadingAnalyses ? (
          <LoadingSkeleton variant="cards" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Examinations"
              value={totalCount}
              caption="Saved examination records"
              icon={Activity}
              tone="cobalt"
            />
            <StatCard
              title="Model Labeled Real"
              value={realCount}
              caption="Predictions from saved analyses"
              icon={ShieldCheck}
              tone="emerald"
            />
            <StatCard
              title="Model Flagged Fake"
              value={manipulatedCount}
              caption="Predictions from saved analyses"
              icon={ShieldAlert}
              tone="rose"
            />
            <StatCard
              title="Inconclusive / Pending"
              value={inconclusiveCount}
              caption="Awaiting server inference or review"
              icon={HelpCircle}
              tone="amber"
            />
          </div>
        )}
      </section>

      {/* Charts */}
      <AnalyticsCharts records={analyses} />

      {/* Recent Examination Registry */}
      <section aria-labelledby="recent-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="recent-heading" className="font-display text-base font-semibold text-slate-100">
              Recent Examination Registry
            </h2>
            <p className="text-xs text-slate-400">Most recent records saved to your SQLite test account</p>
          </div>
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-sky-300 transition-colors whitespace-nowrap"
          >
            <span>View Complete Registry</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoadingAnalyses ? (
          <LoadingSkeleton variant="table" rows={4} />
        ) : recentRecords.length === 0 ? (
          <EmptyState
            title="No examinations recorded"
            description="Submit an image, video, or audio artifact to initiate forensic inspection and compute a SHA-256 evidentiary dossier."
            actionLabel="Initiate Initial Examination"
            onAction={() => navigate('/analyze')}
          />
        ) : (
          <HistoryTable records={recentRecords} compact />
        )}
      </section>
    </DashboardLayout>
  );
};
