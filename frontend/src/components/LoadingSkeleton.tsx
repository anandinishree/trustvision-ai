import React from 'react';
import { CyberPageLoader } from './CyberPageLoader';

interface LoadingSkeletonProps {
  variant?: 'cards' | 'table' | 'detail';
  rows?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  variant = 'table',
  rows = 5,
}) => {
  if (variant === 'cards') {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading metrics">
        <CyberPageLoader
          variant="banner"
          title="Synchronizing Forensic Telemetry"
          subtitle="Retrieving verification counts, cryptographic digests, and modality distributions."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-panel rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-slate-800" />
                <div className="h-9 w-9 rounded-lg bg-slate-800" />
              </div>
              <div className="h-8 w-16 rounded bg-slate-800" />
              <div className="h-3 w-36 rounded bg-slate-800/70" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading analysis details">
        <CyberPageLoader
          variant="banner"
          title="Loading Forensic Examination Record"
          subtitle="Decrypting artifact provenance metadata, confidence vectors, and explainability maps."
        />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse">
          <div className="lg:col-span-7 glass-panel rounded-xl p-6 space-y-4">
            <div className="h-5 w-48 rounded bg-slate-800" />
            <div className="h-72 w-full rounded-lg bg-slate-800/80" />
            <div className="h-4 w-3/4 rounded bg-slate-800/70" />
          </div>
          <div className="lg:col-span-5 glass-panel rounded-xl p-6 space-y-5">
            <div className="h-5 w-36 rounded bg-slate-800" />
            <div className="h-36 w-full rounded-lg bg-slate-800/70" />
            <div className="space-y-2.5">
              <div className="h-4 w-full rounded bg-slate-800/70" />
              <div className="h-4 w-5/6 rounded bg-slate-800/70" />
              <div className="h-4 w-2/3 rounded bg-slate-800/70" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading records">
      <CyberPageLoader
        variant="banner"
        title="Querying Forensic Case Registry"
        subtitle="Verifying stored examination entries and SHA-256 chain-of-custody records."
      />
      <div className="glass-panel rounded-xl overflow-hidden animate-pulse">
        <div className="border-b border-slate-800 px-5 py-3.5 flex items-center gap-4">
          <div className="h-4 w-24 rounded bg-slate-800" />
          <div className="h-4 w-36 rounded bg-slate-800" />
          <div className="h-4 w-20 rounded bg-slate-800 ml-auto" />
        </div>
        <div className="divide-y divide-slate-800/80">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="px-5 py-4 flex items-center gap-4">
              <div className="h-4 w-28 rounded bg-slate-800/90" />
              <div className="h-4 w-44 rounded bg-slate-800/70" />
              <div className="h-4 w-20 rounded bg-slate-800/70 ml-auto" />
              <div className="h-6 w-24 rounded bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
