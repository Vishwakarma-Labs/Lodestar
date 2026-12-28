// Lets Lodestar open without internet. Always tries the newest version first
// and falls back to the saved copy. It stores app files only, never planner data.
const CACHE="lodestar-app";
const FILES=["Lodestar.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png"];
self.addEventListener("install",e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"no-cache"}))))); });
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url), base=new URL("./",self.location).href, name=(u.origin+u.pathname).slice(base.length);
  if(e.request.method!=="GET" || !u.href.startsWith(base) || !FILES.includes(name)) return; // GitHub sync traffic is never touched
  const key=base+name;
  const net=fetch(key,{cache:"no-cache"}).then(async r=>{ if(r.ok) await (await caches.open(CACHE)).put(key,r.clone()); return r; });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const saved=await (await caches.open(CACHE)).match(key);
    if(!saved) return net;
    const late=new Promise(r=>setTimeout(()=>r(saved),4000));
    return Promise.race([net.then(r=>r.ok?r:saved).catch(()=>saved),late]);
  })());
});
