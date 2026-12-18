import React, { useEffect, useState } from 'react';
import { ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { authErrorMessage, loginLocalAccount, registerLocalAccount } from '../services/localAuth';

type AuthMode = 'signin' | 'signup';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isAuthLoading } = useForensicsStore();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/dashboard';
  const [mode, setMode] = useState<AuthMode>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) navigate(redirectTarget, { replace: true });
  }, [isAuthenticated, isAuthLoading, navigate, redirectTarget]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,24}$/.test(cleanUsername)) {
      setError('Use a unique username with 3–24 letters, numbers, dots, dashes, or underscores.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (mode === 'signup' && (!fullName.trim() || !contactEmail.includes('@') || !institution.trim())) {
      setError('Enter your name, a contact email, and institution.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        await registerLocalAccount({
          username: cleanUsername,
          password,
          fullName,
          contactEmail,
          institution,
          role: 'Digital Media Forensics Investigator',
        });
      } else {
        await loginLocalAccount(cleanUsername, password);
      }
      navigate(redirectTarget, { replace: true });
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#05070B] text-slate-100 flex items-center justify-center px-4 py-10">
      <section className="w-full max-w-lg rounded-3xl border border-slate-800 bg-[#0A0F1A]/90 p-6 sm:p-9 shadow-2xl shadow-black/40">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Logo size={28} />
          <span className="inline-flex items-center gap-2 text-xs text-slate-400"><LockKeyhole className="h-4 w-4 text-sky-400" /> SQLite test login</span>
        </div>
        <div className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">TrustVision AI</p>
          <h1 className="mt-2 font-display text-2xl font-semibold">{mode === 'signup' ? 'Create an account' : 'Sign in'}</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in with a username. Contact email addresses may be shared between different accounts.
          </p>
        </div>

        {import.meta.env.DEV && mode === 'signin' && (
          <div className="mb-5 rounded-xl border border-sky-500/30 bg-sky-950/20 p-3 text-sm text-sky-200">
            Test login: <strong>tester</strong> / <strong>TrustVision123!</strong>. You can also create a separate local account.
          </div>
        )}
        {error && <div role="alert" className="mb-5 rounded-xl border border-rose-500/30 bg-rose-950/25 p-3 text-sm text-rose-200">{error}</div>}

        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block text-sm text-slate-300">
            Username
            <input required minLength={3} maxLength={24} autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#060A11] px-3.5 py-3 text-slate-100 outline-none focus:border-blue-500" placeholder="unique_username" />
          </label>
          <label className="block text-sm text-slate-300">
            Password
            <input required minLength={8} type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#060A11] px-3.5 py-3 text-slate-100 outline-none focus:border-blue-500" />
          </label>
          {mode === 'signup' && (
            <>
              <label className="block text-sm text-slate-300">
                Full name
                <input required autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#060A11] px-3.5 py-3 text-slate-100 outline-none focus:border-blue-500" />
              </label>
              <label className="block text-sm text-slate-300">
                Contact email <span className="text-slate-500">(not used to sign in)</span>
                <input required type="email" autoComplete="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#060A11] px-3.5 py-3 text-slate-100 outline-none focus:border-blue-500" />
              </label>
              <label className="block text-sm text-slate-300">
                Institution
                <input required autoComplete="organization" value={institution} onChange={(event) => setInstitution(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#060A11] px-3.5 py-3 text-slate-100 outline-none focus:border-blue-500" />
              </label>
              <p className="text-xs leading-relaxed text-amber-200/90">Contact email is not verified and cannot be used for password recovery. Authentication uses the unique username. Configure a recovery method before using this for sensitive data.</p>
            </>
          )}
          <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
            <span>{busy ? 'Connecting…' : mode === 'signup' ? 'Create account' : 'Sign in'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-slate-800 pt-5 text-sm">
          <button type="button" onClick={() => { setError(null); setMode(mode === 'signup' ? 'signin' : 'signup'); }} className="text-sky-300 hover:text-sky-200">
            {mode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Create one'}
          </button>
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5" /> Analysis history is private to your account.</p>
        </div>
      </section>
    </main>
  );
};
