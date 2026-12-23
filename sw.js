// Pages come from the network first, so a new version shows at once; the cache is only for no signal.
// Assets carry ?v= in their address, so a cached one is never out of date.
const C="workouts.24d0ff61",FILES=["./", "site.css?v=24d0ff61", "data.js?v=24d0ff61", "app.js?v=24d0ff61", "manifest.webmanifest?v=24d0ff61", "icon-180.png?v=24d0ff61", "icon-192.png?v=24d0ff61", "fonts/frank-ruhl-libre-hebrew-wght-normal.woff2", "fonts/frank-ruhl-libre-latin-wght-normal.woff2", "fonts/heebo-hebrew-wght-normal.woff2", "fonts/heebo-latin-wght-normal.woff2"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("workouts.")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin)return;
 if(r.mode==="navigate"){
  const net=fetch(r.url,{cache:"no-cache"}).then(x=>{if(!x.ok)throw 0;return x});
  const slow=new Promise((_,no)=>setTimeout(no,4000));
  e.respondWith(Promise.race([net,slow]).catch(()=>caches.open(C).then(c=>c.match("./")).then(x=>x||net)));return}
 e.respondWith(caches.open(C).then(c=>c.match(r)).then(x=>x||fetch(r)))});
