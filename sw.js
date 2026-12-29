const id='mudlab-10',files=['./index.html','./app.js?v=10','./app.webmanifest','./192.png','./512.png'];
self.oninstall=e=>e.waitUntil((async()=>{
  const cache=await caches.open(id);
  const responses=await Promise.all(files.map(path=>fetch(new Request(new URL(path,self.registration.scope),{cache:'reload'}))));
  if(responses.some(r=>!r.ok))throw Error('Missing application asset');
  if(!(await responses[0].clone().text()).includes('name="mudlab-version" content="10"') || !(await responses[1].clone().text()).includes("mudlab-10"))throw Error('Waiting for current deployment');
  await Promise.all(files.map((path,i)=>cache.put(new URL(path,self.registration.scope),responses[i])));
  await self.skipWaiting();
})());
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mudlab-')&&k!==id).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
self.onfetch=e=>{
  const r=e.request,u=new URL(r.url),scope=new URL(self.registration.scope);
  if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
  const page=r.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html');
  if(page)e.respondWith((async()=>{
    // A cached, version-consistent page must open immediately even with a slow/broken connection.
    const cache=await caches.open(id),cached=await cache.match(new URL('./index.html',scope));
    if(cached)return cached;
    try{return await fetch(r,{cache:'no-store'})}catch{}
    return new Response('Офлайн-кэш отсутствует. Откройте приложение при работающем интернете.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  })());
  else e.respondWith(caches.open(id).then(c=>c.match(r)).then(x=>x||fetch(r)));
};
