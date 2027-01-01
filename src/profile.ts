// The dossier reads only the current user's aggregate case records. No account
// identifiers go into RPC arguments, URLs, browser storage or public statistics.
import type { User } from '@supabase/supabase-js';
import type { CloudProgress } from './globalStats.ts';

export const badgeKinds = ['fingerprint', 'compass', 'feather'] as const;
export type BadgeKind = (typeof badgeKinds)[number];
export type ProfileErrorKind = 'offline' | 'auth' | 'request' | 'invalid' | 'name';
export class ProfileError extends Error {
  readonly kind: ProfileErrorKind;
  constructor(kind: ProfileErrorKind) { super('dossier:' + kind); this.kind = kind; }
}
const fail = (kind: ProfileErrorKind): never => { throw new ProfileError(kind); };
const isBadge = (v: unknown): v is BadgeKind => badgeKinds.some(b => b === v);
const letter = /[\p{L}\p{N}]/u;
const nickname = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'\-]*$/u;
export function normalizeNickname(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length > 128) return fail('name');
  const text = raw.normalize('NFC').trim().replace(/ +/g, ' ');
  if ([...text].length < 2 || [...text].length > 32 || !nickname.test(text) ||
    !letter.test([...text].at(-1) ?? '')) return fail('name');
  return text;
}
export function profileIdentity(user: Pick<User, 'user_metadata' | 'app_metadata'>) {
  let name = '';
  try { name = normalizeNickname(user.user_metadata?.detective_name); } catch { /* Never display unvalidated metadata. */ }
  const badge = user.user_metadata?.detective_badge;
  const raw = Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : [user.app_metadata?.provider];
  const providers = [...new Set(raw.map(p => p === 'custom:telegram' || p === 'telegram' ? 'Telegram' : p === 'google' ? 'Google' : null).filter((p): p is 'Google' | 'Telegram' => p !== null))];
  return {name, badge: isBadge(badge) ? badge : 'fingerprint' as BadgeKind, providers};
}

const counter = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const instant = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) && Number.isFinite(Date.parse(v));
export function parseDossier(raw: unknown): CloudProgress[] {
  if (!Array.isArray(raw) || raw.length > 2000) return fail('invalid');
  const keys = new Set<string>();
  const rows = raw.map((r: unknown): CloudProgress => {
    if (r === null || typeof r !== 'object' || Array.isArray(r)) return fail('invalid');
    const {case_id, started_at, solved_at, attempts, wrong_attempts} = r as Record<string,unknown>;
    if (typeof case_id !== 'string' || !/^[a-z0-9_-]{1,96}$/i.test(case_id) || keys.has(case_id) || case_id === 'training' ||
        !instant(started_at) || (solved_at !== null && (!instant(solved_at) || Date.parse(solved_at) < Date.parse(started_at))) ||
        !counter(attempts) || !counter(wrong_attempts) || attempts - wrong_attempts !== (solved_at === null ? 0 : 1)) return fail('invalid');
    keys.add(case_id);
    return {case_id,started_at,solved_at,attempts,wrong_attempts};
  });
  if (!Number.isSafeInteger(rows.reduce((n,r)=>n+r.attempts,0))) return fail('invalid');
  return rows.sort((a,b)=>Date.parse(b.solved_at ?? b.started_at)-Date.parse(a.solved_at ?? a.started_at) || a.case_id.localeCompare(b.case_id));
}
export function summarizeDossier(rows: readonly CloudProgress[]) {
  const solved = rows.filter(r=>r.solved_at !== null).length;
  return {started:rows.length, solved, unfinished:rows.length-solved, attempts:rows.reduce((n,r)=>n+r.attempts,0)};
}

export interface ProfileTransport {
  currentUserId: () => Promise<string | null>;
  readMine: () => PromiseLike<{data:unknown;error:unknown}>;
  save: (data:{detective_name:string;detective_badge:BadgeKind})=>PromiseLike<{userId:string|null;error:unknown}>;
}
const signedIn = async (api:ProfileTransport, id:string) => {
  if (!id || await api.currentUserId() !== id) return fail('auth');
};
function checkError(raw: unknown) {
  if (raw === null || raw === undefined) return;
  const code = typeof raw === 'object' && 'code' in raw && raw.code;
  const status = typeof raw === 'object' && 'status' in raw && raw.status;
  if (['42501','PGRST301','PGRST302','PGRST303','session_not_found'].includes(String(code)) || status === 401) return fail('auth');
  return fail('request');
}
export async function readDossier(api: ProfileTransport, id:string) {
  await signedIn(api,id);
  const {data,error} = await api.readMine(); checkError(error);
  await signedIn(api,id); // Account may have changed while a response was in flight.
  return parseDossier(data);
}
export async function saveDossier(api: ProfileTransport, id:string, raw: string, badge:BadgeKind) {
  const name = normalizeNickname(raw);
  if (!isBadge(badge)) return fail('invalid');
  await signedIn(api,id);
  const result = await api.save({detective_name:name,detective_badge:badge}); checkError(result.error);
  if (result.userId !== id) return fail('auth');
  return {name,badge};
}
