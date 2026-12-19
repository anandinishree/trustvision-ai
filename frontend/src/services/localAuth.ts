import axios from 'axios';
import type { AuthenticatedSession } from '../types/forensics';

const TOKEN_KEY = 'trustvision_session_v1';
const API_BASE = import.meta.env.PROD ? '' : import.meta.env.VITE_API_BASE_URL || '';
type AuthResponse = { token: string; user: AuthenticatedSession };

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export async function registerLocalAccount(input: {username: string; password: string; fullName: string; contactEmail: string; institution: string; role: string}) {
  const { data } = await axios.post<AuthResponse>(`${API_BASE}/api/v1/auth/register`, {
    username: input.username, password: input.password, full_name: input.fullName,
    contact_email: input.contactEmail, institution: input.institution, role: input.role,
  });
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export async function loginLocalAccount(username: string, password: string) {
  const { data } = await axios.post<AuthResponse>(`${API_BASE}/api/v1/auth/login`, { username, password });
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export async function restoreLocalSession(): Promise<AuthenticatedSession | null> {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const { data } = await axios.get<AuthenticatedSession>(`${API_BASE}/api/v1/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
    return data;
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
}

export async function updateLocalProfile(input: Pick<AuthenticatedSession, 'fullName' | 'email' | 'institution' | 'role'>) {
  const token = getAuthToken();
  const { data } = await axios.put<AuthenticatedSession>(`${API_BASE}/api/v1/auth/me`, {
    full_name: input.fullName, contact_email: input.email, institution: input.institution, role: input.role,
  }, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  return data;
}

export async function logoutLocalAccount() {
  const token = getAuthToken();
  try {
    if (token) await axios.post(`${API_BASE}/api/v1/auth/logout`, null, { headers: { Authorization: `Bearer ${token}` } });
  } finally {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function authErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    return error.response ? 'Check your account details and try again.' : 'Could not reach the backend. Please try again shortly.';
  }
  return error instanceof Error ? error.message : 'Authentication failed.';
}
