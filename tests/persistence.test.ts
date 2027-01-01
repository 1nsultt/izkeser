import {test} from 'node:test';import assert from 'node:assert/strict';
import {normalizeForCases,mergeProgress} from '../src/persistence.ts';import {training} from '../src/data/training.ts';import {evaluateVerdict} from '../src/engine.ts';import {emptyProgress,type Player} from '../src/types.ts';
const p=emptyProgress();p.opened=training.evidence.map(e=>e.id);p.attempts=2;p.hints=1;
const v=evaluateVerdict(training,p,training.solution.suspectId,training.solution.requiredEvidenceIds,new Date('2026-12-31T20:00:00Z'));
const player:Player={version:1,progress:{training:{...p,attempts:v.attempts,verdict:v}},sound:false,reducedMotion:false};
test('import roundtrip does not reduce legitimate score or add attempts',()=>{const one=normalizeForCases(player,[training]),two=normalizeForCases(one,[training]);assert.equal(one.progress.training.verdict?.score,v.score);assert.deepEqual(one,two)});
test('invalid solution does not appear solved and impossible clue IDs removed',()=>{const bad=JSON.parse(JSON.stringify(player));bad.progress.training.verdict.suspectId='bad';bad.progress.training.opened.push('unknown');const x=normalizeForCases(bad,[training]);assert.equal(x.progress.training.verdict,undefined);assert.ok(!x.progress.training.opened.includes('unknown'))});
test('merge keeps prior solved case against incomplete import',()=>{const newPlayer:Player={version:1,sound:true,reducedMotion:false,progress:{training:emptyProgress()}};assert.equal(mergeProgress(player,newPlayer).progress.training.verdict?.score,v.score)});
