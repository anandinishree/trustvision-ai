import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { logoutLocalAccount, restoreLocalSession, updateLocalProfile } from '../services/localAuth';
import { forensicsApi } from '../services/api';
import type { AnalysisRecord, AppPreferences, AuthenticatedSession, ResearcherProfile } from '../types/forensics';
import { DEFAULT_PREFERENCES, DEFAULT_RESEARCHER_PROFILE } from '../utils/appDefaults';

const STORAGE_PREFS_KEY = 'trustvision_prefs_v1';
export type BackendConnectionState = 'checking' | 'connected' | 'disconnected';

interface ForensicsContextValue {
  analyses: AnalysisRecord[];
  backendState: BackendConnectionState;
  backendVersion?: string;
  modelsLoaded?: boolean;
  preferences: AppPreferences;
  profile: ResearcherProfile;
  session: AuthenticatedSession | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  databaseConfigured: boolean;
  isLoadingAnalyses: boolean;
  lastError: string | null;
  signOut: () => Promise<void>;
  establishSession: (user: AuthenticatedSession) => void;
  checkBackendHealth: () => Promise<boolean>;
  refreshAnalyses: () => Promise<void>;
  addOrUpdateAnalysis: (record: AnalysisRecord) => Promise<void>;
  getAnalysisById: (id: string) => AnalysisRecord | undefined;
  deleteLocalAnalysis: (id: string) => Promise<void>;
  updatePreferences: (next: Partial<AppPreferences>) => void;
  updateProfile: (next: Partial<ResearcherProfile>) => Promise<void>;
}

const ForensicsContext = createContext<ForensicsContextValue | null>(null);

function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    const saved = raw ? { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) } : DEFAULT_PREFERENCES;
    return import.meta.env.PROD ? { ...saved, apiBaseUrl: '' } : saved;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export const ForensicsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<AppPreferences>(loadPreferences);
  const [profile, setProfile] = useState<ResearcherProfile>(DEFAULT_RESEARCHER_PROFILE);
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [session, setSession] = useState<AuthenticatedSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [backendState, setBackendState] = useState<BackendConnectionState>('checking');
  const [backendVersion, setBackendVersion] = useState<string>();
  const [modelsLoaded, setModelsLoaded] = useState<boolean>();
  const [isLoadingAnalyses, setIsLoadingAnalyses] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const establishSession = useCallback((user: AuthenticatedSession) => {
    setSession(user);
    setProfile({ fullName: user.fullName, role: user.role, institution: user.institution, email: user.email, avatarUrl: DEFAULT_RESEARCHER_PROFILE.avatarUrl });
  }, []);

  useEffect(() => {
    // Remove old browser-only sample history. Analysis records are stored in SQLite by the API.
    localStorage.removeItem('trustvision_analyses_v1');
    let alive = true;
    void restoreLocalSession().then((user) => {
      if (!alive) return;
      setSession(user);
      if (user) {
        setProfile({
          fullName: user.fullName,
          role: user.role,
          institution: user.institution,
          email: user.email,
          avatarUrl: DEFAULT_RESEARCHER_PROFILE.avatarUrl,
        });
      } else {
        setProfile(DEFAULT_RESEARCHER_PROFILE);
        setAnalyses([]);
      }
      setIsAuthLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(preferences)); } catch { /* storage unavailable */ }
  }, [preferences]);

  const checkBackendHealth = useCallback(async () => {
    setBackendState('checking');
    try {
      const health = await forensicsApi.checkHealth(preferences.apiBaseUrl);
      setBackendState('connected');
      setBackendVersion(health.version);
      setModelsLoaded(health.models_loaded);
      setLastError(null);
      return true;
    } catch {
      setBackendState('disconnected');
      setBackendVersion(undefined);
      setModelsLoaded(undefined);
      return false;
    }
  }, [preferences.apiBaseUrl]);

  const refreshAnalyses = useCallback(async () => {
    if (!session?.userId) {
      setAnalyses([]);
      return;
    }
    setIsLoadingAnalyses(true);
    setLastError(null);
    try {
      setAnalyses(await forensicsApi.listAnalyses(undefined, preferences.apiBaseUrl));
    } catch {
      setLastError('Could not load saved records from SQLite. Check that the backend is running.');
    } finally {
      setIsLoadingAnalyses(false);
    }
  }, [session?.userId, preferences.apiBaseUrl]);

  useEffect(() => { void checkBackendHealth(); }, [checkBackendHealth]);
  useEffect(() => {
    if (backendState !== 'disconnected') return;
    const timer = window.setTimeout(() => void checkBackendHealth(), 15000);
    return () => window.clearTimeout(timer);
  }, [backendState, checkBackendHealth]);
  useEffect(() => { if (session?.userId) void refreshAnalyses(); else setAnalyses([]); }, [session?.userId, refreshAnalyses]);

  const addOrUpdateAnalysis = useCallback(async (record: AnalysisRecord) => {
    if (!session?.userId) throw new Error('Sign in before saving analysis records.');
    setAnalyses((prev) => [record, ...prev.filter((item) => item.id !== record.id)]);
  }, [session?.userId]);

  const getAnalysisById = useCallback((id: string) => analyses.find((item) => item.id === id), [analyses]);
  const deleteLocalAnalysis = useCallback(async (id: string) => {
    if (!session?.userId) return;
    await forensicsApi.deleteAnalysis(id, preferences.apiBaseUrl);
    setAnalyses((prev) => prev.filter((item) => item.id !== id));
  }, [session?.userId, preferences.apiBaseUrl]);

  const updatePreferences = useCallback((next: Partial<AppPreferences>) => setPreferences((prev) => ({ ...prev, ...next })), []);
  const updateProfile = useCallback(async (next: Partial<ResearcherProfile>) => {
    const updated = { ...profile, ...next };
    if (!session?.userId) return;
    await updateLocalProfile({ fullName: updated.fullName, email: updated.email, institution: updated.institution, role: updated.role });
    setProfile(updated);
  }, [profile, session?.userId]);

  const signOut = useCallback(async () => {
    await logoutLocalAccount();
    setAnalyses([]);
    setSession(null);
  }, []);

  const value = useMemo<ForensicsContextValue>(() => ({
    analyses, backendState, backendVersion, modelsLoaded, preferences,
    profile, session, isAuthenticated: session !== null, isAuthLoading,
    databaseConfigured: true, isLoadingAnalyses, lastError, signOut, establishSession,
    checkBackendHealth, refreshAnalyses, addOrUpdateAnalysis, getAnalysisById,
    deleteLocalAnalysis, updatePreferences, updateProfile,
  }), [analyses, backendState, backendVersion, modelsLoaded, preferences, profile, session, isAuthLoading, isLoadingAnalyses, lastError, signOut, establishSession, checkBackendHealth, refreshAnalyses, addOrUpdateAnalysis, getAnalysisById, deleteLocalAnalysis, updatePreferences, updateProfile]);

  return <ForensicsContext.Provider value={value}>{children}</ForensicsContext.Provider>;
};

export function useForensicsStore(): ForensicsContextValue {
  const ctx = useContext(ForensicsContext);
  if (!ctx) throw new Error('useForensicsStore must be used inside ForensicsProvider');
  return ctx;
}
