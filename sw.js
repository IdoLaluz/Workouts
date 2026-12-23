// Pages come from the network first, so a new version shows at once; the cache is only for no signal.
// Assets carry ?v= in their address, so a cached one is never out of date.
// Figures have a cache of their own: their addresses carry a hash too, so a new version keeps the ones it already has.
const F="workouts.fig",C="workouts.bb903d33",FILES=["./", "site.css?v=bb903d33", "data.js?v=bb903d33", "app.js?v=bb903d33", "manifest.webmanifest?v=bb903d33", "icon-180.png?v=bb903d33", "icon-192.png?v=bb903d33", "fonts/rubik-hebrew-wght-normal.woff2", "fonts/rubik-latin-wght-normal.woff2", "body.webp?h=6d8f67a8", "thumbs.webp?h=1bed6050"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("workouts.")&&n!==C&&n!==F).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin)return;
 if(r.mode==="navigate"){
  const net=fetch(r.url,{cache:"no-cache"}).then(x=>{if(!x.ok)throw 0;return x});
  const slow=new Promise((_,no)=>setTimeout(no,4000));
  e.respondWith(Promise.race([net,slow]).catch(()=>caches.open(C).then(c=>c.match("./")).then(x=>x||net)));return}
 if(u.pathname.includes("/fig/")){e.respondWith(caches.open(F).then(c=>c.match(r).then(x=>x||fetch(r).then(n=>{if(n.ok)c.put(r,n.clone());return n}))));return}
 e.respondWith(caches.open(C).then(c=>c.match(r)).then(x=>x||fetch(r)))});
