import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  FileSearch,
  FileText,
  LayoutDashboard,
  ScanSearch,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { RiskBadge } from './RiskBadge';

const DOCK_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/analyze', label: 'Examine', icon: ScanSearch },
  { to: '/results', label: 'Findings', icon: FileSearch },
  { to: '/reports', label: 'Dossiers', icon: FileText },
  { to: '/history', label: 'Registry', icon: Clock },
];

interface FloatingCommandDockProps {
  paletteOpen: boolean;
  onOpenPalette: () => void;
  onClosePalette: () => void;
}

export const FloatingCommandDock: React.FC<FloatingCommandDockProps> = ({
  paletteOpen,
  onOpenPalette,
  onClosePalette,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { analyses } = useForensicsStore();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (paletteOpen) {
          onClosePalette();
        } else {
          onOpenPalette();
        }
      } else if (e.key === 'Escape' && paletteOpen) {
        onClosePalette();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paletteOpen, onOpenPalette, onClosePalette]);

  useEffect(() => {
    if (!paletteOpen) {
      setQuery('');
    }
  }, [paletteOpen]);

  const matchedAnalyses = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...analyses].sort(
      (a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime()
    );
    if (!q) return sorted.slice(0, 6);
    return sorted
      .filter((item) => {
        const haystack = `${item.id} ${item.metadata.fileName} ${item.mediaType} ${item.riskLevel} ${item.sha256Hash}`.toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 8);
  }, [analyses, query]);

  return (
    <>
      <div className="no-print fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-auto max-w-[calc(100vw-1.5rem)]">
        <nav
          aria-label="Floating workspace navigation dock"
          className="floating-glass rounded-2xl px-1.5 py-1.5 flex items-center gap-1"
        >
          {DOCK_ITEMS.map(({ to, label, icon: Icon }) => {
            const isActive =
              location.pathname === to || location.pathname.startsWith(`${to}/`);
            return (
              <NavLink
                key={to}
                to={to}
                className={`relative inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="floating-dock-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-blue-600/25 border border-blue-500/40"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-300' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="relative z-10 hidden sm:inline">{label}</span>
              </NavLink>
            );
          })}

          <div className="h-5 w-px bg-slate-700/70 mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Search examination registry"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-sky-300 hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Case Index</span>
          </button>
        </nav>
      </div>

      <AnimatePresence>
        {paletteOpen && (
          <div
            className="no-print fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Examination registry lookup"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onClosePalette}
              className="fixed inset-0 bg-[#030509]/80 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-xl rounded-2xl floating-glass overflow-hidden"
            >
              <div className="flex items-center gap-3 border-b border-slate-800/90 px-4 py-3.5">
                <Search className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Query registry by filename, identifier, SHA-256 digest, or risk tier..."
                  className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={onClosePalette}
                  aria-label="Close registry lookup"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70">
                {matchedAnalyses.length === 0 ? (
                  <div className="px-5 py-8 text-center text-xs text-slate-400">
                    No examination records matched "{query}".
                  </div>
                ) : (
                  matchedAnalyses.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-800/45 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/results/${encodeURIComponent(item.id)}`);
                          onClosePalette();
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-sky-300">{item.id}</span>
                          <span className="text-slate-500" aria-hidden="true">·</span>
                          <span className="capitalize text-slate-400">{item.mediaType}</span>
                        </div>
                        <p className="mt-0.5 text-sm font-medium text-slate-100 truncate">
                          {item.metadata.fileName}
                        </p>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <RiskBadge level={item.riskLevel} />
                        <button
                          type="button"
                          onClick={() => {
                            navigate(`/reports/${encodeURIComponent(item.id)}`);
                            onClosePalette();
                          }}
                          className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          Dossier
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
