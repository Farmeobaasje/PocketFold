// No game, account or page storage. Only intercept navigations in this app.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.mode==='navigate' && e.request.url.startsWith(self.registration.scope))
   e.respondWith(fetch(e.request));
});
