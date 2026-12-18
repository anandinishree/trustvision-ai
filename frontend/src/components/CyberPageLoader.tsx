import React, { useState } from 'react';
import { ArrowRight, Loader2, Shield } from 'lucide-react';
import { CYBER_LOADING_IMAGE_URL } from '../utils/appDefaults';
import { AmbientBackdrop, LiveScanSweep } from './FloatingMotion';
import { Logo } from './Logo';

interface CyberPageLoaderProps {
  variant?: 'fullscreen' | 'banner';
  title?: string;
  subtitle?: string;
  showSkip?: boolean;
  onSkip?: () => void;
}

export const CyberPageLoader: React.FC<CyberPageLoaderProps> = ({
  variant = 'fullscreen',
  title = 'Initializing Cybersecurity Environment',
  subtitle = 'Validating cryptographic workspace integrity and loading forensic inspection modules.',
  showSkip = false,
  onSkip,
}) => {
  const [imgError, setImgError] = useState(false);

  if (variant === 'banner') {
    return (
      <div
        className="glass-panel rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch"
        role="status"
        aria-live="polite"
      >
        <div className="sm:col-span-4 relative min-h-[120px] bg-[#04060A] overflow-hidden">
          {!imgError ? (
            <img
              src={CYBER_LOADING_IMAGE_URL}
              alt="Cybersecurity cryptographic shield initialization graphic"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-center opacity-90"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#081226] via-[#060B14] to-[#05070B] flex flex-col items-center justify-center p-4 text-center">
              <Shield className="h-8 w-8 text-blue-400" aria-hidden="true" />
              <span className="mt-1.5 text-[11px] font-medium text-sky-300">
                Forensic Security Core
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#080C13]/90 hidden sm:block" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080C13]/85 via-transparent to-transparent sm:hidden" />
          <LiveScanSweep tone="cobalt" />
        </div>

        <div className="sm:col-span-8 p-5 flex flex-col justify-center space-y-2.5">
          <div className="flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-sm sm:text-base font-semibold text-slate-100">
              {title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{subtitle}</p>
          <div className="h-1.5 w-full max-w-md rounded-full bg-slate-800/90 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-blue-600 via-sky-400 to-blue-500 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#05070B] text-slate-100 relative overflow-hidden flex flex-col items-center justify-center px-4 py-8"
      role="status"
      aria-live="polite"
      aria-label={title}
    >
      <AmbientBackdrop />

      <div className="relative z-10 w-full max-w-2xl floating-glass rounded-2xl overflow-hidden shadow-2xl shadow-black/70">
        <div className="relative aspect-video w-full bg-[#04060A] overflow-hidden">
          {!imgError ? (
            <img
              src={CYBER_LOADING_IMAGE_URL}
              alt="TrustVision AI cybersecurity shield and cryptographic verification core"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#0A1428] via-[#070C16] to-[#05070B] flex flex-col items-center justify-center p-8 text-center">
              <div className="h-16 w-16 rounded-2xl border border-blue-500/35 bg-blue-500/12 flex items-center justify-center">
                <Shield className="h-8 w-8 text-blue-400" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-sm font-semibold text-slate-200">
                Cryptographic Verification Shield
              </p>
              <p className="mt-1 text-xs text-slate-400">
                TrustVision AI Digital Media Forensics Environment
              </p>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080C13] via-[#080C13]/35 to-transparent" />
          <LiveScanSweep tone="cobalt" />

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3">
            <Logo size={24} />
            <span className="font-mono text-[11px] font-medium text-sky-300 bg-[#05070B]/80 border border-blue-500/30 rounded-lg px-2.5 py-1 backdrop-blur-md">
              TLS · SHA-256 Active
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5 bg-[#080C13]/95 border-t border-slate-800/80">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-slate-50">
                {title}
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{subtitle}</p>
          </div>

          <div className="space-y-2">
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-blue-600 via-sky-400 to-blue-500 animate-pulse" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Multimodal Forensics &amp; Identity Gate</span>
              {showSkip && onSkip && (
                <button
                  type="button"
                  onClick={onSkip}
                  className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded px-1.5 py-0.5"
                >
                  <span>Proceed Immediately</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
