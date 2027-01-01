import { useCallback, useEffect, useState } from 'react';
import { createClient, type Provider, type User } from '@supabase/supabase-js';

type Source = 'google' | 'telegram';
type Failure = 'offline' | 'cancelled' | 'unavailable' | 'callback' | 'signin' | 'signout' | 'session';
const env = import.meta.env ?? {};
const publicKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
const cloudURL = (env.VITE_SUPABASE_URL ?? '').trim();
const bool = (value: unknown) => value === 'true' || value === '1';
const returnKey = 'izkeser.oauth.returnRoute';
const authStorageKey = 'izkeser.auth.session';
const safeHash = (h: string) => /^(#(archive|profile|rules|case=(training|bonus|c(0[1-9]|[1-3][0-9]|40))))?$/.test(h) ? h : '';

function makeClient() {
  try {
    if (typeof window === 'undefined' || !publicKey || !cloudURL || new URL(cloudURL).protocol !== 'https:') return null;
    // A publishable key is intentionally public. Never initialize with an admin/service key.
    if (!publicKey.startsWith('sb_publishable_')) return null;
    return createClient(cloudURL, publicKey, {
      auth: { flowType: 'pkce', storageKey: authStorageKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  } catch { return null; }
}
export const cloud = makeClient();
const googleEnabled = Boolean(cloud) && bool(env.VITE_GOOGLE_ENABLED);
const telegramEnabled = Boolean(cloud) && bool(env.VITE_TELEGRAM_ENABLED);

function errorKind(error: unknown, fallback: Failure): Failure {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'offline';
  if (error && typeof error === 'object' && 'code' in error) {
    if (error.code === 'access_denied' || error.code === 'user_cancelled') return 'cancelled';
    if (error.code === 'provider_disabled' || error.code === 'unsupported_provider') return 'unavailable';
  }
  return fallback;
}

function rememberRoute() {
  try { sessionStorage.setItem(returnKey, safeHash(location.hash)); } catch { /* Redirect can return to the home page. */ }
}

function finishRedirect(url: URL, authFragment: URLSearchParams) {
  let target = safeHash(location.hash);
  try {
    target ||= safeHash(sessionStorage.getItem(returnKey) ?? '');
    sessionStorage.removeItem(returnKey);
  } catch { /* Storage is optional. */ }
  for (const key of ['code', 'state', 'error', 'error_code', 'error_description']) url.searchParams.delete(key);
  if (authFragment.has('error') || authFragment.has('access_token') || authFragment.has('refresh_token') || target) url.hash = target;
  const oldURL = location.href;
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  if (new URL(oldURL).hash !== location.hash) window.dispatchEvent(new Event('hashchange'));
}

let redirectResult: Promise<Failure | null> | undefined;
function completeCallback() {
  if (redirectResult) return redirectResult; // one-time code exchange even across StrictMode remounts.
  redirectResult = (async (): Promise<Failure | null> => {
    if (!cloud) return null;
    const url = new URL(location.href);
    const fragment = new URLSearchParams(url.hash.slice(1));
    const code = url.searchParams.get('code');
    const providerError = url.searchParams.get('error') ?? fragment.get('error');
    const implicit = fragment.has('access_token') || fragment.has('refresh_token');
    if (!url.searchParams.has('code') && !providerError && !implicit) return null;
    finishRedirect(url, fragment);
    if (providerError || implicit || !code || code.length > 4096) return errorKind({ code: providerError }, 'callback');
    try {
      const { data, error } = await cloud.auth.exchangeCodeForSession(code);
      return !error && data.session ? null : errorKind(error, 'callback');
    } catch (error) { return errorKind(error, 'callback'); }
  })();
  return redirectResult;
}

export function useAccount() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(cloud));
  const [error, setError] = useState<Failure | null>(null);
  useEffect(() => {
    if (!cloud) return;
    let alive = true, events = 0;
    const { data: { subscription } } = cloud.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      setUser(session?.user ?? null);
      if (event !== 'INITIAL_SESSION') events++;
    });
    const snapshot = events;
    const auth = cloud.auth;
    void completeCallback().then(async callbackError => {
      if (!alive) return;
      const { data, error } = await auth.getSession();
      if (!alive) return;
      if (snapshot === events) setUser(data.session?.user ?? null);
      setError(callbackError ?? (error ? errorKind(error, 'session') : null));
      setLoading(false);
    }).catch(error => { if (alive) { setError(errorKind(error, 'session')); setLoading(false); } });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);
  const signIn = useCallback(async (provider: Source) => {
    setError(null);
    if (!cloud || !(provider === 'google' ? googleEnabled : telegramEnabled)) { setError('unavailable'); return; }
    if (!navigator.onLine) { setError('offline'); return; }
    setLoading(true);
    try {
      rememberRoute();
      const redirectTo = new URL(location.pathname, location.origin);
      const lang = document.documentElement.lang || new URL(location.href).searchParams.get('lang');
      if (lang === 'kk' || lang === 'ru') redirectTo.searchParams.set('lang', lang);
      const { error } = await cloud.auth.signInWithOAuth({
        provider: (provider === 'telegram' ? 'custom:telegram' : 'google') as Provider,
        options: { redirectTo: redirectTo.href },
      });
      if (error) setError(errorKind(error, 'signin'));
    } catch (error) { setError(errorKind(error, 'signin')); }
    finally { setLoading(false); }
  }, []);
  // Provider SDKs deliver signed OIDC tokens. Supabase validates issuer, audience, signature, expiry and nonce.
  const signInWithToken = useCallback(async (provider: Source, credential: {token:string;nonce:string}) => {
    setError(null);
    if (!cloud || !(provider === 'google' ? googleEnabled : telegramEnabled)) { setError('unavailable'); return false; }
    if (!navigator.onLine) { setError('offline'); return false; }
    setLoading(true);
    try {
      const { data, error } = await cloud.auth.signInWithIdToken({
        provider: provider === 'telegram' ? 'custom:telegram' : 'google',
        token: credential.token, nonce: credential.nonce,
      });
      if (error || !data.session) { setError(errorKind(error, 'signin')); return false; }
      return true;
    } catch (error) { setError(errorKind(error, 'signin')); return false; }
    finally { setLoading(false); }
  }, []);
  const signOut = useCallback(async () => {
    if (!cloud) return;
    setLoading(true); setError(null);
    try {
      const { error } = await cloud.auth.signOut({ scope: 'local' });
      if (error) setError(errorKind(error, 'signout')); else setUser(null);
    } catch (error) { setError(errorKind(error, 'signout')); }
    finally { setLoading(false); }
  }, []);
  return { user, loading, error, signIn, signInWithToken, signOut, googleEnabled, telegramEnabled };
}
