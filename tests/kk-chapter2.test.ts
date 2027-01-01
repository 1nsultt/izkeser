import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chapter2 } from '../src/data/chapter2.ts';
import { kkChapter2 } from '../src/data/chapter2.kk.ts';
import type {Case} from '../src/types.ts';

function structural(c:Case) {
  return {id:c.id, time:c.incidentTime, difficulty:c.difficulty, duration:c.duration,
    people:c.suspects.map(s=>[s.id,s.color]), clues:c.evidence.map(e=>[e.id,e.time,e.kind]),
    answer:c.solution.suspectId, required:c.solution.requiredEvidenceIds};
}
const numbers=(s:string)=>Array.from(new Set(s.match(/\d+/g)??[])).sort();
const geometry=(s:string)=>s.replace(/>([^<>]+)</g,'><').replace(/\s+/g,' ');
const art=(p:string)=>new URL('../public'+p,import.meta.url);
test('Eight Kazakh water cases preserve documents, route state and solution IDs',()=>{
  assert.equal(kkChapter2.length,8);
  for(const [i,k] of kkChapter2.entries()){
    const r=chapter2[i];
    assert.deepEqual(structural(k),structural(r));
    assert.equal(k.chapter,'Су бетіндегі іздер');
    assert.ok(k.hints.every((v,j)=>v.length>10&&v!==r.hints[j]));
    for(const key of ['title','subtitle','location','intro'] as const) assert.notEqual(r[key],k[key]);
    for(const key of ['explanation','whyOthers','reveal'] as const) assert.notEqual(r.solution[key],k.solution[key]);
    for(const [j,p] of k.suspects.entries())
      for(const f of ['role','statement'] as const) assert.notEqual(p[f],r.suspects[j][f]);
    for(const [j,e] of k.evidence.entries()){
      const o=r.evidence[j];
      for(const f of ['title','source','body','detail'] as const) assert.notEqual(e[f],o[f]);
      for(const f of ['body','detail'] as const) assert.deepEqual(numbers(e[f]),numbers(o[f]),e.id);
      if(o.visual){
        assert.equal(e.visual,o.visual.replace(/\.svg$/,'.kk.svg'));
        const translated=readFileSync(art(e.visual!),'utf8'), original=readFileSync(art(o.visual),'utf8');
        assert.notEqual(translated,original);
        assert.equal(geometry(translated),geometry(original),e.id+' geometry');
      }
    }
    assert.ok(existsSync(art('/art/'+k.id+'.kk.svg')));
  }
});
