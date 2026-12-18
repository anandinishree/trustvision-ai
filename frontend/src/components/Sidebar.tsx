import React from 'react';
import {
  Activity,
  Clock,
  FileSearch,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  ScanSearch,
  Settings,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { Logo } from './Logo';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Executive Overview', icon: LayoutDashboard },
  { to: '/analyze', label: 'Media Examination', icon: ScanSearch },
  { to: '/results', label: 'Analytical Findings', icon: FileSearch },
  { to: '/reports', label: 'Forensic Dossiers', icon: FileText },
  { to: '/history', label: 'Examination Registry', icon: Clock },
  { to: '/settings', label: 'System Configuration', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { profile, session, backendState, signOut } = useForensicsStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = () => {
    onCloseMobile();
    signOut();
    navigate('/', { replace: true });
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between floating-glass rounded-2xl w-64 overflow-hidden">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
          <Link
            to="/dashboard"
            onClick={onCloseMobile}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md"
          >
            <Logo size={26} />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="px-3 py-5 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const isActive =
              location.pathname === to || location.pathname.startsWith(`${to}/`);
            return (
              <NavLink
                key={to}
                to={to}
                onClick={onCloseMobile}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive ? 'text-blue-200' : 'text-slate-300 hover:text-slate-50 hover:bg-slate-800/45'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-blue-600/20 border border-blue-500/35"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-300' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="relative z-10">{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="px-3 pt-2 border-t border-slate-800/70">
          <Link
            to="/overview"
            onClick={onCloseMobile}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 transition-colors whitespace-nowrap"
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Platform Specification</span>
          </Link>
        </div>
      </div>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="rounded-xl border border-slate-800 bg-[#090D16]/80 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <Activity className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>
              {backendState === 'connected'
                ? 'Inference Service Connected'
                : 'Analysis Service Offline'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 leading-snug">
            {backendState === 'connected'
              ? 'Active server-side evaluation'
              : 'Analysis submissions are paused until the backend is available.'}
          </p>
          {session && (
            <p className="mt-1.5 pt-1.5 border-t border-slate-800/80 font-mono text-[10px] text-sky-300 truncate">
              Signed in as {session.username}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link
            to="/settings"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-slate-800/50 transition-colors min-w-0 flex-1"
          >
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-xl object-cover border border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100 truncate">{profile.fullName}</p>
              <p className="text-[11px] text-slate-400 truncate">{profile.institution}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Terminate verified session"
            title="Sign Out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/70 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden lg:block shrink-0 pl-3 py-3">
        <div className="sticky top-3 h-[calc(100vh-1.5rem)]">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex p-3 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
