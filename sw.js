/* Choppers POS service worker: opens the app with NO internet.
   Keep this file next to index.html. Bump V when you want every device to drop its old copy. */
const V='cmw-shell-v2';
const SCOPE=self.registration.scope;
const INDEX=new URL('index.html',SCOPE).href;
const SHELL=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];

self.addEventListener('install',e=>{
 e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cmw-shell-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET')return;
 const u=new URL(r.url);
 const sameOrigin=u.origin===location.origin;
 const fonts=/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 /* Google sign-in, Sheets API, WhatsApp API etc. are never touched here */
 if(!sameOrigin&&!fonts)return;

 /* the app page: use the network when it answers within 3 s, otherwise the saved copy */
 if(r.mode==='navigate'){
  const net=fetch(r).then(res=>{
   if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(INDEX,cp))}
   return res;
  }).catch(()=>null);
  const wait=new Promise(res=>setTimeout(()=>res(null),3000));
  e.respondWith(
   Promise.race([net,wait])
    .then(res=>res||caches.match(INDEX,{ignoreSearch:true}))
    .then(res=>res||net)
    .then(res=>res||new Response('Offline and the app is not saved on this device yet. Open it once with internet.',{status:503,headers:{'Content-Type':'text/plain'}}))
  );
  return;
 }

 /* icons, manifest, fonts: saved copy first, refreshed quietly in the background */
 e.respondWith(
  caches.open(V).then(c=>c.match(r).then(hit=>{
   const fresh=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
   return hit||fresh.then(res=>res||Response.error());
  }))
 );
});
