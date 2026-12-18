import type { User } from '@supabase/supabase-js';
import { requireSupabase } from './supabaseClient';

const AUTH_ALIAS_DOMAIN = 'accounts.trustvision.invalid';

export function usernameAuthAddress(username: string): string {
  return `${username.trim().toLowerCase()}@${AUTH_ALIAS_DOMAIN}`;
}

export function mapUserProfile(user: User) {
  const meta = user.user_metadata || {};
  return {
    userId: user.id,
    username: String(meta.username || ''),
    fullName: String(meta.full_name || ''),
    email: String(meta.contact_email || ''),
    institution: String(meta.institution || ''),
    role: String(meta.role || 'Digital Media Forensics Investigator'),
  };
}

export async function signUpWithUsername(input: {
  username: string;
  password: string;
  fullName: string;
  contactEmail: string;
  institution: string;
  role: string;
}) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email: usernameAuthAddress(input.username),
    password: input.password,
    options: {
      data: {
        username: input.username.trim().toLowerCase(),
        full_name: input.fullName.trim(),
        contact_email: input.contactEmail.trim().toLowerCase(),
        institution: input.institution.trim(),
        role: input.role.trim() || 'Digital Media Forensics Investigator',
      },
    },
  });
  if (error) throw error;
  if (!data.session) {
    throw new Error('Account created but Supabase did not start a session. Disable email confirmation for username sign-in in this Supabase project, then try signing in.');
  }
  if (!data.user) throw new Error('Supabase created no user record. Check the project Auth settings.');
  return mapUserProfile(data.user);
}

export async function signInWithUsername(username: string, password: string) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: usernameAuthAddress(username),
    password,
  });
  if (error) throw error;
  return data.user ? mapUserProfile(data.user) : null;
}

export async function signOutFromSupabase() {
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw error;
}
