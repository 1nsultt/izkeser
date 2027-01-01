import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
const port=3266,base='http://127.0.0.1:'+port+'/',server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,DELO_PORT:String(port)},stdio:'pipe'});let b;await fs.mkdir('qa/suspect-room',{recursive:true});
try{
 for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 for(const [lang,width,height] of [['ru',1440,900],['kk',390,844],['ru',320,700]]){
 const context=await b.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400&&!r.url().includes('supabase.co'))errors.push(r.status()+' '+r.url())});await p.clock.install({time:new Date('2027-01-01T11:00:00Z')});
 await p.route('https://example.supabase.co/rest/v1/rpc/case_stats',r=>r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'},contentType:'application/json',body:'{"started":0,"solved":0,"unfinished":0,"failed":0,"attempts":0,"solveRate":0}'}));
 const test=id=>p.getByTestId(id),click=id=>test(id).click(),shot=s=>p.screenshot({path:'qa/suspect-room/'+s+'-'+lang+'-'+width+'.png',fullPage:true}),noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const open=async station=>{await click('room-station-'+station);await p.locator('.room-inspector h2').waitFor();await noOverflow()};
 const take=async id=>{await click('room-take-'+id);await test('room-item-'+id).waitFor()};
 const select=async id=>{if(await test('room-item-'+id).getAttribute('aria-pressed')!=='true')await click('room-item-'+id)};
 const use=async(station,id)=>{if(width===1440)await test('room-item-'+id).dragTo(test('room-use-'+station));else{await select(id);await click('room-use-'+station)}};
 const pin=async(i,id)=>{if(width===1440)await test('room-item-'+id).dragTo(test('room-slot-'+i));else{await select(id);await test('room-slot-'+i).getByRole('button').first().click()}};
 await p.goto(base+'?lang='+lang,{waitUntil:'networkidle'});await click('start-suspect');await test('suspect-room').waitFor();await test('room-map').waitFor();assert.ok(p.url().endsWith('#suspect'));assert.equal(await p.locator('audio').count(),0);assert.equal(await p.locator('.masthead nav:visible,.mobile-nav:visible').count(),0);await noOverflow();await shot('room');
 const a=await p.locator('.room-player').getAttribute('transform');await p.keyboard.press('ArrowRight');const after=await p.locator('.room-player').getAttribute('transform');assert.notEqual(a,after);
 await open('scanner');await take('folder-k34');await use('scanner','folder-k34');await test('room-item-intake-k34').waitFor();await open('badges');await take('badge-v08');await use('badges','badge-v08');await test('room-item-mismatch-intake').waitFor();await open('handover');await use('handover','folder-k34');await test('room-item-return-invalid').waitFor();
 await open('board');await pin(2,'mismatch-intake');await pin(3,'return-invalid');await click('room-submit');await click('room-finish');await test('room-ending').waitFor();assert.equal(await p.locator('.room-exposure article').count(),4);await noOverflow();await shot('wrong-ending');await click('room-replay');await test('room-map').waitFor();
 await open('locker');await take('receipt-k34');await p.getByRole('button',{name:lang==='kk'?'Үлкейтіп қарау':'Осмотреть под лупой'}).click();await p.locator('.room-item-detail.magnified .large').waitFor();await shot('locker');await open('ledger');await take('transfer-o43');await open('scanner');await take('folder-o43');await use('scanner','folder-o43');await test('room-item-intake-o43').waitFor();await shot('scanner');
 await p.reload({waitUntil:'networkidle'});await test('room-map').waitFor();await test('room-item-intake-o43').waitFor();assert.ok(await test('room-item-receipt-k34').count());
 await open('badges');await take('badge-s17');await use('badges','badge-s17');await test('room-item-verified-intake').waitFor();await open('handover');await use('handover','folder-o43');await test('room-item-return-o43').waitFor();await open('board');for(const [i,id] of ['receipt-k34','transfer-o43','verified-intake','return-o43'].entries())await pin(i,id);await noOverflow();await shot('board');
 await click('room-submit');await click('room-finish');await test('room-ending').waitFor();assert.ok((await test('room-outcome').innerText()).includes(lang==='kk'?'сейілді':'снято'));assert.equal(await p.locator('.room-exposure').count(),0);await shot('success');await noOverflow();await p.reload({waitUntil:'networkidle'});await test('room-ending').waitFor();assert.ok((await test('room-outcome').innerText()).includes(lang==='kk'?'сейілді':'снято'));assert.deepEqual(errors,[]);
 await context.close();console.log('PASS',lang,width,'movement, collect, scan, badge, handover, drag/touch evidence board, wrong specific ending, correct chain, reload and no overflow or console errors');
 }
}finally{if(b)await b.close();server.kill()}
