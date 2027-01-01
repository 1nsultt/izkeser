import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyRoom,inspectStation,collectItem,scanFolder,verifyBadge,returnFolder,placeEvidence,finishRoom,restartRoom,roomOutcome,sanitizeRoom,CORRECT_EVIDENCE,ROOM_POINTS,START_POINT,findWalkPath,walkable} from '../src/suspect-room.ts';
import {sanitizePlayer} from '../src/engine.ts';
test('physical tasks produce only one valid evidence chain; early submission is a specific failure',()=>{
 let s=emptyRoom();s=inspectStation(s,'locker');s=collectItem(s,'locker','receipt-k34');s=inspectStation(s,'ledger');s=collectItem(s,'ledger','transfer-o43');s=inspectStation(s,'scanner');s=collectItem(s,'scanner','folder-o43');s=scanFolder(s,'folder-o43');s=inspectStation(s,'badges');s=collectItem(s,'badges','badge-s17');s=verifyBadge(s,'badge-s17');s=inspectStation(s,'handover');s=returnFolder(s,'folder-o43');s=inspectStation(s,'board');assert.equal(s.items.includes('verified-intake'),true);assert.equal(s.items.includes('return-o43'),true);
 assert.equal(finishRoom(s).won,false);assert.deepEqual(roomOutcome(s).errors,[0,1,2,3]);assert.equal(finishRoom(s).attempts,1);
 CORRECT_EVIDENCE.forEach((item,i)=>{s=placeEvidence(s,i,item)});
 const success=finishRoom(s);assert.ok(success.finished&&success.won);assert.equal(success.attempts,1);assert.equal(success.wins,1);assert.deepEqual(sanitizeRoom(success),success);assert.deepEqual(restartRoom(success).slots,[null,null,null,null]);assert.equal(restartRoom(success).wins,1);
});
test('wrong folder or badge cannot generate verified original; red herrings can be submitted but not win',()=>{
 let s=emptyRoom();s=inspectStation(s,'scanner');s=collectItem(s,'scanner','folder-k34');s=scanFolder(s,'folder-k34');s=inspectStation(s,'badges');s=collectItem(s,'badges','badge-v08');s=verifyBadge(s,'badge-v08');s=inspectStation(s,'handover');s=returnFolder(s,'folder-k34');s=inspectStation(s,'board');assert.ok(s.items.includes('mismatch-intake'));assert.ok(s.items.includes('return-invalid'));assert.ok(!s.items.includes('verified-intake'));s=placeEvidence(s,2,'mismatch-intake');s=placeEvidence(s,3,'return-invalid');assert.ok(!finishRoom(s).won);
});
test('navigation paths reach every approach point without crossing furniture',()=>{
 for(const target of Object.values(ROOM_POINTS)){const path=findWalkPath(START_POINT,target);assert.ok(path.length>0);assert.ok(path.every(walkable));assert.ok(Math.hypot(path.at(-1)!.x-target.x,path.at(-1)!.y-target.y)<25);for(let i=1;i<path.length;i++)assert.ok(Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y)<=16.01)}
});
test('sanitizer removes impossible objects and duplicate slots, preserves scoped room progress',()=>{
 assert.equal(sanitizeRoom({version:1,items:['return-o43','verified-intake'],slots:['return-o43'],finished:true,won:true}).won,false);
 const s=collectItem(inspectStation(emptyRoom(),'locker'),'locker','receipt-k34');assert.deepEqual(sanitizePlayer({version:1,progress:{},suspectRoom:s}).suspectRoom,s);
});
