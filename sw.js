/* Cerebral Dojo service worker: keeps the whole app on the phone so it works offline (MG-06).
   Bump VERSION on every release so phones fetch the new files. */
const VERSION='cd-v0.2.0-dev'; /* keep in step with APP_VERSION in js/app.js */
const FILES=['./','index.html','manifest.webmanifest','css/app.css','js/content.js','js/app.js',
  'fonts/atkinson-400.woff2','fonts/atkinson-700.woff2',
  'icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.mode==='navigate'){e.respondWith(caches.match('index.html').then(c=>c||fetch(r)).catch(()=>caches.match('index.html')));return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(c=>c||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(VERSION).then(ca=>ca.put(r,cp))}return res})));
});
