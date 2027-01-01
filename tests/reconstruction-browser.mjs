import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
const port=3262,base='http://127.0.0.1:'+port+'/',server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,DELO_PORT:String(port)},stdio:'pipe'});let b;await fs.mkdir('qa/reconstruction-extended',{recursive:true});
try{
 for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 for(const [lang,width,height] of [['ru',1440,900],['kk',390,844],['ru',320,700]]){
 const context=await b.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await p.clock.install({time:new Date('2027-01-01T10:00:00Z')});
 const url=base+'?investigation=reconstruction&lang='+lang+'#case=c02';
 await p.goto(url,{waitUntil:'networkidle'});
 const btn=id=>p.getByTestId(id),click=id=>btn(id).click(),phase=i=>btn('rc-phase-'+i).waitFor(),noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const shot=s=>p.screenshot({path:'qa/reconstruction-extended/'+s+'-'+lang+'-'+width+'.png',fullPage:true});
 await phase(0);assert.equal(await p.locator('audio').count(),0);assert.equal(await p.locator('.cin-game').count(),0);assert.equal(await p.locator('.masthead nav:visible,.mobile-nav:visible').count(),0);await noOverflow();assert.ok(await btn('rc-next').isDisabled());
 await shot('photo');
 for(let i=0;i<3;i++)await click('rc-mark-'+i);
 await click('rc-photo-choice-0');await click('rc-next');await btn('rc-feedback').waitFor();await click('rc-photo-choice-2');await click('rc-next');await phase(1);await noOverflow();await shot('time');
 await btn('rc-time-slider').fill('8');await click('rc-next');await btn('rc-feedback').waitFor();await btn('rc-time-slider').fill('5');await click('rc-next');await phase(2);await noOverflow();await shot('camera');
 await p.reload({waitUntil:'networkidle'});await phase(2);await click('rc-view-0');await click('rc-camera-submit');await btn('rc-feedback').waitFor();await click('rc-view-2');await btn('rc-zoom').fill('0');await click('rc-camera-submit');await btn('rc-feedback').waitFor();await btn('rc-zoom').fill('1');await click('rc-camera-submit');await phase(3);await noOverflow();
 assert.equal(await p.locator('.rc-dossier').count(),3);assert.ok(await btn('rc-dossier-submit').isDisabled());await shot('dossiers-closed');
 for(let i=0;i<3;i++)await click('rc-open-dossier-'+i);
 assert.equal(await p.locator('.rc-dossier.opened').count(),3);for(let i=0;i<3;i++)assert.ok(await btn('rc-dossier-'+i).locator('img').evaluate(img=>img.complete&&img.naturalWidth>0));
 await click('rc-person-1');await click('rc-dossier-submit');await btn('rc-feedback').waitFor();await click('rc-person-0');await shot('dossiers-open');await click('rc-dossier-submit');await phase(4);await noOverflow();await shot('proof');
 for(const i of [0,3,4])await click('rc-proof-'+i);await click('rc-submit');await btn('rc-feedback').waitFor();await click('rc-proof-3');await click('rc-proof-4');await click('rc-proof-1');await click('rc-proof-2');await click('rc-submit');await btn('rc-result').waitFor();await noOverflow();assert.deepEqual(errors,[]);
 await p.reload({waitUntil:'networkidle'});await phase(0);assert.ok((await p.locator('.rc-footnote').innerText()).includes(lang==='kk'?'Жаттығу':'Тренировка'));await context.close();
 console.log('PASS',lang,width,'5 phases, wrong and correct solutions, three distinct dossiers with loaded portraits, save/reload, proof submission, no sound/tabs/overflow/errors');
 }
}finally{if(b)await b.close();server.kill()}
