import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const root=path.resolve('dist');
async function walk(dir){return (await Promise.all((await fs.readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]))).flat();}
const files=(await walk(root)).filter(f=>!f.endsWith('/sw.js')).sort();
const hash=crypto.createHash('sha256');
for(const f of files){hash.update(f.slice(root.length));hash.update(await fs.readFile(f));}
const name='delo-'+hash.digest('hex').slice(0,16);
const relative=files.map(f=>'./'+path.relative(root,f).replaceAll(path.sep,'/'));
await fs.writeFile(path.join(root,'sw.js'),`const CACHE=${JSON.stringify(name)}, FILES=${JSON.stringify(relative)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('delo-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));return;}
 event.respondWith(caches.open(CACHE).then(async c=>(await c.match(event.request))||fetch(event.request)));
});`);
console.log('Offline precache:',relative.length,'files',name)
