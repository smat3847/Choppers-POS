/* Choppers POS service worker: lets the app open with no internet.
   - The app page is fetched fresh when online (so updates arrive) and falls back to the saved copy when offline.
   - Fonts and icons are saved after first use.
   - Google Sheets / sign-in calls are never touched here; the app queues those itself. */
const CACHE='choppers-pos-v2';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.hostname==='sheets.googleapis.com'||u.hostname==='accounts.google.com'||u.hostname.endsWith('googleapis.com')&&u.hostname!=='fonts.googleapis.com')return;
 if(r.mode==='navigate'){
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('index.html',cp));return res})
   .catch(()=>caches.match('index.html').then(m=>m||caches.match('./'))));
  return}
 const keep=u.origin===location.origin||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
 if(!keep)return;
 e.respondWith(caches.match(r).then(hit=>{
  const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>hit);
  return hit||net}))});
