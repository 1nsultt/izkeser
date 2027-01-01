// Server-verified aggregates only. A missing/offline backend must never look like a quiet day.
export type CaseStats = Readonly<{
  started: number; solved: number; unfinished: number; failed: number; attempts: number; solveRate: number | null;
}>;
export type CloudProgress = Readonly<{
  case_id: string; started_at: string; solved_at: string | null; attempts: number; wrong_attempts: number;
}>;
export type CloudVerdict = Readonly<{correct: boolean; attempts: number; solved: boolean}>;
type RpcArgs = Record<string, string | string[]>;
type RpcResult = { data: unknown; error: unknown };
export type StatsTransport = (name: string, args: RpcArgs) => PromiseLike<RpcResult>;
export class CaseStatsError extends Error {
  readonly kind: 'unconfigured'|'offline'|'request'|'invalid'|'auth';
  constructor(kind: CaseStatsError['kind']) {
    super(`case-stats:${kind}`); this.name = 'CaseStatsError'; this.kind = kind;
  }
}
function invalid(): never { throw new CaseStatsError('invalid'); }
function dict(value: unknown): Record<string,unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
  return value as Record<string,unknown>;
}
function count(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : invalid();
}
function bool(value: unknown): boolean { return typeof value === 'boolean' ? value : invalid(); }
function identifier(value: unknown): string {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(value) ? value : invalid();
}
function timestamp(value: unknown): string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : invalid();
}
export function parseCaseStats(raw: unknown): CaseStats {
  const row = dict(raw);
  const started = count(row.started), solved = count(row.solved), unfinished = count(row.unfinished);
  const failed = count(row.failed), attempts = count(row.attempts), rate = row.solveRate;
  if (solved + unfinished !== started || failed > unfinished || attempts < solved + failed) return invalid();
  if (started === 0 ? (rate !== null && rate !== 0) || attempts !== 0
      : typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0 || rate > 100 || Math.abs(rate - (solved / started) * 100) > 0.050001)
    return invalid();
  return {started, solved, unfinished, failed, attempts, solveRate: started===0?null:rate as number | null};
}
function parseProgress(raw: unknown): CloudProgress {
  const row = dict(raw), case_id = identifier(row.case_id), started_at = timestamp(row.started_at);
  const solved_at = row.solved_at === null ? null : timestamp(row.solved_at);
  const attempts = count(row.attempts), wrong_attempts = count(row.wrong_attempts);
  if (wrong_attempts > attempts || (solved_at !== null && attempts === 0)) return invalid();
  return {case_id, started_at, solved_at, attempts, wrong_attempts};
}
function parseVerdict(raw: unknown): CloudVerdict {
  const row = dict(raw), correct = bool(row.correct), solved = bool(row.solved), attempts = count(row.attempts);
  if (attempts === 0 || (correct && !solved)) return invalid();
  return {correct, attempts, solved};
}
const defaultTransport: StatsTransport = async (name, args) => {
  const {cloud} = await import('./cloud.ts');
  if (!cloud) throw new CaseStatsError('unconfigured');
  return await cloud.rpc(name,args);
};
export function createCaseStatsAPI(transport: StatsTransport = defaultTransport) {
  const call = async (name: string, args: RpcArgs): Promise<unknown> => {
    try {
      const {data,error} = await transport(name,args);
      if (error !== null && error !== undefined) {
        const code = typeof error === 'object' && 'code' in error ? error.code : null;
        if (code === '42501' || code === 'PGRST301' || code === 'PGRST303') throw new CaseStatsError('auth');
        throw new CaseStatsError('request');
      }
      return data;
    } catch (e) {
      if (e instanceof CaseStatsError) throw e;
      throw new CaseStatsError(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'request');
    }
  };
  return {
    async readCaseStats(caseId: string): Promise<CaseStats> {
      return parseCaseStats(await call('case_stats',{p_case_id:identifier(caseId)}));
    },
    async recordStart(caseId: string): Promise<CloudProgress> {
      const id = identifier(caseId), progress = parseProgress(await call('case_start',{p_case_id:id}));
      if (progress.case_id !== id) return invalid();
      return progress;
    },
    async recordAttempt(caseId: string,suspectId: string,evidenceIds: readonly string[],attemptId: string): Promise<CloudVerdict> {
      if (typeof attemptId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(attemptId) ||
          !Array.isArray(evidenceIds) || evidenceIds.length === 0 || evidenceIds.length > 64 || new Set(evidenceIds).size !== evidenceIds.length) return invalid();
      return parseVerdict(await call('case_submit',{p_case_id:identifier(caseId),p_suspect_id:identifier(suspectId),
        p_evidence_ids:evidenceIds.map(identifier),p_attempt_id:attemptId}));
    },
  };
}
export const {readCaseStats, recordStart, recordAttempt} = createCaseStatsAPI();
