import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapter1} from '../src/data/chapter1.ts';
import {balconyAttempt,balconyViews} from '../src/reconstruction.ts';
import {evaluateVerdict} from '../src/engine.ts';
import {emptyProgress} from '../src/types.ts';
const c=chapter1[1];
test('authored sight lines resolve one possible camera position, without automatic success',()=>{
 const p=emptyProgress();
 assert.deepEqual(balconyViews.map((v,i)=>evaluateVerdict(c,balconyAttempt(c,p,i).progress,balconyAttempt(c,p,i).suspectId,balconyAttempt(c,p,i).proof).correct),[false,false,true]);
 assert.deepEqual(p.opened,[]);
});
test('invalid reconstruction index rejected',()=>{for(const n of [-1,3,1.5,NaN])assert.throws(()=>balconyAttempt(c,emptyProgress(),n));assert.throws(()=>balconyAttempt(chapter1[0],emptyProgress(),0));});
import {sanitizeReconstruction,initialReconstruction,matchPhoto,photoDecisive,matchTimeWindow,findBadgeHolder,openedForPhase,permits} from '../src/reconstruction.ts';
import {sanitizePlayer} from '../src/engine.ts';
test('phase progress sanitized and invalid dossiers cannot bypass required inspection',()=>{
 assert.deepEqual(sanitizeReconstruction({phase:4,marks:[1,2,99],dossiers:[99]}).phase,0);
 assert.equal(sanitizeReconstruction({phase:4,marks:[0,1,2],dossiers:[0]}).phase,3);
 assert.deepEqual(sanitizeReconstruction({phase:4,marks:[0,1,2],dossiers:[0,1,2],proof:['c02-e1','invalid','c02-e1','c02-e2','c02-e3','c02-e4']}).proof,['c02-e1','c02-e2','c02-e3']);
 const a={...initialReconstruction(),phase:2 as const,marks:[0,1,2]};
 assert.deepEqual(sanitizePlayer({version:1,progress:{c02:{...emptyProgress(),reconstruction:a}}}).progress.c02.reconstruction,a);
});
test('photo, time, camera and permit tasks have unique coherent solutions',()=>{
 assert.deepEqual([0,1,2].filter(photoDecisive),[2]);
 assert.deepEqual(Array.from({length:13},(_,i)=>i).filter(matchTimeWindow),[5]);
 assert.deepEqual([0,1,2].flatMap(v=>[0,1,2].filter(z=>matchPhoto(v,z)).map(z=>[v,z])),[[2,1]]);
 assert.equal(findBadgeHolder(c,balconyViews[2].permit),c.solution.suspectId);
 assert.equal(new Set(permits).size,3);
});
test('new evidence only unlocks after each corresponding puzzle and existing evaluator rejects incomplete proof',()=>{
 let p=emptyProgress();
 for(const n of [1,2,3,4] as const){p={...p,opened:openedForPhase(c,p,n)}}
 assert.equal(p.opened.length,6);assert.ok(!evaluateVerdict(c,p,c.solution.suspectId,[c.evidence[0].id]).correct);
 assert.ok(evaluateVerdict(c,p,c.solution.suspectId,c.solution.requiredEvidenceIds).correct);
});
