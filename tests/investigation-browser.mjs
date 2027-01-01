// Play the entire public training episode through the built application, not a mocked component.
// Usage: npm run build && CHROMIUM=/path/to/chrome node tests/investigation-browser.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=process.env.DIST_ROOT ? path.resolve(process.env.DIST_ROOT) : path.join(project,'dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.json':'application/json'};
await fs.access(path.join(root,'index.html'));
const server=http.createServer(async(req,res)=>{try{let file=new URL(req.url,'http://localhost').pathname;if(file==='/')file='/index.html';const resolved=path.resolve(root,'.'+decodeURIComponent(file));assert.ok(resolved.startsWith(root+path.sep));const data=await fs.readFile(resolved);res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(data);}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--disable-dev-shm-usage']});
 for(const width of [1366,390,320]){
   const context=await browser.newContext({viewport:{width,height:width===1366?850:844},hasTouch:width<500,isMobile:width<500});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/#case=training');
   const t=(id)=>page.getByTestId(id);
   await t('investigation').waitFor();
   const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
   await fits();
   await t('evidence-t-e1').click();await t('evidence-dialog').waitFor();
   await t('reader-pin').click();assert.equal(await t('reader-pin').getAttribute('aria-pressed'),'true');
   await t('reader-next').click();await t('reader-next').click();
   assert.ok((await t('evidence-dialog').innerText()).includes('Записка с полки'));
   await page.keyboard.press('Escape');await t('evidence-dialog').waitFor({state:'detached'});
   await page.getByRole('button',{name:'По времени',exact:true}).click();
   assert.equal(await page.locator('.inv-timeline button').count(),3);
   await t('tab-suspects').click();assert.equal(await page.locator('.inv-witness').count(),3);
   await t('tab-notebook').click();assert.equal(await page.locator('.inv-bookmark').count(),1);
   await t('notes').fill('Проверить подпись и журнал.');await page.reload();
   await t('tab-notebook').click();assert.equal(await t('notes').inputValue(),'Проверить подпись и журнал.');
   await t('tab-verdict').click();await t('submit-verdict').click();
   assert.match(await t('verdict-feedback').innerText(),/выбери участника/);
   await page.getByRole('button',{name:/Подсказки:/}).click();await t('hint-next').click();
   await t('lead-t-s1').check();await t('proof-t-e2').check();await t('proof-t-e3').check();
   await t('submit-verdict').click();assert.match(await t('verdict-feedback').innerText(),/не подтверждена/);
   await t('lead-t-s3').check();await t('submit-verdict').click();
   await t('verdict-success').waitFor();assert.match(await t('verdict-success').innerText(),/78\s+баллов/);
   await page.reload();await t('verdict-success').waitFor();await fits();assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: actual training readers/next/Escape, bookmark, timeline, notes+reload, testimony, hint, invalid + wrong + correct proof, score 78, solved reload, no page errors/overflow');
   if(process.env.QA_CAPTURES==='1' && width!==320){
     const out=path.join(project,'qa/investigation');await fs.mkdir(out,{recursive:true});
     await page.goto('http://127.0.0.1:'+server.address().port+'/#case=c01');
     await t('evidence-c01-e3').waitFor();await page.evaluate(()=>document.fonts.ready);
     await page.screenshot({path:path.join(out,'desk-'+width+'.png')});
     await t('evidence-c01-e3').click();await t('evidence-dialog').locator('img').waitFor();
     await page.screenshot({path:path.join(out,'reader-'+width+'.png')});
   }
   await context.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
