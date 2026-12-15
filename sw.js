const assets = ['index.html','app.webmanifest','icon.svg'].map(path=>new URL(path,self.registration.scope).href);
const cacheName = 'sisteco-g20-' + self.registration.scope;

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const url=new URL(event.request.url);
  url.search='';
  const key=url.href===self.registration.scope ? assets[0] : url.href;
  if(!assets.includes(key)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try {
      const response=await fetch(event.request);
      if(response.ok && !response.redirected) await cache.put(key,response.clone());
      return response;
    } catch {
      return await cache.match(key) || Response.error();
    }
  })());
});
