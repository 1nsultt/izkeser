// All calendar arithmetic uses fixed UTC+05:00 (Kazakhstan), never the browser's timezone.
// This is a finite authored season, not a promise of newly generated plots indefinitely.
import type { Case, Player, Progress, Verdict } from './types';
import {sanitizeReconstruction} from './reconstruction.ts';
import {sanitizeSuspect} from './suspect-mode.ts';
import {sanitizeRoom} from './suspect-room.ts';

export const STORAGE_KEY = 'delo-dnya.player.v1';
export const SEASON_LENGTH = 40;
const DAY_MS = 86_400_000;
const UTC_OFFSET = 5 * 3_600_000;
const PREMIERE = Date.UTC(2026, 11, 30, 19); // 2026-12-31 00:00 locally
const MAX_NOTES = 3000;
const MAX_CASES = 200;
const MAX_MATERIALS = 80;
const MAX_ATTEMPTS = 9999;
const STORE_LIMIT = 2_000_000;
const localDay = (ms:number):number => Math.floor((ms + UTC_OFFSET) / DAY_MS);

export function dayInfo(date:Date = new Date()) {
  const timestamp = Number.isFinite(date?.getTime()) ? date.getTime() : PREMIERE;
  const serial = localDay(timestamp);
  const day = Math.max(0, serial - localDay(PREMIERE));
  return {
    day,
    index: day % SEASON_LENGTH,
    season: 1 + Math.floor(day / SEASON_LENGTH),
    dateKey: new Date(serial * DAY_MS).toISOString().slice(0,10),
    nextAt: (serial + 1) * DAY_MS - UTC_OFFSET
  };
}

export function unlocked(day:ReturnType<typeof dayInfo>, caseIndex:number):boolean {
  return Number.isInteger(caseIndex) && caseIndex >= 0 && caseIndex < SEASON_LENGTH && caseIndex <= day.day;
}

const plain = (v:unknown):v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const dangerousKeys = new Set(['__proto__','constructor','prototype']);
function isId(x:unknown): x is string {
  return typeof x === 'string' && /^[\p{L}\p{N}_-]{1,64}$/u.test(x) && !dangerousKeys.has(x);
}
function integer(value:unknown, max:number, min=0):number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : min;
}
function ids(raw:unknown):string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.slice(0,MAX_MATERIALS).filter(isId))];
}
function timestamp(raw:unknown):string|undefined {
  // Only tagged instants, never implicit browser-local datetime strings.
  if (typeof raw !== 'string' || raw.length>40 || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/i.test(raw)) return;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}
const scoreFor = (hints:number,attempts:number):number => Math.max(20,100 - 12*hints - 10*Math.max(0,attempts-1));
const defaults = ():Player => ({version:1,progress:{},sound:false,reducedMotion:false});

function cleanProgress(raw:Record<string,unknown>):Progress {
  const opened = ids(raw.opened);
  const progress:Progress = {
    opened, pinned: ids(raw.pinned).filter(i=>opened.includes(i)),
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0,MAX_NOTES) : '',
    hints: integer(raw.hints,3), attempts: integer(raw.attempts,MAX_ATTEMPTS)
  };
  if (Array.isArray(raw.interviewed)) progress.interviewed=ids(raw.interviewed);
  if (raw.reconstruction) progress.reconstruction=sanitizeReconstruction(raw.reconstruction);
  const start = timestamp(raw.startedAt);
  if (start) progress.startedAt = start;
  const v = raw.verdict;
  if (!plain(v) || v.correct !== true || !isId(v.suspectId)) return progress;
  const finishedAt = timestamp(v.finishedAt);
  const evidenceIds = ids(v.evidenceIds);
  if (!finishedAt || !Array.isArray(v.evidenceIds) || evidenceIds.length !== v.evidenceIds.length ||
      evidenceIds.length < 2 || evidenceIds.length > MAX_MATERIALS || !evidenceIds.every(id=>opened.includes(id))) return progress;
  const attempts = integer(v.attempts,MAX_ATTEMPTS,1), hints = integer(v.hints,3);
  progress.attempts=Math.max(attempts,progress.attempts); progress.hints=Math.max(hints,progress.hints);
  progress.verdict = {suspectId:v.suspectId,evidenceIds,finishedAt,correct:true,hints,attempts,score:scoreFor(hints,attempts)};
  return progress;
}

/** Validates imported/persisted data; limits its size and disallows prototype keys.
 * Not anti-cheat: all mystery logic intentionally stays on the player's device. */
export function sanitizePlayer(value:unknown):Player {
  const out=defaults();
  if (!plain(value) || value.version !== 1) return out;
  out.sound = value.sound === true; out.reducedMotion = value.reducedMotion === true;
  if(value.suspect)out.suspect=sanitizeSuspect(value.suspect);
  if(value.suspectRoom)out.suspectRoom=sanitizeRoom(value.suspectRoom);
  if (!plain(value.progress)) return out;
  let count=0;
  for (const key in value.progress) {
    if (!Object.prototype.hasOwnProperty.call(value.progress,key) || !isId(key)) continue;
    if (count++>=MAX_CASES) break;
    const raw=value.progress[key];
    if (plain(raw)) out.progress[key]=cleanProgress(raw);
  }
  return out;
}

export function loadPlayer():Player {
  try {
    const raw=globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw || raw.length>STORE_LIMIT) return defaults();
    return sanitizePlayer(JSON.parse(raw));
  } catch { return defaults(); }
}
export function savePlayer(player:Player):boolean {
  try {
    const raw=JSON.stringify(sanitizePlayer(player));
    if(raw.length>STORE_LIMIT || !globalThis.localStorage) return false;
    globalThis.localStorage.setItem(STORAGE_KEY,raw);
    return true;
  } catch { return false; }
}

function exactProof(c:Case, suspectId:unknown, rawIds:unknown, opened:readonly string[]):boolean {
  if (suspectId!==c.solution.suspectId || !c.suspects.some(s=>s.id===suspectId) || !Array.isArray(rawIds)) return false;
  const wanted=c.solution.requiredEvidenceIds;
  if (wanted.length<2 || new Set(wanted).size!==wanted.length || rawIds.length!==wanted.length) return false;
  const given=ids(rawIds);
  return given.length===wanted.length && wanted.every(id=>given.includes(id) && opened.includes(id) && c.evidence.some(e=>e.id===id));
}

/** Attempts INCLUDES the submission being evaluated. The caller persists a verdict only on success. */
export function evaluateVerdict(c:Case, p:Progress, suspectId:string, evidenceIds:string[], now:Date = new Date()):Verdict {
  const attempts = integer(integer(p.attempts,MAX_ATTEMPTS)+1,MAX_ATTEMPTS,1);
  const hints = integer(p.hints,3);
  const correct = exactProof(c,suspectId,evidenceIds,ids(p.opened));
  const finishedAt = Number.isFinite(now?.getTime()) ? now.toISOString() : new Date().toISOString();
  return {suspectId:isId(suspectId)?suspectId:'',evidenceIds:ids(evidenceIds),correct,score:correct?scoreFor(hints,attempts):0,hints,attempts,finishedAt};
}

export function stats(cases:Case[], player:Player, now:Date = new Date()) {
  const nowMs=Number.isFinite(now?.getTime())?now.getTime():Date.now();
  const today=localDay(nowMs);
  const days = new Set<number>();
  const completed = new Set<string>();
  let solved=0, score=0, perfect=false, careful=false;
  for(const c of cases){
    if(c.id==='training' || completed.has(c.id)) continue;
    const p=player.progress[c.id], v=p?.verdict;
    if(!p||!v||!v.correct||!exactProof(c,v.suspectId,v.evidenceIds,ids(p.opened)))continue;
    const t=timestamp(v.finishedAt);
    if(!t||Date.parse(t)>nowMs)continue;
    completed.add(c.id); solved++;
    const hints=integer(v.hints,3),attempts=integer(v.attempts,MAX_ATTEMPTS,1);
    score+=scoreFor(hints,attempts);
    if(attempts===1&&hints===0)perfect=true;
    if(c.evidence.every(e=>p.opened.includes(e.id)))careful=true;
    days.add(localDay(Date.parse(t)));
  }
  let bestStreak=0, running=0, last=-Infinity;
  for(const d of [...days].sort((a,b)=>a-b)){running=(d===last+1)?running+1:1;last=d;bestStreak=Math.max(bestStreak,running);}
  let streak=0, cursor=days.has(today)?today:today-1;
  while(days.has(cursor--))streak++;
  const achievements=[
    {title:'Первое дело',description:'Раскройте одно дело сезона.',earned:solved>=1},
    {title:'Без подсказок',description:'Раскройте дело с первой попытки без подсказок.',earned:perfect},
    {title:'Ни одной белой страницы',description:'Прочитайте все материалы раскрытого дела.',earned:careful},
    {title:'Три дня на связи',description:'Раскрывайте дела три календарных дня подряд.',earned:bestStreak>=3},
    {title:'Закрытая глава',description:'Раскройте все восемь дел одной главы.',earned:[...new Set(cases.map(c=>c.chapter))].some(ch=>{const set=cases.filter(c=>c.chapter===ch&&c.id!=='training');return set.length>=8&&set.every(c=>completed.has(c.id));})},
    {title:'Конец плёнки',description:'Раскройте все 40 дел сезона.',earned:solved>=SEASON_LENGTH}
  ];
  return {solved,score,streak,bestStreak,achievements};
}

/** Deliberately no names, evidence IDs, clues, explanations or solution text. */
export function shareText(c:Case,v:Verdict,lang:'ru'|'kk'='ru'):string {
  if(lang==='kk'){if(!v.correct)return 'Ізкесер · «'+c.title+'»\nТергеу әлі ашық. Шешімін тауып көр!';const hints=integer(v.hints,3),attempts=integer(v.attempts,MAX_ATTEMPTS,1);return 'Ізкесер · «'+c.title+'»\nІс ашылды! '+scoreFor(hints,attempts)+'/100 · Әрекет: '+attempts+' · Көмек: '+hints+'\nАл сен қай нұсқаны дәлелдейсің?';}
  if(!v.correct)return 'Ізкесер · «'+c.title+'»\nРасследование ещё открыто. Попробуешь найти разгадку?';
  const hints=integer(v.hints,3),attempts=integer(v.attempts,MAX_ATTEMPTS,1);
  return 'Ізкесер · «'+c.title+'»\nДело раскрыто! '+scoreFor(hints,attempts)+'/100 · Попыток: '+attempts+' · Подсказок: '+hints+'\nА какую версию докажешь ты?';
}

const kinds = new Set(['photo','chat','document','map','timeline','recording']);
/** Structural editorial gate. Human readers separately review narrative uniqueness and fairness. */
export function validateCase(c:Case):string[] {
  const issues:string[]=[];
  if(!plain(c))return ['case: expected object'];
  if(!isId(c.id))issues.push('case.id');
  const textOK=(s:unknown)=>typeof s==='string'&&s.trim().length>0;
  for (const k of ['title','subtitle','location','incidentTime','intro','chapter'] as const) if(!textOK(c[k]))issues.push(k);
  if(![1,2,3].includes(c.difficulty))issues.push('difficulty');
  if(!Number.isFinite(c.duration)||c.duration<=0)issues.push('duration');
  const es=Array.isArray(c.evidence)?c.evidence:[], ss=Array.isArray(c.suspects)?c.suspects:[];
  if(ss.length<3 || ss.length>4)issues.push('suspects: expected 3–4');
  if(es.length<6)issues.push('evidence: expected at least 6');
  const sids=new Set<string>(),eids=new Set<string>(),types=new Set<string>();
  for(const s of ss){
    if(!plain(s)){issues.push('suspect shape');continue;}
    if(!isId(s.id)||sids.has(s.id))issues.push('suspect id'); sids.add(s.id);
    for(const k of ['name','role','statement','initials','color'] as const)if(!textOK(s[k]))issues.push('suspect.'+k);
  }
  for(const e of es){
    if(!plain(e)){issues.push('evidence shape');continue;}
    if(!isId(e.id)||eids.has(e.id))issues.push('evidence id'); eids.add(e.id);
    if(!kinds.has(e.kind))issues.push('evidence.kind');types.add(e.kind);
    for(const k of ['title','time','source','body','detail'] as const)if(!textOK(e[k]))issues.push('evidence.'+k);
  }
  if(types.size<2)issues.push('evidence: expected different media');
  if(!Array.isArray(c.hints)||c.hints.length!==3||!c.hints.every(textOK)||new Set(c.hints).size!==3)issues.push('hints');
  const s=c.solution;
  if(!plain(s))issues.push('solution missing');
  else{
    if(!sids.has(s.suspectId))issues.push('solution.suspectId');
    const req=s.requiredEvidenceIds;
    if(!Array.isArray(req)||req.length<2||req.length>3||new Set(req).size!==req.length||!req.every(id=>eids.has(id)))issues.push('solution.requiredEvidenceIds');
    for(const k of ['explanation','whyOthers','reveal'] as const)if(!textOK(s[k]))issues.push('solution.'+k);
  }
  return issues;
}
