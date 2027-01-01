import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseSuspect,emptySuspect,restartSuspect,sanitizeSuspect,suspectOutcome,SUSPECT_PATH,SUSPECT_LENGTH} from '../src/suspect-mode.ts';
import {sanitizePlayer} from '../src/engine.ts';
import {suspectStory} from '../src/data/suspect-story.ts';
test('all 2187 possible paths end; only one wins',()=>{
 let wins=0,ends=0;
 function visit(path:number[]){if(path.length===SUSPECT_LENGTH){const o=suspectOutcome(path);assert.ok(o.completed);ends++;if(o.won){wins++;assert.deepEqual(path,[...SUSPECT_PATH])}else assert.ok(o.mistakes.length);return}for(let c=0;c<3;c++)visit([...path,c])}
 visit([]);assert.equal(ends,2187);assert.equal(wins,1);
});
test('seven distinct choices and consequences per locale, every wrong branch explains outcome',()=>{
 for(const lang of ['ru','kk'] as const){const s=suspectStory[lang];assert.equal(s.scenes.length,SUSPECT_LENGTH);for(const [i,scene] of s.scenes.entries()){assert.equal(scene.choices.length,3);assert.equal(new Set(scene.choices.map(c=>c.action)).size,3);assert.equal(new Set(scene.choices.map(c=>c.consequence)).size,3);for(const [j,c] of scene.choices.entries()){assert.ok(c.action.length>10&&c.consequence.length>15&&c.ending.length>15);assert.equal(Boolean(c.exposure),j!==SUSPECT_PATH[i])}}}
});
test('wrong choices continue until final result; completed run counted exactly once; replay preserves counters',()=>{
 let a=emptySuspect();for(let i=0;i<SUSPECT_LENGTH;i++){a=chooseSuspect(a,(SUSPECT_PATH[i]+1)%3);assert.equal(a.finished,i===6?1:0)}assert.equal(a.won,0);assert.deepEqual(chooseSuspect(a,0),a);a=restartSuspect(a);assert.equal(a.path.length,0);for(const i of SUSPECT_PATH)a=chooseSuspect(a,i);assert.equal(a.finished,2);assert.equal(a.won,1);
});
test('imported state is bounded and scoped player preserves valid mode state',()=>{
 assert.deepEqual(sanitizeSuspect({version:1,path:[1,2,'x',0],finished:5,won:99}),{version:1,path:[1,2],finished:5,won:5});
 const v=chooseSuspect(emptySuspect(),1);assert.deepEqual(sanitizePlayer({version:1,progress:{},suspect:v}).suspect,v);
 assert.deepEqual(chooseSuspect(v,-1),v);assert.ok(!suspectOutcome([1]).completed);
});
