import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Case, Progress } from '../src/types.ts';
import { chapter1 } from '../src/data/chapter1.ts';
import { chapter2 } from '../src/data/chapter2.ts';
import { chapter3 } from '../src/data/chapter3.ts';
import {chapter4} from '../src/data/chapter4.ts';
import {chapter5} from '../src/data/chapter5.ts';
import {bonus} from '../src/data/bonus.ts';
import { training } from '../src/data/training.ts';
import { validateCase, evaluateVerdict, shareText } from '../src/engine.ts';

const season = [...chapter1, ...chapter2, ...chapter3, ...chapter4, ...chapter5];
const published = [...season, training, bonus];
const artRoot = realpathSync(fileURLToPath(new URL('../public/art', import.meta.url)));
const relativeArt = /^\/?art\/[a-z\d-]+\.svg$/;
const empty:Progress = {opened:[],pinned:[],notes:'',hints:0,attempts:0};
const now = new Date('2027-01-08T10:24:00+05:00');
function* subsets(ids:string[]) {
  for(let mask=0;mask<2**ids.length;mask++) yield ids.filter((_,i)=>!!(mask & (1<<i)));
}
function equalSet(a:readonly string[],b:readonly string[]) {
  return a.length===b.length && a.every(k=>b.includes(k));
}
test('состав сезона: пять глав по восемь, 40 выпусков + тренировка и спецвыпуск', () => {
  assert.deepEqual([chapter1.length,chapter2.length,chapter3.length,chapter4.length,chapter5.length],[8,8,8,8,8]);
  assert.deepEqual(season.map(c=>c.id),Array.from({length:40},(_,i)=>'c'+String(i+1).padStart(2,'0')));
  assert.equal(training.id,'training');
  assert.equal(new Set(published.map(c=>c.id)).size,42);
  assert.equal(new Set(published.map(c=>c.title.trim().toLowerCase())).size,42);
  assert.equal(new Set(season.map(c=>c.chapter)).size,5);
  const ids=published.flatMap(c=>[c.id,...c.evidence.map(e=>e.id),...c.suspects.map(s=>s.id)]);
  assert.equal(new Set(ids).size,ids.length,'глобальные идентификаторы должны быть уникальны');
});
for(const c of published) {
  test(c.id+' — полное дело, независимые улики и локальные иллюстрации',()=>{
    assert.deepEqual(validateCase(c),[]);
    assert.equal(c.hints.length,3);
    assert.equal(new Set(c.evidence.map(e=>e.title)).size,c.evidence.length);
    assert.equal(new Set(c.evidence.map(e=>e.body)).size,c.evidence.length);
    assert.ok(new Set(c.evidence.map(e=>e.kind)).size>=3, 'не меньше трёх форм материалов');
    for(const e of c.evidence) {
      assert.ok(/^\d\d:\d\d$/.test(e.time),'метка времени: '+e.id+' '+e.time);
      if(!e.visual)continue;
      assert.match(e.visual,relativeArt);
      const path=realpathSync(resolve(artRoot,e.visual.replace(/^\/?art\//,'')));
      assert.ok(path.startsWith(artRoot+sep),'иллюстрация вне каталога');
      const svg=readFileSync(path,'utf8');
      assert.match(svg,/<svg\b/);assert.match(svg,/viewBox=/);
      assert.doesNotMatch(svg,/<script\b|<foreignObject\b|\bon(?:load|error|click)=|(?:href|src)\s*=\s*["'](?:https?:|\/\/|javascript:|data:)/i);
    }
  });
  test(c.id+' — перебор участников и всех подмножеств доказательств',()=>{
    const ids=c.evidence.map(e=>e.id), req=c.solution.requiredEvidenceIds;
    const full:Progress={...empty,opened:ids};
    let accepted=0;
    for(const s of c.suspects){
      for(const subset of subsets(ids)){
        const expected=s.id===c.solution.suspectId && equalSet(subset,req);
        const v=evaluateVerdict(c,full,s.id,subset,now);
        assert.equal(v.correct,expected,s.id+' '+subset.join(','));
        if(v.correct)accepted++;else assert.equal(v.score,0);
      }
    }
    assert.equal(accepted,1);
    assert.equal(evaluateVerdict(c,full,c.solution.suspectId,[...req].reverse(),now).correct,true,'порядок не влияет');
    for(const missing of req)assert.equal(evaluateVerdict(c,{...full,opened:ids.filter(id=>id!==missing)},c.solution.suspectId,req,now).correct,false);
  });
  test(c.id+' — в карточке результата нет имени, ID, решающих материалов или развязки',()=>{
    const v=evaluateVerdict(c,{...empty,opened:c.evidence.map(e=>e.id)},c.solution.suspectId,c.solution.requiredEvidenceIds,now);
    const share=shareText(c,v);
    assert.ok(share.includes(c.title));assert.ok(share.includes('100/100'));
    for(const privateText of [c.solution.suspectId,c.solution.reveal,c.solution.explanation,...c.suspects.map(s=>s.name),...c.solution.requiredEvidenceIds,...c.evidence.map(e=>e.title)])assert.ok(!share.includes(privateText), 'спойлер в публичной карточке: '+privateText);
  });
}
// Regression fixtures for logical links that were missing in an earlier editorial draft.
// Assertions about explanatory text supplement, not replace, the hand-read notebook.
const find=(id:string):Case=>season.find(c=>c.id===id)!;
test('протокол доказательств главы 2 включает документ, связывающий находку с человеком',()=>{
  for(const [id,needed] of Object.entries({c10:'c10-e3',c11:'c11-e4',c12:'c12-e3',c13:'c13-e3',c15:'c15-e3'}))
    assert.ok(find(id).solution.requiredEvidenceIds.includes(needed),id);
  assert.doesNotMatch(find('c13').intro,/разный масштаб/);
  assert.notEqual(find('c09').incidentTime,'17:48','заголовок не выдаёт искомое время');
});
