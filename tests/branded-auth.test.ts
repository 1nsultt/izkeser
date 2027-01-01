import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthChallenge, takeAuthToken, useBrandedAuth } from '../src/branded-auth.ts';
test('one-time nonce is strong, hashed for OIDC and cannot be reused',async()=>{
 const a=await createAuthChallenge(),b=await createAuthChallenge();
 assert.match(a.raw,/^[a-f0-9]{64}$/);assert.match(a.hashed,/^[a-f0-9]{64}$/);
 assert.notEqual(a.raw,b.raw);assert.notEqual(a.raw,a.hashed);
 const token='eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.signature';
 assert.deepEqual(takeAuthToken(a,token),{token,nonce:a.raw});
 assert.equal(takeAuthToken(a,token),null);
});
test('rejects invalid, expired or tampered values without transmitting',async()=>{
 const a=await createAuthChallenge();
 assert.equal(takeAuthToken(a,'not-a-jwt'),null);
 assert.equal(takeAuthToken(a,'a.b.c'),null);
 assert.equal(takeAuthToken(a,['x']),null);
 a.expiresAt=Date.now()-1;
 assert.equal(takeAuthToken(a,'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.signature'),null);
});
test('branded login enabled only on canonical host after flag; explicit preview scoped',()=>{
 assert.equal(useBrandedAuth('https://izkeser.vercel.app/',false),false);
 assert.equal(useBrandedAuth('https://izkeser.vercel.app/?auth=brand-preview',false),true);
 assert.equal(useBrandedAuth('https://izkeser.vercel.app.evil.test/?auth=brand-preview',true),false);
 assert.equal(useBrandedAuth('https://izkeser.vercel.app/',true),true);
 assert.equal(useBrandedAuth('https://delo-dnya.vercel.app/',true),false);
});
