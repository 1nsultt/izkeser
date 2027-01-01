import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapter1} from '../src/data/chapter1.ts';
import {kkChapter1} from '../src/data/chapter1.kk.ts';

const digits=(s:string)=>[...new Set(s.match(/\d+/g)??[])].sort();
const readArt=(path:string)=>readFileSync(new URL('../public'+path,import.meta.url),'utf8');
test('Original eight detective cases: Kazakh keeps every proof chain, number, time and interactive target',()=>{
  assert.equal(kkChapter1.length,8);
  for(const [i,k] of kkChapter1.entries()){
    const r=chapter1[i];
    assert.equal(k.chapter,'Үнсіз қала');
    for(const field of ['id','incidentTime','difficulty','duration'] as const) assert.equal(k[field],r[field]);
    for(const field of ['title','subtitle','intro','location'] as const) assert.notEqual(k[field],r[field]);
    for(const [j,h] of k.hints.entries()) assert.notEqual(h,r.hints[j]);
    for(const field of ['explanation','whyOthers','reveal'] as const) assert.notEqual(k.solution[field],r.solution[field]);
    assert.equal(k.solution.suspectId,r.solution.suspectId);
    assert.deepEqual(k.solution.requiredEvidenceIds,r.solution.requiredEvidenceIds);
    assert.deepEqual(k.suspects.map(s=>[s.id,s.color]),r.suspects.map(s=>[s.id,s.color]));
    assert.deepEqual(k.evidence.map(e=>[e.id,e.time,e.kind]),r.evidence.map(e=>[e.id,e.time,e.kind]));
    for(const [j,s] of k.suspects.entries()) assert.notEqual(s.statement,r.suspects[j].statement);
    for(const [j,e] of k.evidence.entries()){
      const o=r.evidence[j];
      for(const field of ['title','source','body','detail'] as const){
        assert.notEqual(e[field],o[field]);assert.deepEqual(digits(e[field]),digits(o[field]),e.id+' '+field);
      }
      if(o.visual){
        assert.equal(e.visual,o.visual.replace(/\.svg$/,'.kk.svg'));assert.match(readArt(e.visual!),/<svg /);
      }
    }
    assert.ok(readArt('/art/'+k.id+'.kk.svg').includes(k.title));
  }
});
test('Quoted sign lettering and other visible forensic marks match localised exhibits',()=>{
  const sign=readArt('/art/c02-sight.kk.svg');
  assert.match(sign,/>Ч<\/tspan>/);assert.match(sign,/>Ы<\/tspan>/);
  assert.match(readArt('/art/c05-proof.kk.svg'),/КӨПІР АШЫЛ/);
  assert.match(readArt('/art/c08-postcard.kk.svg'),/18 мм/);
});
