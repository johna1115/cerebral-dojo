/* Cerebral Dojo service worker: keeps the whole app on the phone so it works offline (MG-06).
   Bump VERSION on every release so phones fetch the new files. */
const VERSION='cd-v0.9.4'; /* keep in step with APP_VERSION in js/app.js */
const FILES=['./','index.html','privacy.html','manifest.webmanifest','css/app.css','js/content.js','js/app.js',
  'fonts/atkinson-400.woff2','fonts/atkinson-700.woff2',
  'icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
/* Safari refuses to serve a redirected response to a page load, and Cloudflare redirects /index.html to /. Rebuild such responses so they are plain. */
const plain=res=>res.redirected?res.blob().then(b=>new Response(b,{status:res.status,statusText:res.statusText,headers:res.headers})):res;
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>Promise.all(FILES.map(f=>fetch(new Request(f,{cache:'reload'})).then(r=>{if(!r.ok)throw new Error(f);return plain(r)}).then(r=>c.put(f,r))))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.mode==='navigate'&&!u.pathname.endsWith('/privacy.html')){e.respondWith(caches.match('index.html').then(c=>c||fetch(r)).catch(()=>caches.match('index.html')));return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(c=>c||fetch(r).then(res=>plain(res).then(p=>{if(p.ok){const cp=p.clone();caches.open(VERSION).then(ca=>ca.put(r,cp))}return p}))));
});
