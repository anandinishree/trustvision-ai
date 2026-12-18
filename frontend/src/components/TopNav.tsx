import React from 'react';
import { Menu, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

interface TopNavProps {
  sectionTitle: string;
  breadcrumb: string;
  onOpenMobileMenu: () => void;
  onOpenQuickJump?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  sectionTitle,
  breadcrumb,
  onOpenMobileMenu,
  onOpenQuickJump,
}) => {
  return (
    <div className="no-print sticky top-3 z-30 px-3 sm:px-6 lg:px-8 pt-3">
      <header className="mx-auto max-w-7xl h-14 sm:h-16 rounded-2xl floating-glass px-4 sm:px-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/70 text-slate-300 hover:text-white shrink-0"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              TrustVision AI <span aria-hidden="true">/</span> {breadcrumb}
            </p>
            <h1 className="font-display text-sm sm:text-base font-semibold text-slate-50 truncate">
              {sectionTitle}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenQuickJump && (
            <button
              type="button"
              onClick={onOpenQuickJump}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0A0F1A]/80 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>Case Index</span>
              <kbd className="font-mono text-[10px] text-slate-400 border border-slate-700 rounded px-1 py-0.5">
                ⌘K
              </kbd>
            </button>
          )}

          <Link
            to="/analyze"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-blue-950/50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Examination</span>
          </Link>
        </div>
      </header>
    </div>
  );
};
