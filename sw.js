const id='mudlab-5',files=['./index.html','./app.js','./app.webmanifest','./192.png','./512.png']
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mudlab-')&&k!==id).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{let r=e.request;if(r.method==='GET'&&new URL(r.url).origin===location.origin)e.respondWith(caches.open(id).then(c=>c.match(r.mode==='navigate'?'./index.html':r)).then(x=>x||fetch(r)))}

