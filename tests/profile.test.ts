import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDossier,summarizeDossier,normalizeNickname,profileIdentity,readDossier,saveDossier,ProfileError,type ProfileTransport} from '../src/profile.ts';
const a={case_id:'c01',started_at:'2027-01-01T10:00:00Z',solved_at:null,attempts:1,wrong_attempts:1};
const b={case_id:'bonus',started_at:'2027-01-01T09:00:00Z',solved_at:'2027-01-01T11:00:00Z',attempts:3,wrong_attempts:2};
const fixture=(options:Partial<ProfileTransport>={}):ProfileTransport=>({currentUserId:async()=>'test',readMine:async()=>({data:[a,b],error:null}),save:async()=>({userId:'test',error:null}),...options});
const isKind=(kind:string)=>(e:unknown)=>e instanceof ProfileError&&e.kind===kind;
test('sorts by latest recorded event and derives real counts; no state for unopened cases',()=>{
 const rows=parseDossier([a,b]);
 assert.deepEqual(rows.map(r=>r.case_id),['bonus','c01']);
 assert.deepEqual(summarizeDossier(rows),{started:2,solved:1,unfinished:1,attempts:4});
 assert.deepEqual(summarizeDossier(parseDossier([])),{started:0,solved:0,unfinished:0,attempts:0});
});
test('malformed/duplicate/training records and inconsistent chronology or counts are not rendered as zeros',()=>{
 for(const invalid of [null,{},[null],[a,a],[{...a,case_id:'training'}],[{...a,started_at:'xyz'}],[{...a,solved_at:'2020-01-01T00:00:00Z'}],[{...a,wrong_attempts:0}],[{...b,attempts:2}],[{...b,attempts:'3'}],[{...b,attempts:-1}],[{...a,case_id:'<span>'}],Array(2001).fill(a)]){
  assert.throws(()=>parseDossier(invalid),isKind('invalid'));
 }
});
test('names normalize spaces, reject markup, direction overrides, URLs/handles, invalid starts and excessive length',()=>{
 assert.equal(normalizeNickname('  Қала   Ізкесері  '),'Қала Ізкесері');
 assert.equal(normalizeNickname("Із-Құс. Ақ"),"Із-Құс. Ақ");
 for(const value of ['a','',' '.repeat(12),null,'<script>','@mail.kz','http://x.kz','А\nЯ','А\u202eЯ','Қ'.repeat(33),'-bad','one!']) assert.throws(()=>normalizeNickname(value),isKind('name'));
});
test('provider metadata allowlist and no use of personal name, email, avatar URL or unknown badges',()=>{
 const u={user_metadata:{name:'Real name',email:'private@example.com',detective_name:'<bad>',avatar_url:'tracker',detective_badge:'url(tracker)'},app_metadata:{providers:['custom:telegram','google','private@example.com','google']}};
 assert.deepEqual(profileIdentity(u),{name:'',badge:'fingerprint',providers:['Telegram','Google']});
 assert.deepEqual(profileIdentity({app_metadata:{provider:'google'},user_metadata:{detective_name:'Аққу',detective_badge:'feather'}}),{name:'Аққу',badge:'feather',providers:['Google']});
});
test('read API is account-scoped; deny before RPC on mismatch, deny result if session changed in flight',async()=>{
 let calls=0;
 await assert.rejects(readDossier(fixture({currentUserId:async()=>null,readMine:async()=>{calls++;return {data:[],error:null};}}),'test'),isKind('auth'));assert.equal(calls,0);
 let idReads=0;
 await assert.rejects(readDossier(fixture({currentUserId:async()=>idReads++?'another':'test'}),'test'),isKind('auth'));
 assert.deepEqual(await readDossier(fixture(),'test'),parseDossier([a,b]));
});
test('read errors are distinguished from a verified empty array, and returned internals do not escape',async()=>{
 for(const [error,kind] of [[{code:'42501'},'auth'],[{status:401},'auth'],[{message:'private debug detail'},'request']] as const){
  await assert.rejects(readDossier(fixture({readMine:async()=>({data:[],error})}),'test'),isKind(kind));
 }
 await assert.rejects(readDossier(fixture({readMine:async()=>({data:null,error:null})}),'test'),isKind('invalid'));
});
test('update sends only allowed cosmetic metadata; validation and account check happen before a write',async()=>{
 const sent:object[]=[];const api=fixture({save:async data=>{sent.push(data);return {userId:'test',error:null};}});
 await assert.rejects(saveDossier(api,'wrong','Аққу','compass'),isKind('auth'));
 await assert.rejects(saveDossier(api,'test','<a>','compass'),isKind('name'));
 await assert.rejects(saveDossier(api,'test','Аққу','url' as 'compass'),isKind('invalid'));
 assert.deepEqual(sent,[]);
 assert.deepEqual(await saveDossier(api,'test',' Аққу ','compass'),{name:'Аққу',badge:'compass'});
 assert.deepEqual(sent,[{detective_name:'Аққу',detective_badge:'compass'}]);
 await assert.rejects(saveDossier(fixture({save:async()=>({userId:'other',error:null})}),'test','Аққу','compass'),isKind('auth'));
});
