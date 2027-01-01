import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import fs from 'node:fs/promises';import {chapter1} from '../src/data/chapter1.ts';import {chapter2} from '../src/data/chapter2.ts';
const port=3241, url='http://127.0.0.1:'+port+'/', server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,DELO_PORT:String(port)},stdio:'pipe'});
const exe=process.env.CHROMIUM||'/tmp/chromium';
let b;
const out=[];
const log=(s)=>{console.log(s);out.push(s)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
await fs.mkdir('qa/release',{recursive:true});
try{
 for(let i=0;i<40;i++){try{if((await fetch(url)).ok)break}catch{}await wait(250)}
 b=await chromium.launch({executablePath:exe,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-setuid-sandbox']});
 async function prepare(width,height,date='2026-12-31T10:00:00Z'){
  const context=await b.newContext({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true,permissions:['clipboard-read','clipboard-write'],reducedMotion:'reduce'});
  const page=await context.newPage();await page.route("https://example.supabase.co/rest/v1/rpc/case_stats",r=>r.fulfill({status:200,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"POST,OPTIONS"},contentType:"application/json",body:JSON.stringify({started:0,solved:0,unfinished:0,failed:0,attempts:0,solveRate:0})}));const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  await page.clock.install({time:new Date(date)});
  await page.goto(url,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);return {context,page,errors};
 }
 async function noOverflow(page){const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:document.documentElement.clientWidth}));assert.ok(size.scroll<=size.view+1,JSON.stringify(size))}
 async function ensureImages(page){const broken=await page.evaluate(()=>[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src));assert.deepEqual(broken,[])}
 for(const [width,height] of [[1440,900],[390,844],[320,720]]){
  const {context,page,errors}=await prepare(width,height);
  const c=chapter1[0];assert.equal(await page.locator('h1').innerText(),c.title);
  await noOverflow(page);await ensureImages(page);await page.screenshot({path:'qa/release/home-'+width+'.png',fullPage:true});
  const start=page.getByTestId('start-case');const box=await start.boundingBox();assert.ok(box&&box.y<height+100,'start button far below viewport: '+JSON.stringify(box));
  await start.click();await page.getByTestId('investigation').waitFor();await noOverflow(page);
  await page.screenshot({path:'qa/release/case-'+width+'.png',fullPage:true});
  for(const [i,e] of c.evidence.entries()){
   await page.getByTestId('evidence-'+e.id).click();const dialog=page.getByTestId('evidence-dialog');await dialog.waitFor({state:'visible'});
   assert.ok((await dialog.innerText()).includes(e.title));if(i===2){await page.getByTestId('reader-pin').click();await page.screenshot({path:'qa/release/proof-'+width+'.png'});}
   await ensureImages(page);await page.getByTestId('reader-close').click();
  }
  await page.getByTestId('tab-notebook').click();await page.getByTestId('notes').fill('Проверить номера на талонах.');await page.getByTestId('tab-suspects').click();assert.ok((await page.locator('.inv-witnesses').innerText()).includes(c.suspects[0].name));await page.getByTestId('tab-verdict').click();
  const wrong=c.suspects.find(s=>s.id!==c.solution.suspectId);
  await page.getByTestId('lead-'+wrong.id).check();for(const p of c.solution.requiredEvidenceIds)await page.getByTestId('proof-'+p).check();await page.getByTestId('submit-verdict').click();assert.ok((await page.getByTestId('verdict-feedback').innerText()).length>0);assert.equal(await page.getByTestId('verdict-success').count(),0);
  await page.getByTestId('lead-'+c.solution.suspectId).check();await page.getByTestId('submit-verdict').click();await page.getByTestId('verdict-success').waitFor();assert.ok((await page.getByTestId('verdict-success').innerText()).includes('90'));
  await page.screenshot({path:'qa/release/result-'+width+'.png',fullPage:true});
  await page.getByTestId('share-result').click();await page.getByRole('dialog').waitFor();const txt=await page.locator('.share-card-preview').innerText();assert.ok(!txt.includes(c.suspects.find(s=>s.id===c.solution.suspectId).name));
  const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Скачать PNG'}).click();const card=await dl;assert.equal(card.suggestedFilename(),'delo-'+c.id+'-result.png');if(width===1440)await card.saveAs('qa/release/shared-result.png');
  await page.getByRole('button',{name:'Закрыть',exact:true}).click();
  await page.getByRole('button',{name:'На главную',exact:true}).last().click();
  await page.locator(width>760?'.masthead nav button:has-text("Мой профиль")':'.mobile-nav button:has-text("Профиль")').click();
  assert.ok((await page.locator('.profile-numbers').innerText()).includes('90'));assert.equal(await page.locator('.profile-numbers>div').first().locator('strong').innerText(),'1/40');
  await page.screenshot({path:'qa/release/profile-'+width+'.png',fullPage:true});
  const dl2=page.waitForEvent('download');await page.getByRole('button',{name:'Экспорт JSON'}).click();const backup=await dl2;const file=await backup.path();
  await page.locator('input[type=file]').setInputFiles(file);await page.getByText('Прогресс импортирован.').waitFor();assert.ok((await page.locator('.profile-numbers').innerText()).includes('90'));
  await page.locator('input[type=file]').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{oops')});await page.locator('.error-text').waitFor();
  await page.reload({waitUntil:'networkidle'});assert.ok((await page.locator('.profile-numbers').innerText()).includes('90'));
  await page.locator(width>760?'.masthead nav button:has-text("Архив")':'.mobile-nav button:has-text("Архив")').click();await page.getByRole('heading',{name:'Архив расследований'}).waitFor();await noOverflow(page);
  assert.equal(await page.locator('.episode-tile.locked').count(),39);await page.getByTestId('archive-c02').click();await page.getByText('Выпуск откроется в свой день.').waitFor();
  await page.locator('.search-field input').fill(c.title);assert.equal(await page.locator('.episode-tile').count(),1);await page.getByTestId('archive-c01').click();await page.getByTestId('verdict-success').waitFor();
  await page.getByTestId('tab-notebook').click();assert.equal(await page.getByTestId('notes').inputValue(),'Проверить номера на талонах.');
  assert.deepEqual(errors,[]);log('PASS '+width+'px: home, clue reader, notes, witnesses, wrong+correct verdict, PNG, profile immediate, import/export, persistence, archive lock/search, no console/HTTP errors or horizontal overflow');
  await context.close();
 }
 const {context,page,errors}=await prepare(1280,800,'2026-12-31T18:59:50Z');
 assert.equal(await page.locator('h1').innerText(),chapter1[0].title);await page.clock.fastForward(15000);await page.waitForFunction(title=>document.querySelector('h1')?.textContent===title,chapter1[1].title);log('PASS midnight rollover Kazakhstan');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await page.getByTestId('start-case').waitFor();await page.getByTestId('start-case').click();await page.getByTestId('investigation').waitFor();await page.getByTestId('evidence-'+chapter1[1].evidence[0].id).click();await page.getByTestId('evidence-dialog').waitFor();log('PASS PWA offline reload and open evidence');await context.close();
 const later=await prepare(1280,800,'2027-01-08T07:00:00Z');assert.equal(await later.page.locator('h1').innerText(),chapter2[0].title);await ensureImages(later.page);await later.context.close();
 const repeat=await prepare(1280,800,'2027-02-09T07:00:00Z');await repeat.page.locator('.season-note').waitFor();assert.equal(await repeat.page.locator('h1').innerText(),chapter1[0].title);await repeat.context.close();log('PASS chapter date and honest season repeat');
}finally{if(b)await b.close();server.kill();await fs.writeFile('qa/release-browser.log',out.join('\n')+'\n')}
