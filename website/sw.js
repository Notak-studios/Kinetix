/* Kinetix service worker: lets browsers install Kinetix as an app. It does not cache anything,
   so every visit always gets the newest version. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
