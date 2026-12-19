import React, { useState } from 'react';
import { CheckCircle2, LogOut, RefreshCw, Save, Server, ShieldCheck, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { DashboardLayout } from '../layouts/DashboardLayout';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    profile,
    session,
    preferences,
    backendState,
    backendVersion,
    updateProfile,
    updatePreferences,
    checkBackendHealth,
    databaseConfigured,
    signOut,
  } = useForensicsStore();

  const [fullName, setFullName] = useState(profile.fullName);
  const [role, setRole] = useState(profile.role);
  const [institution, setInstitution] = useState(profile.institution);
  const [email, setEmail] = useState(profile.email);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [apiBaseUrl, setApiBaseUrl] = useState(preferences.apiBaseUrl);
  const [prefsSaved, setPrefsSaved] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || (email && !email.includes('@'))) {
      setProfileError('Please provide a name and a valid email address if entered.');
      return;
    }
    setProfileError(null);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        role: role.trim(),
        institution: institution.trim(),
        email: email.trim(),
      });
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2200);
    } catch (cause) {
      setProfileError(cause instanceof Error ? cause.message : 'Could not save researcher profile.');
    }
  };

  const handleSaveApiUrl = async () => {
    const cleaned = import.meta.env.PROD ? '' : apiBaseUrl.trim().replace(/\/+$/, '');
    setApiBaseUrl(cleaned);
    updatePreferences({ apiBaseUrl: cleaned });
    setPrefsSaved(true);
    window.setTimeout(() => setPrefsSaved(false), 2200);
    await checkBackendHealth();
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <DashboardLayout title="System Configuration & Credentials" breadcrumb="Configuration">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* User Profile */}
        <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-blue-400" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Investigator Credentials
                </h2>
                <p className="text-xs text-slate-400">
                  Researcher profile is active for this session.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/25 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-950/45 transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Terminate Session</span>
            </button>
          </div>

          {session && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2 text-emerald-300 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>SQLite test account · {session.username}</span>
                </span>
              </div>
              <p className="font-mono text-[11px] text-sky-300 break-all">
                Account ID: {session.userId}
              </p>
              <p className="text-[11px] text-slate-400">
                Sign-in: unique username · Contact email may be shared between accounts.
              </p>
            </div>
          )}

          <div className="flex items-center gap-4">
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-xl object-cover border border-slate-700 shrink-0"
            />
            <div>
              <p className="font-display text-sm font-semibold text-slate-100">{profile.fullName}</p>
              <p className="text-xs text-slate-400">{profile.role}</p>
              <p className="text-xs text-slate-500">{profile.institution}</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileError && (
              <p role="alert" className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-3 py-2">
                {profileError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="profile-role" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Role / Title
                </label>
                <input
                  id="profile-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="profile-inst" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Institution / Lab
                </label>
                <input
                  id="profile-inst"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="profile-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {profileSaved ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Investigator credentials updated.</span>
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-500 transition-colors shadow-md shadow-blue-950/40"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Update Credentials</span>
              </button>
            </div>
          </form>
        </section>

        {/* Preferences & Backend Connection */}
        <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-800/80 pb-4">
            <Server className="h-5 w-5 text-sky-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Workspace Preferences &amp; Inference Endpoint
              </h2>
              <p className="text-xs text-slate-400">
                Configure FastAPI endpoint connectivity and client verification behavior.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="api-base-url" className="block text-xs font-medium text-slate-300 mb-1.5">
                {import.meta.env.PROD ? 'Backend connection' : 'FastAPI base URL'}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="api-base-url"
                  type="url"
                  disabled={import.meta.env.PROD}
                  value={import.meta.env.PROD ? window.location.origin : apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-[#080C14]/85 px-3 py-2 text-sm font-mono text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveApiUrl()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/12 px-4 py-2 text-xs font-medium text-sky-200 hover:bg-blue-500/20 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${backendState === 'checking' ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>Save &amp; Verify Health</span>
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                Connection State:{' '}
                <strong className={backendState === 'connected' ? 'text-emerald-400' : 'text-amber-300'}>
                  {backendState === 'connected'
                    ? `Connected (${backendVersion || 'FastAPI Ready'})`
                    : backendState === 'checking'
                    ? 'Verifying /api/v1/health...'
                    : 'Analysis service disconnected'}
                </strong>
                {prefsSaved && <span className="ml-2 text-emerald-400">· Configuration Stored</span>}
              </p>
            </div>

            <div className="divide-y divide-slate-800/80 border-t border-slate-800/80 pt-2">
              <div className="py-3">
                <p className="text-sm font-medium text-slate-200">SQLite test database</p>
                <p className="text-xs text-slate-400">{databaseConfigured ? 'Accounts and analysis history are stored by the FastAPI service in SQLite.' : 'SQLite database is not configured.'}</p>
              </div>
              <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-slate-200">Automatic SHA-256 Computation</p>
                  <p className="text-xs text-slate-400">
                    Compute cryptographic digest locally via the Web Crypto API upon artifact selection.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.autoComputeSha256}
                  onChange={(e) => updatePreferences({ autoComputeSha256: e.target.checked })}
                  className="h-4 w-4 accent-blue-500 shrink-0"
                />
              </label>

              <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-slate-200">Spatial Floating Transitions</p>
                  <p className="text-xs text-slate-400">
                    Enable smooth floating surfaces, ambient drift, and optical scan animations.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={!preferences.reducedMotion}
                  onChange={(e) => updatePreferences({ reducedMotion: !e.target.checked })}
                  className="h-4 w-4 accent-blue-500 shrink-0"
                />
              </label>

              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-200">Default Dossier Export Format</p>
                  <p className="text-xs text-slate-400">Primary serialization format utilized by the Export Dossier control.</p>
                </div>
                <select
                  value={preferences.defaultReportFormat}
                  onChange={(e) =>
                    updatePreferences({ defaultReportFormat: e.target.value as 'json' | 'markdown' })
                  }
                  aria-label="Default dossier export format"
                  className="rounded-lg border border-slate-700 bg-[#080C14] px-3 py-1.5 text-xs text-slate-100"
                >
                  <option value="json">JSON Dossier</option>
                  <option value="markdown">Markdown Document</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/dashboard"
                className="rounded-xl border border-slate-700 bg-[#0A0F1A]/80 px-3.5 py-2 text-xs font-medium text-sky-300 hover:bg-slate-800 transition-colors"
              >
                Return to Executive Overview
              </Link>
            </div>
          </div>
        </section>

        {/* Application Information & API Contract */}
        <section className="lg:col-span-12 glass-panel rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Application Information &amp; Backend Integration Contract
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-4xl">
            TrustVision AI is an academic multimodal digital media forensics frontend built with React, TypeScript, Tailwind CSS, Recharts, and Axios. It enforces strict separation between client-side file integrity verification and backend deepfake detection models—never fabricating neural network accuracies or synthetic attribution maps in the browser.
          </p>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-4">Method</th>
                  <th className="py-2.5 pr-4">Endpoint</th>
                  <th className="py-2.5">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-blue-400">POST</td>
                  <td className="py-2.5 pr-4 font-mono">/api/v1/analyses</td>
                  <td className="py-2.5">Submit media artifact via multipart/form-data; returns analysis_id and processing state.</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-sky-400">GET</td>
                  <td className="py-2.5 pr-4 font-mono">/api/v1/analyses/{'{analysis_id}'}</td>
                  <td className="py-2.5">Polled until inference concludes; returns likelihood estimates, Trust Score, and attribution payloads.</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-sky-400">GET</td>
                  <td className="py-2.5 pr-4 font-mono">/api/v1/analyses</td>
                  <td className="py-2.5">Retrieves archival examination records for summary analytics and the examination registry.</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono text-sky-400">GET</td>
                  <td className="py-2.5 pr-4 font-mono">/api/v1/health</td>
                  <td className="py-2.5">Checks whether the FastAPI inference endpoint is reachable.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};
