const prefix='home-simulator-shell-';
const version='home-simulator-shell-v1';
const base=new URL(self.registration.scope);
const shell=new URL('index.html',base).href;

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version);
    await cache.addAll([shell,'manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'].map(path=>new URL(path,base).href));
    const html=await (await cache.match(shell)).text();
    const assets=[...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(match=>new URL(match[1],base).href);
    await cache.addAll([...new Set(assets)]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==version).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).catch(async()=>await caches.match(shell)||Response.error()));
    return;
  }
  event.respondWith((async()=>{
    const known=await caches.match(event.request);
    if(known)return known;
    return fetch(event.request);
  })());
});
