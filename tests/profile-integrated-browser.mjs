import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import fs from 'node:fs/promises';
const port=3245,url=`http://127.0.0.1:${port}/`,base='https://example.supabase.co';
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,DELO_PORT:String(port)},stdio:'pipe'});let browser;
const bodyHeaders={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PUT,OPTIONS','access-control-allow-headers':'*'};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const mockUser=(id,provider)=>({id,aud:'authenticated',role:'authenticated',created_at:'2027-01-01T00:00:00Z',updated_at:'2027-01-01T00:00:00Z',last_sign_in_at:'2027-01-01T08:40:00Z',user_metadata:{},app_metadata:{provider,providers:[provider]},identities:[]});
const fixtureA=mockUser('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','custom:telegram'),fixtureB=mockUser('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','google');
const session=user=>{const exp=Math.floor(Date.now()/1000)+3600;return {access_token:enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:user.id,aud:'authenticated',role:'authenticated',exp,iat:exp-3600})+'.mock',refresh_token:'mock-not-a-production-token',token_type:'bearer',expires_at:exp,expires_in:3600,user}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break}catch{} await sleep(100)}
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});await fs.mkdir('qa/v13',{recursive:true});
 for(const [w,h] of [[320,720],[390,844],[1440,900]]){
  let current=structuredClone(fixtureA);let calls=0;const context=await browser.newContext({viewport:{width:w,height:h},serviceWorkers:'block',reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
  await page.route(base+'/**',async route=>{let req=route.request();const p=new URL(req.url()).pathname;const done=data=>route.fulfill({status:200,headers:bodyHeaders,contentType:'application/json',body:JSON.stringify(data)});
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:bodyHeaders});
   if(p==='/auth/v1/user'){if(req.method()==='PUT'){const payload=req.postDataJSON();current.user_metadata={...current.user_metadata,...payload.data};}return done(current)}
   if(p==='/rest/v1/rpc/my_case_progress'){calls++;return done(current.id===fixtureA.id?[{case_id:'c01',started_at:'2026-12-31T09:00:00Z',solved_at:'2026-12-31T09:10:00Z',attempts:1,wrong_attempts:0},{case_id:'c02',started_at:'2027-01-01T08:40:00Z',solved_at:null,attempts:0,wrong_attempts:0}]:[])}
   if(p==='/rest/v1/rpc/case_stats')return done({started:1,solved:0,unfinished:1,failed:0,attempts:0,solveRate:0});
   return route.fulfill({status:400,headers:bodyHeaders,contentType:'application/json',body:'{"message":"Unexpected fixture request"}'});
  });
  await page.addInitScript(s=>{if(!localStorage.getItem('izkeser.auth.session'))localStorage.setItem('izkeser.auth.session',JSON.stringify(s));},session(current));await page.goto(url+'?lang=ru#profile',{waitUntil:'networkidle'});
  const d=page.getByTestId('detective-profile');await d.waitFor();await d.getByTestId('dossier-counts').waitFor();assert.deepEqual(await d.locator('dd').allTextContents(),['2','1','1','1']);assert.ok(calls>0);assert.equal(await page.locator('h1').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:`qa/v13/profile-registered-${w}.png`,fullPage:true});
  await d.getByTestId('dossier-edit').click();await d.getByTestId('dossier-name').fill('Қыран');await d.getByRole('radio',{name:'Компас'}).check();await d.getByRole('button',{name:'Сохранить',exact:true}).click();await d.getByRole('heading',{name:'Қыран'}).waitFor();assert.equal(current.user_metadata.detective_name,'Қыран');
  // The app uses canonical user scope and does not carry guest/other account's private profile.
  assert.ok(!((await d.innerText()).includes(fixtureA.id)));await page.screenshot({path:`qa/v13/profile-edited-${w}.png`,fullPage:true});assert.deepEqual(errors,[]);
  await page.reload({waitUntil:'networkidle'});await d.getByRole('heading',{name:'Қыран'}).waitFor();
  current=structuredClone(fixtureB);await page.evaluate(s=>localStorage.setItem('izkeser.auth.session',JSON.stringify(s)),session(current));await page.goto(url+'?lang=kk#profile',{waitUntil:'networkidle'});
  await d.getByRole('heading',{name:'Ізкесер',exact:true}).waitFor();await d.getByText('Әзірге іс жоқ.',{exact:false}).waitFor();
  assert.deepEqual(await d.locator('dd').allTextContents(),['0','0','0','0']);assert.ok(!(await d.innerText()).includes('Қыран'));await d.getByText('Google',{exact:false}).waitFor();
  assert.equal(await page.locator('h1').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  await context.close();console.log('PASS '+w+'px integrated authenticated profile: private RPC, registered identity, menu, editable nickname, saved data, no overflow. MOCK session; no production writes.');
 }
}finally{if(browser)await browser.close();server.kill()}
