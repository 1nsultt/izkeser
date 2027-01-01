// Profile UI smoke test, offline fixtures only; NO traffic to real authentication or database.
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(path.join(tmpdir(),'iz-profile-'));
let browser;
try {
 await build({absWorkingDir:root,bundle:true,format:'iife',jsx:'automatic',outfile:path.join(dir,'app.js'),
  stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import Profile from './src/components/DetectiveProfile.tsx';
   const root=createRoot(document.querySelector('main'));window.paint=(lang='ru')=>root.render(<Profile lang={lang} user={window.user} onOpenAccount={()=>window.accountOpened=true} onOpenCase={id=>window.caseOpened=id}/>);window.paint();`,loader:'tsx',resolveDir:root},
  plugins:[{name:'test-io',setup(b){b.onResolve({filter:/^\.\.\/cloud$/},()=>({path:'cloud',namespace:'test'}));
    b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:`export const cloud={rpc:(name,...other)=>({abortSignal:()=>window.readProgress(name,...other)}),auth:{getSession:async()=>({data:{session:{user:window.user}}}),updateUser:async({data})=>{window.updates.push(data);Object.assign(window.user.user_metadata,data);return {data:{user:window.user},error:null}}}}`}));}}]});
 await writeFile(path.join(dir,'index.html'),'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="app.css"><main></main><script src="app.js"></script>');
 browser=await chromium.launch({headless:true,...process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{},args:['--disable-dev-shm-usage']});
 for (const width of [320,390,1366]) {
  const ctx=await browser.newContext({viewport:{width,height:850}}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7000);
  await p.addInitScript(()=>{
   window.calls=[];window.updates=[];
   window.user={id:'A',created_at:'2027-01-01T00:00:00Z',email:'sensitive@example.invalid',user_metadata:{name:'Private real name'},app_metadata:{provider:'google'}};
   window.data={data:[{case_id:'c01',started_at:'2027-01-01T10:00:00Z',solved_at:null,attempts:2,wrong_attempts:2},{case_id:'bonus',started_at:'2027-01-01T09:00:00Z',solved_at:'2027-01-01T11:00:00Z',attempts:1,wrong_attempts:0}],error:null};
   window.readProgress=async(...args)=>{window.calls.push(args);return window.data;};
  });
  await p.goto(pathToFileURL(path.join(dir,'index.html')).href);const d=p.locator('.iz-dossier');
  await d.getByRole('heading',{name:'Сыщик',exact:true}).waitFor();await d.locator('dl').waitFor();
  assert.deepEqual(await d.locator('dd').allTextContents(),['2','1','1','3']);assert.deepEqual(await p.evaluate(()=>window.calls),[['my_case_progress']]);
  assert.ok(!(await d.innerText()).includes('Private real name'));assert.ok(!(await d.innerText()).includes('sensitive@'));
  await d.getByRole('button',{name:'Раскрыты',exact:true}).click();assert.equal(await d.locator('li').count(),1);await d.locator('li button').click();assert.equal(await p.evaluate(()=>window.caseOpened),'bonus');
  await d.getByRole('button',{name:'Изменить удостоверение'}).click();await d.getByRole('textbox').fill('<bad>');await d.getByRole('button',{name:'Сохранить',exact:true}).click();await d.getByRole('alert').waitFor();assert.deepEqual(await p.evaluate(()=>window.updates),[]);
  await d.getByRole('textbox').fill(' Аққу ');await d.getByRole('radio',{name:'Компас'}).check();await d.getByRole('button',{name:'Сохранить',exact:true}).click();await d.getByRole('heading',{name:'Аққу'}).waitFor();
  assert.deepEqual(await p.evaluate(()=>window.updates),[{detective_name:'Аққу',detective_badge:'compass'}]);
  await ctx.setOffline(true);await d.getByText('Нет интернета.',{exact:false}).waitFor();assert.equal(await d.locator('dd').count(),0);await ctx.setOffline(false);await d.locator('dl').waitFor();
  await p.evaluate(()=>{window.data={data:null,error:{message:'SENSITIVE ERROR!'}};});await d.locator('.iz-dossier__refresh').click();await d.getByText('Нет ответа от бюро.',{exact:false}).waitFor();assert.ok(!(await d.innerText()).includes('SENSITIVE ERROR'));assert.equal(await d.locator('dd').count(),0);
  await p.evaluate(()=>{window.user={id:'B',created_at:'2027-01-01T00:00:00Z',user_metadata:{},app_metadata:{provider:'custom:telegram'}};window.data={data:[],error:null};window.paint('kk');});
  await d.getByRole('heading',{name:'Ізкесер',exact:true}).waitFor();await d.getByText('Әзірге іс жоқ.',{exact:false}).waitFor();assert.ok(!(await d.innerText()).includes('Аққу'));assert.deepEqual(await d.locator('dd').allTextContents(),['0','0','0','0']);
  await d.getByRole('button',{name:'Аккаунтты басқару'}).click();assert.ok(await p.evaluate(()=>window.accountOpened));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);console.log('PASS '+width+'px: RU/KK, identity separation, privacy, counts, history, edit/save, error/offline/recovery, mobile width.');await ctx.close();
 }
}finally{if(browser)await browser.close();await rm(dir,{recursive:true,force:true});}
