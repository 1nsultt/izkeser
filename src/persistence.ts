import type {Case,Player,Progress} from './types';
import {evaluateVerdict,sanitizePlayer} from './engine.ts';
/** Validate stored/imported answers against authored case records, not merely shape. */
export function normalizeForCases(raw:unknown,cases:Case[]):Player{
 const clean=sanitizePlayer(raw);
 const valid:Record<string,Progress>={};
 for(const c of cases){
  const p=clean.progress[c.id];if(!p)continue;
  const ids=new Set(c.evidence.map(e=>e.id));const opened=p.opened.filter(x=>ids.has(x));const pinned=p.pinned.filter(x=>opened.includes(x));
  const v=p.verdict;
  const verdict=v?.correct?evaluateVerdict(c,{...p,opened,attempts:Math.max(0,v.attempts-1),hints:v.hints},v.suspectId,v.evidenceIds,new Date(v.finishedAt)):undefined;
  const interviewed=p.interviewed?.filter(x=>c.suspects.some(s=>s.id===x));
  valid[c.id]={...p,opened,pinned,...(interviewed?{interviewed}:{}),verdict:verdict?.correct?verdict:undefined};
 }
 return {...clean,progress:valid};
}
export function mergeProgress(existing:Player,incoming:Player):Player{
 const progress={...existing.progress};
 for(const [key,p] of Object.entries(incoming.progress)){
  const old=progress[key];
  // Preserve a solved dossier over any incomplete import. Other entries use the imported version.
  if(old?.verdict?.correct&&!p.verdict?.correct)continue;
  progress[key]=p;
 }
 return {...incoming,progress};
}
