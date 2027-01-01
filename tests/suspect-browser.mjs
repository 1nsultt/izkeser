import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
const port=3265,base='http://127.0.0.1:'+port+'/',server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,DELO_PORT:String(port)},stdio:'pipe'});let b;await fs.mkdir('qa/suspect-mode',{recursive:true});
const solution=[1,2,0,1,2,0,2];
try{
 for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 for(const [lang,width,height] of [['ru',1440,900],['kk',390,844],['ru',320,700]]){
 const context=await b.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400&&!r.url().includes('supabase.co'))errors.push(r.status()+' '+r.url())});
 await p.route('https://example.supabase.co/rest/v1/rpc/case_stats',r=>r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'},contentType:'application/json',body:'{"started":0,"solved":0,"unfinished":0,"failed":0,"attempts":0,"solveRate":0}'}));
 await p.clock.install({time:new Date('2027-01-01T10:00:00Z')});
 const test=id=>p.getByTestId(id),click=id=>test(id).click(),scene=()=>test('suspect-scene-title').waitFor(),noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const shot=s=>p.screenshot({path:'qa/suspect-mode/'+s+'-'+lang+'-'+width+'.png',fullPage:true});
 await p.goto(base+'?mode=story&lang='+lang,{waitUntil:'networkidle'});await test('start-suspect').waitFor();await shot('home');await click('start-suspect');await test('suspect-intro').waitFor();assert.ok(p.url().endsWith('#suspect'));await noOverflow();await shot('intro');await click('suspect-begin');await scene();
 assert.equal(await p.locator('audio').count(),0);assert.equal(await p.locator('.masthead nav:visible,.mobile-nav:visible').count(),0);await noOverflow();await shot('scene');
 for(let i=0;i<7;i++){
  await click('suspect-choice-'+((solution[i]+1)%3));
  if(i<6){await test('suspect-consequence').waitFor();assert.equal(await test('suspect-ending').count(),0);await noOverflow();}
  if(i===2){await p.reload({waitUntil:'networkidle'});await scene();assert.ok((await p.locator('.sp-progress>span').textContent()).includes('04'));await noOverflow()}
  if(i===3){await test('suspect-individual-dossiers').waitFor();assert.equal(await p.locator('.sp-individual-dossiers .sp-person').count(),2);await shot('dossiers')}
 }
 await test('suspect-ending').waitFor();assert.ok((await test('suspect-outcome').innerText()).includes(lang==='kk'?'дәлелденбеді':'не доказана'));for(let n=1;n<=7;n++)assert.ok(await test('suspect-mistake-'+n).count());await noOverflow();await shot('failure');
 await click('suspect-restart');await scene();
 for(let i=0;i<7;i++){await click('suspect-choice-'+solution[i]);if(i<6)await test('suspect-consequence').waitFor();}
 await test('suspect-ending').waitFor();assert.ok((await test('suspect-outcome').innerText()).includes(lang==='kk'?'сейілді':'снято'));assert.equal(await p.locator('.sp-exposure').count(),0);assert.match(await p.locator('.sp-result-meter').innerText(),/7\/7/);assert.match(await p.locator('.sp-local').innerText(),/2.*1/);await noOverflow();await shot('success');
 await p.reload({waitUntil:'networkidle'});await test('suspect-ending').waitFor();assert.equal(await p.getByTestId('suspect-outcome').count(),1);assert.deepEqual(errors,[]);await context.close();
 console.log('PASS',lang,width,'home entry; 7 wrong choices continue, 7 specific exposures, all-correct unique ending, replay, persist reload, dossiers, no sound/tabs/overflow/errors');
 }
}finally{if(b)await b.close();server.kill()}
