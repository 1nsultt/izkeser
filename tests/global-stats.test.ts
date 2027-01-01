import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCaseStats,createCaseStatsAPI,CaseStatsError} from '../src/globalStats.ts';
const base={started:3,solved:1,unfinished:2,failed:1,attempts:4,solveRate:33.3};
const zero={started:0,solved:0,unfinished:0,failed:0,attempts:0,solveRate:null};
test('a verified empty case is distinct from a failed query',async()=>{
  assert.deepEqual(parseCaseStats(zero),zero);assert.deepEqual(parseCaseStats({...zero,solveRate:0}),zero);
  for(const value of [null,{},[],{...zero,solveRate:1}, {...zero,attempts:2}]){
    assert.throws(()=>parseCaseStats(value),/case-stats:invalid/);
  }
  const client=createCaseStatsAPI(async()=>({data:null,error:{message:'confidential backend descriptor'}}));
  await assert.rejects(client.readCaseStats('c01'),new CaseStatsError('request'));
});
test('validates cohort disjointness, failed subset and denominator, rounded to one decimal',()=>{
  assert.deepEqual(parseCaseStats(base),base);
  for(const changed of [
    {started:'3'},{started:0.5},{solved:-1},{failed:3},{unfinished:1},{attempts:0},
    {attempts:2**53},{solveRate:1/3},{solveRate:null},{solveRate:NaN},{solveRate:Infinity},{solveRate:102}
  ]) assert.throws(()=>parseCaseStats({...base,...changed}),/case-stats:invalid/);
});
test('RPCs write no synthetic totals, preserve retry UUID and validate ACK',async()=>{
  const calls:{name:string;args:Record<string,string|string[]>}[]=[];
  const progress={case_id:'c01',started_at:'2027-01-01T10:00:00Z',solved_at:null,attempts:0,wrong_attempts:0};
  const verdict={correct:false,solved:false,attempts:1},uuid='50e84006-e29b-41d4-a716-446655440000';
  const api=createCaseStatsAPI(async(name,args)=>{
    calls.push({name,args}); return {data:name==='case_start'?progress:name==='case_submit'?verdict:base,error:null};
  });
  assert.deepEqual(await api.readCaseStats('c01'),base);
  assert.deepEqual(await api.recordStart('c01'),progress);
  assert.deepEqual(await api.recordAttempt('c01','s3',['a','b'],uuid),verdict);
  assert.deepEqual(calls,[
    {name:'case_stats',args:{p_case_id:'c01'}},{name:'case_start',args:{p_case_id:'c01'}},
    {name:'case_submit',args:{p_case_id:'c01',p_suspect_id:'s3',p_evidence_ids:['a','b'],p_attempt_id:uuid}}
  ]);
  for (const payload of [{e:['a','a'],id:uuid},{e:['a'],id:'not-a-uuid'},{e:[],id:uuid}])
    await assert.rejects(api.recordAttempt('c01','s3',payload.e,payload.id),new CaseStatsError('invalid'));
  assert.equal(calls.length,3);
  await assert.rejects(api.recordStart('c02'),new CaseStatsError('invalid'));
});
test('RPC auth and connection errors are surfaced without raw provider error text',async()=>{
  for(const f of [(async()=>({data:null,error:{code:'42501',message:'secret'}})),(async()=>{throw Error('secret');})]) {
    const api=createCaseStatsAPI(f); await assert.rejects(api.recordStart('c01'),(e:unknown)=>e instanceof CaseStatsError && ['auth','request','offline'].includes(e.kind) && !e.message.includes('secret'));
  }
});
