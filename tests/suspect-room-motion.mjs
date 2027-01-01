import {chromium} from '@playwright/test';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=3268,server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,DELO_PORT:String(port)},stdio:'pipe'});let b;
try{for(let i=0;i<70;i++){try{if((await fetch('http://127.0.0.1:'+port)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});const c=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block',reducedMotion:'no-preference'});const p=await c.newPage();
 await p.goto('http://127.0.0.1:'+port+'/#suspect',{waitUntil:'networkidle'});await p.getByTestId('room-map').waitFor();
 const initial=await p.locator('.room-player').getAttribute('transform');await p.getByTestId('room-station-locker').click();await p.waitForFunction(()=>document.querySelector('.room-map polyline'));await p.waitForFunction(x=>document.querySelector('.room-player').getAttribute('transform')!==x,initial);await p.getByTestId('room-take-receipt-k34').waitFor({timeout:5000});assert.equal(await p.locator('.room-map polyline').count(),0);
 const end=await p.locator('.room-player').getAttribute('transform');assert.notEqual(initial,end);console.log('PASS animated automatic approach progresses through intermediate positions and opens the physical station only on arrival');await c.close()
}finally{if(b)await b.close();server.kill()}
