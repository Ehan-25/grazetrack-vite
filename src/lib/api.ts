import type { AnimalGroup, FarmProfile, Field, GrazingEvent, MilkRecord } from './types';
import { setActiveAccount } from './localStore';
import { getSupabaseAnonKey, getSupabaseClient, getSupabaseUrl, isSupabaseConfigured } from './supabase';
const SESSION_KEY = 'gt_supabase_session';
const LEGACY_SESSION_KEY = 'gt_api_session';

type AuthMode = 'signin' | 'signup';

export type FarmData = {
  fields: Field[];
  events: GrazingEvent[];
  groups: AnimalGroup[];
  milk_records?: MilkRecord[];
  farm: FarmProfile | null;
  updated_at: string | null;
};

export type FarmDataInput = {
  fields: Field[];
  events: GrazingEvent[];
  groups: AnimalGroup[];
  milk_records: MilkRecord[];
  farm: FarmProfile | null;
  expected_updated_at: string | null;
};

export type AccountInfo = { id: string; email: string; date_joined: string; avatarUrl: string | null };
export type OAuthProvider = 'google' | 'apple' | 'azure';
export type OAuthProviderStatus = Record<OAuthProvider, boolean>;
let authSubscription: { unsubscribe: () => void } | null = null;

export function hasApiSession() {
  return localStorage.getItem(SESSION_KEY) === '1';
}

export function isAuthExpired() {
  return !hasApiSession();
}

function updateLocalSession(user: { id: string } | null) {
  localStorage.removeItem(LEGACY_SESSION_KEY);
  if (user) {
    localStorage.setItem(SESSION_KEY, '1');
    setActiveAccount(user.id);
  } else {
    localStorage.removeItem(SESSION_KEY);
    setActiveAccount(null);
  }
  window.dispatchEvent(new CustomEvent('gt:auth-changed'));
}

export function clearApiSession() {
  updateLocalSession(null);
}

export async function initializeAuth() {
  if (!isSupabaseConfigured()) {
    clearApiSession();
    return;
  }
  const supabase = getSupabaseClient();
  if (!authSubscription) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      updateLocalSession(session?.user ?? null);
    });
    authSubscription = data.subscription;
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  updateLocalSession(data.session?.user ?? null);
}

export async function authenticate(email: string, password: string, mode: AuthMode, confirmPassword?: string, fullName?: string) {
  const supabase = getSupabaseClient();
  if (mode === 'signin') {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    updateLocalSession(data.user);
    return { needsEmailConfirmation: false };
  }
  if (password !== confirmPassword) throw new Error('Passwords do not match.');
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { full_name: fullName?.trim() ?? '' } },
  });
  if (error) throw error;
  updateLocalSession(data.session?.user ?? null);
  return { needsEmailConfirmation: !data.session };
}

export async function getOAuthProviders(): Promise<OAuthProviderStatus> {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) throw new Error('Supabase is not configured.');
  const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/settings`, {
    headers: { apikey: anonKey },
  });
  if (!response.ok) throw new Error('Could not load Supabase sign-in providers.');
  const settings = await response.json() as { external?: Record<string, boolean> };
  return {
    google: settings.external?.google === true,
    apple: settings.external?.apple === true,
    azure: settings.external?.azure === true,
  };
}

export async function beginOAuthSignIn(provider: OAuthProvider) {
  const redirectTo = `${window.location.origin}/auth/callback`;
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      ...(provider === 'azure' ? { scopes: 'email profile openid' } : {}),
    },
  });
  if (error) throw error;
}

export async function completeOAuthSignIn() {
  const { data, error } = await getSupabaseClient().auth.getUser();
  if (error) throw error;
  updateLocalSession(data.user);
}

export async function requestPasswordReset(email: string) {
  const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw error;
  return { detail: 'If an account exists for that email, a password reset link has been sent.' };
}

export async function confirmPasswordReset(password: string, confirmPassword: string) {
  if (password !== confirmPassword) throw new Error('Passwords do not match.');
  const { error } = await getSupabaseClient().auth.updateUser({ password });
  if (error) throw error;
  return { detail: 'Your password has been updated.' };
}

function getHttpsAvatarUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export async function getCurrentAccount(): Promise<AccountInfo> {
  const { data, error } = await getSupabaseClient().auth.getUser();
  if (error) throw error;
  const metadata = data.user.user_metadata;
  return {
    id: data.user.id,
    email: data.user.email ?? '',
    date_joined: data.user.created_at,
    avatarUrl: getHttpsAvatarUrl(metadata.avatar_url ?? metadata.picture),
  };
}

export async function changeAccountPassword(newPassword: string) {
  const { error } = await getSupabaseClient().auth.updateUser({ password: newPassword });
  if (error) throw error;
  return { detail: 'Password updated.' };
}

export async function logoutAccount() {
  const { error } = await getSupabaseClient().auth.signOut();
  if (error) throw error;
  updateLocalSession(null);
}

export async function getFarmData(): Promise<FarmData | null> {
  const { data, error } = await getSupabaseClient()
    .from('grazetrack_farm_data')
    .select('fields,events,groups,milk_records,farm,updated_at')
    .maybeSingle();
  if (error) throw error;
  return data as FarmData | null;
}

export async function saveFarmData(input: FarmDataInput): Promise<FarmData | { conflict: true }> {
  const { data, error } = await getSupabaseClient().rpc('save_grazetrack_farm_data', {
    p_fields: input.fields,
    p_events: input.events,
    p_groups: input.groups,
    p_milk_records: input.milk_records,
    p_farm: input.farm,
    p_expected_updated_at: input.expected_updated_at,
  });
  if (error) throw error;
  const result = data as { conflict: boolean; farm_data?: FarmData };
  if (result.conflict) return { conflict: true };
  if (!result.farm_data) throw new Error('Supabase did not return the saved farm data.');
  return result.farm_data;
}
