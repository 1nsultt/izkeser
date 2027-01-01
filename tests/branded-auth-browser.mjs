import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const origin='https://izkeser.vercel.app',base='https://example.supabase.co';
const cfg=JSON.parse(await fs.readFile('vercel.json','utf8')),csp=cfg.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.woff':'font/woff','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json','.jpg':'image/jpeg'};
const token='eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.signature',b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-gpu']});
try{
 for(const provider of ['google','telegram'])for(const width of [320,390,1440]){
  const ctx=await b.newContext({viewport:{width,height:850},serviceWorkers:'block'}),page=await ctx.newPage();let posted=0,nonceHash='',sdkOptions,errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route(origin+'/**',async route=>{const u=new URL(route.request().url());const f=path.resolve('dist','.'+(u.pathname==='/'?'/index.html':u.pathname));try{return route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:await fs.readFile(f),headers:{'Content-Security-Policy':csp}})}catch{return route.fulfill({status:404,body:''})}});
  await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({contentType:'application/javascript',body:`window.google={accounts:{id:{initialize(o){window.__g=o},renderButton(node){const b=document.createElement('button');b.textContent='Google SDK';b.onclick=()=>window.__g.callback({credential:'${token}'});node.append(b)}}}};`}));
  await page.route('https://oauth.telegram.org/js/telegram-login.js?6',route=>route.fulfill({contentType:'application/javascript',body:`window.Telegram={Login:{auth(o,cb){window.__t=o;cb({id_token:'${token}'})}}};`}));
  await page.route(base+'/**',async route=>{const req=route.request(),url=new URL(req.url()),headers={'access-control-allow-origin':origin,'access-control-allow-methods':'GET,POST,PUT,OPTIONS','access-control-allow-headers':'*'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(url.pathname==='/auth/v1/token'&&url.searchParams.get('grant_type')==='id_token'){
    posted++;const payload=req.postDataJSON();assert.equal(payload.provider,provider==='google'?'google':'custom:telegram');assert.equal(payload.id_token,token);assert.match(payload.nonce,/^[a-f0-9]{64}$/);
    nonceHash=crypto.createHash('sha256').update(payload.nonce).digest('hex');const user={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',aud:'authenticated',role:'authenticated',created_at:'2027-01-01T00:00:00Z',user_metadata:{},app_metadata:{provider:payload.provider,providers:[payload.provider]},identities:[]};
    const exp=Math.floor(Date.now()/1000)+3600,enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
    return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({user,access_token:enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:user.id,exp,aud:'authenticated'})+'.mock',refresh_token:'synthetic',expires_in:3600,token_type:'bearer'})});
   }
   if(url.pathname==='/rest/v1/rpc/case_stats')return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({started:0,solved:0,unfinished:0,failed:0,attempts:0,solveRate:0})});
   return route.fulfill({status:200,headers,contentType:'application/json',body:'[]'});
  });
  await page.goto(origin+'/?auth=brand-preview',{waitUntil:'networkidle'});await page.getByTestId('open-account').click();await page.getByTestId('branded-providers').waitFor();await page.getByRole('button',{name:'Google SDK'}).waitFor();
  if(provider==='google')await page.getByRole('button',{name:'Google SDK'}).click();else await page.getByTestId('branded-telegram').click();
  await page.getByText('Вы вошли в аккаунт',{exact:true}).waitFor();sdkOptions=await page.evaluate(p=>p==='google'?{nonce:window.__g.nonce}:window.__t,provider);assert.equal(sdkOptions.nonce,nonceHash);if(provider==='telegram')assert.deepEqual(sdkOptions.scope,['profile']);assert.equal(posted,1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await ctx.close();console.log('PASS branded',provider,width,'nonce + verified ID-token transfer + session (MOCK)');
 }
}finally{await b.close()}
