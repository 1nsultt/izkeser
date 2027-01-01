// Isolated, deterministic renderer check: only the network boundary is mocked. Never writes to cloud.
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(path.join(os.tmpdir(),'iz-stats-'));
let browser;
try {
  await build({absWorkingDir:root,bundle:true,format:'iife',jsx:'automatic',outfile:path.join(dir,'app.js'),
    stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import Stats from './src/components/GlobalStats.tsx';
      const root=createRoot(document.querySelector('main'));window.renderStats=(caseId='c01',lang='ru',revision=0)=>root.render(<Stats caseId={caseId} lang={lang} revision={revision}/>);
      window.renderStats();`,loader:'tsx',resolveDir:root},plugins:[{name:'mock-network',setup(b){
        b.onResolve({filter:/^\.\/cloud\.ts$/},()=>({path:'cloud',namespace:'stub'}));
        b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:"export const cloud={rpc:(name,args)=>window.requestStats(name,args)}"}));
    }}]});
  await writeFile(path.join(dir,'index.html'),`<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="app.css"><body><main></main><script src="app.js"></script></body></html>`);
  browser=await chromium.launch({headless:true,...process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{},args:['--disable-dev-shm-usage']});
  for(const width of [320,390,1366]){
    const ctx=await browser.newContext({viewport:{width,height:800}});
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.respond={data:{started:7,solved:2,unfinished:5,failed:3,attempts:11,solveRate:28.6},error:null};
      window.requestStats=async()=>window.respond;
    });
    await page.goto(pathToFileURL(path.join(dir,'index.html')).href);
    const stats=page.locator('.iz-stat');
    await stats.getByText('28,6').waitFor();
    await stats.getByText('Как считаем').click();
    assert.ok((await stats.innerText()).includes('Всего отправлено версий: 11.'));
    // A read error must not silently show old values or invented zeros.
    await page.evaluate(()=>{window.respond={data:null,error:{message:'sensitive-detail'}};});
    await stats.getByRole('button',{name:'Обновить статистику'}).click();
    await stats.getByText('Сводка сейчас недоступна.',{exact:false}).waitFor();
    assert.equal(await stats.locator('dd').count(),0); assert.ok(!(await stats.innerText()).includes('sensitive-detail'));
    // Offline should immediately show the offline status; recovery brings authenticated server zero.
    await ctx.setOffline(true); await stats.getByText('Вы не в сети.',{exact:false}).waitFor();
    await page.evaluate(()=>{window.respond={data:{started:0,solved:0,unfinished:0,failed:0,attempts:0,solveRate:null},error:null};});
    await ctx.setOffline(false); await stats.getByText('Пока никто не начал дело.').waitFor();
    await page.evaluate(()=>window.renderStats('c02','kk',1));
    await stats.getByText('Бұл істі әзірге ешкім бастаған жоқ.').waitFor();
    assert.equal(await stats.locator('dd').count(),4);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    // A late request for a previous case cannot leak numbers into the selected case.
    await page.evaluate(()=>{
      window.requestStats=(_n,args)=>args.p_case_id==='c03'?new Promise(resolve=>{window.finishOld=resolve;}):Promise.resolve(window.respond);
      window.renderStats('c03','kk',2);
    });
    await stats.getByText('Деректер жүктелуде…').waitFor();
    await page.evaluate(()=>window.renderStats('c04','ru',3));
    await stats.getByText('Пока никто не начал дело.').waitFor();
    await page.evaluate(()=>window.finishOld({data:{started:11,solved:11,unfinished:0,failed:0,attempts:11,solveRate:100},error:null}));
    assert.deepEqual(await stats.locator('dd').allTextContents(),['0','0','0','0']);
    await page.evaluate(()=>window.renderStats('training','kk',4));
    await stats.getByText('Жаттығу тапсырмасы жалпы статистикаға кірмейді.').waitFor();
    assert.equal(await stats.getByRole('button').count(),0);assert.deepEqual(errors,[]);
    console.log(`PASS ${width}px · RU/KK, offline/error/verified zero/retry, old-request guard, training exclusion`);
    await ctx.close();
  }
} finally {if(browser)await browser.close();await rm(dir,{recursive:true,force:true});}
