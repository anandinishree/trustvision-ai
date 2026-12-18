import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { HistoryTable } from '../components/HistoryTable';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { AnalysisStatus, MediaType, RiskLevel } from '../types/forensics';

type DateRangeFilter = 'all' | '24h' | '7d' | '30d';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { analyses, isLoadingAnalyses, lastError, refreshAnalyses, deleteLocalAnalysis } = useForensicsStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<'all' | MediaType>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AnalysisStatus>('all');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('all');

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();

    return [...analyses]
      .sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime())
      .filter((item) => {
        if (mediaFilter !== 'all' && item.mediaType !== mediaFilter) return false;
        if (riskFilter !== 'all' && item.riskLevel !== riskFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;

        if (dateFilter !== 'all') {
          const itemTime = new Date(item.analyzedAt).getTime();
          const maxAgeMs =
            dateFilter === '24h'
              ? 24 * 60 * 60 * 1000
              : dateFilter === '7d'
              ? 7 * 24 * 60 * 60 * 1000
              : 30 * 24 * 60 * 60 * 1000;
          if (Number.isFinite(itemTime) && nowMs - itemTime > maxAgeMs) return false;
        }

        if (query) {
          const haystack = `${item.id} ${item.metadata.fileName} ${item.sha256Hash} ${item.prediction}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }

        return true;
      });
  }, [analyses, searchQuery, mediaFilter, riskFilter, statusFilter, dateFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    mediaFilter !== 'all' ||
    riskFilter !== 'all' ||
    statusFilter !== 'all' ||
    dateFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setMediaFilter('all');
    setRiskFilter('all');
    setStatusFilter('all');
    setDateFilter('all');
  };

  return (
    <DashboardLayout title="Examination Registry" breadcrumb="Registry">
      {lastError && (
        <ErrorBanner
          title="Registry Synchronization Error"
          message={lastError}
          onRetry={() => void refreshAnalyses()}
        />
      )}

      {/* Search & Filter Controls */}
      <section aria-label="Filter and search examination registry" className="glass-panel rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={clearFilters}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              !hasActiveFilters
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/40'
                : 'border border-slate-700/80 bg-[#0A0F1A]/70 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Complete Registry
          </button>
          <button
            type="button"
            onClick={() => {
              setMediaFilter('image');
              setRiskFilter('all');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mediaFilter === 'image' && riskFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/40'
                : 'border border-slate-700/80 bg-[#0A0F1A]/70 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Images
          </button>
          <button
            type="button"
            onClick={() => {
              setMediaFilter('video');
              setRiskFilter('all');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mediaFilter === 'video' && riskFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/40'
                : 'border border-slate-700/80 bg-[#0A0F1A]/70 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Videos
          </button>
          <button
            type="button"
            onClick={() => {
              setMediaFilter('audio');
              setRiskFilter('all');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mediaFilter === 'audio' && riskFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/40'
                : 'border border-slate-700/80 bg-[#0A0F1A]/70 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Audio
          </button>
          <button
            type="button"
            onClick={() => {
              setMediaFilter('pdf');
              setRiskFilter('all');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mediaFilter === 'pdf' && riskFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/40'
                : 'border border-slate-700/80 bg-[#0A0F1A]/70 text-slate-300 hover:bg-slate-800'
            }`}
          >
            PDF
          </button>
          <button
            type="button"
            onClick={() => {
              setMediaFilter('all');
              setRiskFilter('High');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              riskFilter === 'High'
                ? 'bg-rose-600 text-white'
                : 'border border-slate-700/80 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            High Risk
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Query filename, Case Identifier, or SHA-256 digest..."
              aria-label="Query examination records"
              className="w-full rounded-lg border border-slate-700/80 bg-[#080C14]/85 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={mediaFilter}
              onChange={(e) => setMediaFilter(e.target.value as 'all' | MediaType)}
              aria-label="Filter by media modality"
              className="w-full rounded-lg border border-slate-700/80 bg-[#080C14]/85 px-3 py-2 text-xs sm:text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <option value="all">All Modalities</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="audio">Audio</option>
              <option value="pdf">PDF Documents</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as 'all' | RiskLevel)}
              aria-label="Filter by risk classification"
              className="w-full rounded-lg border border-slate-700/80 bg-[#080C14]/85 px-3 py-2 text-xs sm:text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <option value="all">All Risk Tiers</option>
              <option value="Low">Low Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="High">High Risk</option>
              <option value="Inconclusive">Inconclusive</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | AnalysisStatus)}
              aria-label="Filter by processing status"
              className="w-full rounded-lg border border-slate-700/80 bg-[#080C14]/85 px-3 py-2 text-xs sm:text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="processing">Processing</option>
              <option value="queued">Queued</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
              aria-label="Filter by temporal interval"
              className="w-full rounded-lg border border-slate-700/80 bg-[#080C14]/85 px-3 py-2 text-xs sm:text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <option value="all">All Timeframes</option>
              <option value="24h">Preceding 24 Hours</option>
              <option value="7d">Preceding 7 Days</option>
              <option value="30d">Preceding 30 Days</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="tabular-nums">
            Displaying <strong className="text-slate-200">{filteredRecords.length}</strong> of{' '}
            <strong className="text-slate-200">{analyses.length}</strong> registered examinations
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 transition-colors"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Criteria</span>
            </button>
          )}
        </div>
      </section>

      {isLoadingAnalyses ? (
        <LoadingSkeleton variant="table" rows={6} />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          title="No Matching Examination Records"
          description={
            hasActiveFilters
              ? 'No examination records matched your active query or classification criteria.'
              : 'The examination registry is currently empty. Submit a media artifact to establish an evidentiary record.'
          }
          actionLabel={hasActiveFilters ? 'Reset Criteria' : 'Initiate Examination'}
          onAction={hasActiveFilters ? clearFilters : () => navigate('/analyze')}
        />
      ) : (
        <HistoryTable records={filteredRecords} onDelete={deleteLocalAnalysis} />
      )}
    </DashboardLayout>
  );
};
