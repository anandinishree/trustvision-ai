import React, { useState } from 'react';
import { ArrowLeft, Compass, ShieldAlert } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AmbientBackdrop, FloatingPanel, LiveScanSweep } from '../components/FloatingMotion';
import { Logo } from '../components/Logo';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { CYBER_404_IMAGE_URL } from '../utils/appDefaults';

export const NotFoundPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useForensicsStore();
  const [imgError, setImgError] = useState(false);

  const primaryDestination = isAuthenticated ? '/dashboard' : '/';
  const primaryLabel = isAuthenticated ? 'Return to Forensic Overview' : 'Return to Verification Gate';

  return (
    <div className="min-h-screen bg-[#05070B] text-slate-100 flex flex-col relative overflow-x-hidden">
      <AmbientBackdrop />

      {/* Minimal Header */}
      <header className="relative z-10 w-full border-b border-slate-800/80 bg-[#05070B]/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to={primaryDestination}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg"
          >
            <Logo size={28} />
          </Link>

          <Link
            to={primaryDestination}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 shadow-md shadow-blue-950/50"
          >
            <span>{primaryLabel}</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <FloatingPanel className="w-full max-w-6xl">
          <div className="floating-glass rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Column: Formal 404 Diagnostic & Recovery Controls */}
            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono font-semibold text-rose-400 tabular-nums">
                    HTTP 404
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Directory Resolution Fault</span>
                  <span aria-hidden="true">·</span>
                  <span>Perimeter Guard Active</span>
                </div>

                <div className="space-y-3">
                  <p className="font-mono text-5xl sm:text-6xl font-bold tracking-tight text-slate-50 tabular-nums">
                    404
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 text-balance">
                    Requested Resource Not Found
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                    The specified workspace route or forensic endpoint does not exist within the verified TrustVision AI directory, or access to the requested resource path has been restricted.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#080C14]/90 p-4 space-y-2">
                  <p className="text-xs font-medium text-slate-400">
                    Unresolved Path Identifier
                  </p>
                  <p className="font-mono text-xs sm:text-sm text-sky-300 break-all">
                    {location.pathname}
                    {location.search}
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-2 border-t border-slate-800/80">
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={primaryDestination}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-blue-950/50"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>{primaryLabel}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A0F1A]/85 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Navigate Back</span>
                  </button>

                  {isAuthenticated && (
                    <Link
                      to="/history"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A0F1A]/85 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Inspect Case Registry</span>
                    </Link>
                  )}
                </div>

                <p className="text-xs text-slate-500">
                  Unmatched endpoints are automatically isolated from active multimodal verification pipelines.
                </p>
              </div>
            </div>

            {/* Right Column: High-Fidelity Cybersecurity Perimeter Lockdown Visual */}
            <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[460px] bg-[#04060A] border-t lg:border-t-0 lg:border-l border-slate-800/80 overflow-hidden">
              {!imgError ? (
                <img
                  src={CYBER_404_IMAGE_URL}
                  alt="Sealed cybersecurity perimeter vault barrier indicating an unavailable 404 route"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-[#0A1220] via-[#070B13] to-[#05070B] flex flex-col items-center justify-center p-8 text-center">
                  <div className="h-16 w-16 rounded-2xl border border-rose-500/35 bg-rose-500/10 flex items-center justify-center">
                    <ShieldAlert className="h-8 w-8 text-rose-400" aria-hidden="true" />
                  </div>
                  <p className="mt-4 font-display text-base font-semibold text-slate-100">
                    Perimeter Boundary Sealed
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs text-slate-400">
                    Error 404 · The requested endpoint is outside the verified application routing table.
                  </p>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070B] via-[#05070B]/30 to-transparent" />
              <LiveScanSweep tone="cyan" />

              <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-blue-500/25 bg-[#05070B]/85 px-4 py-3 backdrop-blur-md flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-medium text-slate-200 truncate">
                    Perimeter Integrity Enforced
                  </span>
                </div>
                <span className="font-mono text-xs text-sky-300 tabular-nums whitespace-nowrap shrink-0">
                  Status 404
                </span>
              </div>
            </div>
          </div>
        </FloatingPanel>
      </main>
    </div>
  );
};
