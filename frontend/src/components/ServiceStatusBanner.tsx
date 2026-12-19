import React, { useState } from 'react';
import { Info, RefreshCw, Settings, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useForensicsStore } from '../hooks/useForensicsStore';

export const ServiceStatusBanner: React.FC = () => {
  const { backendState, modelsLoaded, preferences, checkBackendHealth } = useForensicsStore();
  const [dismissed, setDismissed] = useState(false);
  if (backendState === 'connected') return (
    <div role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 px-4 py-2.5 text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold text-emerald-300">Backend connected</span>
      <span>{modelsLoaded ? 'Image model ready' : 'Detection model not configured'}</span>
    </div>
  );
  if (dismissed) return null;

  return (
    <div className="rounded-2xl border border-amber-500/25 bg-amber-950/15 px-4 py-3 text-slate-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-3">
        <Info className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs leading-relaxed text-slate-300">
          <span className="font-semibold text-amber-200">Analysis service unavailable.</span>{' '}
          No client-side prediction is generated. Start the FastAPI service at{' '}
          <code className="font-mono text-sky-200">{preferences.apiBaseUrl || window.location.origin}</code> before submitting media.
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button type="button" onClick={() => void checkBackendHealth()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800">
          <RefreshCw className={`h-3.5 w-3.5 ${backendState === 'checking' ? 'animate-spin' : ''}`} /> Check service
        </button>
        <Link to="/settings" className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/12 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-blue-500/20">
          <Settings className="h-3.5 w-3.5" /> Settings
        </Link>
        <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss service notice" className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800"><X className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
};
