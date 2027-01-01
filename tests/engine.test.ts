import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayInfo, unlocked, evaluateVerdict, sanitizePlayer, savePlayer, loadPlayer, stats, shareText, validateCase, STORAGE_KEY } from '../src/engine.ts';
import type { Case, Progress, Player } from '../src/types.ts';

const dates=(s:string)=>new Date(s);
const epoch=dates('2026-12-30T19:00:00Z');
function episode(id='c01'):Case {
  return {id,title:'Тестовое досье',subtitle:'Пропавшая карточка',location:'Архив',incidentTime:'14:00',duration:6,difficulty:1,intro:'В архиве перепутаны карточки. Сопоставьте время и подписи.',chapter:'I',
    suspects:['a','b','c'].map((id,i)=>({id,name:['Первая','Вторая','Третья'][i],role:'Сотрудник',statement:'Я вёл свой журнал.',initials:id.toUpperCase(),color:'#abcdef'})),
    evidence:['e1','e2','e3','e4','e5','e6'].map((id,i)=>({id,kind:(['photo','chat','document','map','timeline','recording'] as const)[i],title:'Материал '+id,time:'14:0'+i,source:'Редакция',body:'Запись протокола '+i,detail:'Деталь документа '+i})),
    hints:['Сверьте время.','Проверьте подписи.','Сопоставьте два журнала.'],
    solution:{suspectId:'b',requiredEvidenceIds:['e2','e5'],explanation:'Вторая работала в нужное время.',whyOthers:'Остальные отмечены в другом отделе.',reveal:'Карточка возвращена.'}
  };
}
const c=episode(); const p=():Progress=>({opened:['e2','e5','e6'],pinned:[],notes:'',hints:0,attempts:0});
const solvedAt=(s:string):Progress=>{const a=p();const v=evaluateVerdict(c,a,'b',['e5','e2'],dates(s));return {...a, attempts:v.attempts, verdict:v}};
test('fixed +05:00 Kyzylorda premiere, inclusive cutoff and clamped pre-premiere',()=>{
  const a=dayInfo(epoch);assert.deepEqual(a,{day:0,index:0,season:1,dateKey:'2026-12-31',nextAt:Date.parse('2026-12-31T19:00:00Z')});
  assert.equal(dayInfo(dates('2000-01-01T00:00:00Z')).day,0);
  assert.equal(dayInfo(dates('2026-12-31T18:59:59.999Z')).index,0);
  assert.equal(dayInfo(dates('2026-12-31T19:00:00.000Z')).index,1);
});
test('day 40 premiere vs repeat and archive lock',()=>{
  const start=dayInfo(epoch),last=dayInfo(new Date(+epoch+39*86400000)),next=dayInfo(new Date(+epoch+40*86400000));
  assert.equal(last.index,39);assert.equal(next.index,0);assert.equal(next.season,2);
  assert.equal(unlocked(start,0),true);assert.equal(unlocked(start,1),false);
  assert.equal(unlocked(next,39),true);
  for (const x of [-1,40,3.1,NaN,Infinity]) assert.equal(unlocked(next,x),false);
});
test('date calculations are independent of host timezone / broken clock fallback',()=>{
  for (let i=0;i<1000;i+=11){
    let t=+epoch+i*86400000+86399999;const d=dayInfo(new Date(t));
    assert.equal(d.nextAt,t+1);assert.equal(d.day,i);assert.equal(d.index,i%40);
  }
  assert.equal(dayInfo(new Date(NaN)).day,0);
});
test('verdict accepts exact proofs in any order with correct selection; input is immutable',()=>{
  const pr=p();const v=evaluateVerdict(c,pr,'b',['e5','e2'],epoch);
  assert.equal(v.correct,true);assert.equal(v.score,100);assert.equal(v.attempts,1);assert.equal(v.finishedAt,epoch.toISOString());
  assert.deepEqual(pr,p());
});
test('rejects wrong suspect, unknown IDs, unread clues, extra evidence and duplicates',()=>{
 for (const [s,ids] of [['a',['e2','e5']],['b',['e2']],['b',['e2','e5','e6']],['b',['e2','e2']],['b',['e2','bogus']],['bogus',['e2','e5']]] as [string,string[]][]){
   const v=evaluateVerdict(c,p(),s,ids,epoch);assert.equal(v.correct,false);assert.equal(v.score,0);
 }
 assert.equal(evaluateVerdict(c,{...p(),opened:['e2']},'b',['e2','e5'],epoch).correct,false);
});
test('score formula upper/lower bounds and hints/attempts',()=>{
 assert.equal(evaluateVerdict(c,{...p(),attempts:2,hints:2},'b',['e2','e5'],epoch).score,56);
 const v=evaluateVerdict(c,{...p(),attempts:900,hints:3},'b',['e2','e5'],epoch);assert.equal(v.score,20);
 const bad=evaluateVerdict(c,{...p(),hints:-20,attempts:-10},'b',['e2','e5'],epoch);assert.equal(bad.score,100);
});
test('unknown schema, invalid input and malformed state handled',()=>{
 for(const v of [null,[],{},'bad',{version:2,progress:{c01:p()}}])assert.deepEqual(Object.keys(sanitizePlayer(v).progress),[]);
 const clean=sanitizePlayer(JSON.parse('{"version":1,"sound":"yes","progress":{"__proto__":{"opened":["a"]},"constructor":{},"c01":{"opened":["e1","e1",{},null,"e2"],"pinned":["e1","missing"],"notes":"test","hints":90,"attempts":-6,"startedAt":"bad","verdict":{"correct":true,"finishedAt":"invalid"}}}}'));
 assert.deepEqual(clean.progress.c01.opened,['e1','e2']);assert.deepEqual(clean.progress.c01.pinned,['e1']);assert.equal(clean.progress.c01.verdict,undefined);
 assert.equal(clean.progress.c01.hints,3);assert.equal(clean.progress.c01.attempts,0);assert.equal(clean.progress.c01.startedAt,undefined);assert.equal(clean.sound,false);
 assert.equal(Object.hasOwn(clean.progress,'__proto__'),false);assert.equal(Object.hasOwn(clean.progress,'constructor'),false);
});
test('bounds malicious notes / progress, invalid verdict evidence and time',()=>{
 const v=solvedAt('2027-01-01T12:00:00Z');
 const cl=sanitizePlayer({version:1,progress:{c01:{...v,notes:'X'.repeat(10000),pinned:['e5','no'],verdict:{...v.verdict,score:999999}}},
  sound:true,reducedMotion:true});
 assert.ok(cl.progress.c01.notes.length<=4096);assert.deepEqual(cl.progress.c01.pinned,['e5']);assert.equal(cl.progress.c01.verdict?.score,100);
 const z=sanitizePlayer({version:1,progress:{c01:{...p(),verdict:{...v.verdict,evidenceIds:['e1','e3']}}}});
 assert.equal(z.progress.c01.verdict,undefined);
});
test('storage roundtrip and gentle failure on unavailable storage, bad JSON/quota',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');const m=new Map<string,string>();
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>m.set(k,v)}});
  const player=sanitizePlayer({version:1,progress:{c01:p()}});assert.equal(savePlayer(player),true);assert.deepEqual(loadPlayer(),player);
  m.set(STORAGE_KEY,'truncated}');assert.deepEqual(Object.keys(loadPlayer().progress),[]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('forbidden')}});
  assert.equal(savePlayer(player),false);assert.deepEqual(Object.keys(loadPlayer().progress),[]);
 }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage');}
});
test('statistics count days not number of cases, best streak, yesterday grace, stale current streak',()=>{
 const cases=['c01','c02','c03','c04'].map(episode);
 const player:Player={version:1,sound:false,reducedMotion:false,progress:{
 c01:solvedAt('2027-01-01T14:00:00Z'),c02:solvedAt('2027-01-01T16:00:00Z'),c03:solvedAt('2027-01-01T20:01:00Z'),c04:solvedAt('2027-01-02T19:00:00Z')
 }};
 const out=stats(cases,player,dates('2027-01-03T20:00:00Z'));assert.equal(out.streak,3);assert.equal(out.bestStreak,3);assert.equal(out.solved,4);assert.equal(out.score,400);
 assert.equal(stats(cases,player,dates('2027-01-05T20:00:00Z')).streak,0);
 assert.ok(out.achievements.some(a=>a.earned));assert.ok(out.achievements.some(a=>!a.earned));
});
test('stats ignore unknown, incomplete, invalid evidence and future-dated completions',()=>{
 const player=sanitizePlayer({version:1,progress:{unknown:solvedAt('2027-01-02T12:00:00Z'),c01:solvedAt('2099-01-02T12:00:00Z'),c02:{...p(),verdict:{...solvedAt('2027-01-02T12:00:00Z').verdict,suspectId:'a'}}}});
 assert.equal(stats([c,episode('c02')],player,dates('2027-01-05T12:00:00Z')).solved,0);
});
test('spoiler-free top line, case title and real success numbers',()=>{
 const v=evaluateVerdict(c,p(),'b',['e2','e5'],epoch);const t=shareText(c,v);
 assert.ok(t.includes(c.title));assert.ok(t.includes('100'));
 for(const secret of [c.suspects[1].name,c.suspects[1].statement,'e2','e5',c.solution.explanation,c.solution.reveal])assert.ok(!t.includes(secret));
});
test('validate fixture and flag unresolved references, repeats and malformed fields',()=>{
 assert.deepEqual(validateCase(c),[]);
 assert.ok(validateCase({...c,solution:{...c.solution,requiredEvidenceIds:['e1','e1']}}).length);
 assert.ok(validateCase({...c,solution:{...c.solution,suspectId:'X'}}).length);
 assert.ok(validateCase({...c,evidence:[...c.evidence,c.evidence[0]]}).length);
 assert.ok(validateCase({...c,hints:['x','x','x']}).length);
 assert.ok(validateCase(null as unknown as Case).length);
});
test('separate tutorial survives reload but never inflates season awards or day streak',()=>{
 const entry=solvedAt('2027-01-02T12:00:00Z');
 const player=sanitizePlayer({version:1,progress:{training:entry}});
 assert.equal(player.progress.training.verdict?.correct,true);
 const out=stats([episode('training'),c],player,dates('2027-01-03T00:00:00Z'));
 assert.deepEqual([out.solved,out.score,out.streak,out.bestStreak],[0,0,0,0]);assert.ok(out.achievements.every(x=>!x.earned));
});
test('three pieces of proof when the narrative calls for three; fake self-reported score ignored',()=>{
 const triple={...c,solution:{...c.solution,requiredEvidenceIds:['e2','e5','e6']}};
 assert.equal(evaluateVerdict(triple,p(),'b',['e2','e5'],epoch).correct,false);
 const v=evaluateVerdict(triple,p(),'b',['e6','e5','e2'],epoch);assert.equal(v.correct,true);
 const raw={version:1,progress:{c01:{...p(),verdict:{...v,score:999999,attempts:2,hints:1}}}};
 assert.equal(stats([triple],sanitizePlayer(raw),new Date(+epoch+86400000)).score,78);
});
