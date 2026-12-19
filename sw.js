// Local Mind service worker. Change V whenever you want every device to re-save the app files.
const V="localmind-v4",SHELL=["./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./favicon.svg"],OPT=["./web-llm.js"];
const put=async(c,k,r)=>{if(r.redirected)r=new Response(await r.blob(),{status:r.status,headers:r.headers});return c.put(k,r)};
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil((async()=>{
  const c=await caches.open(V);
  await Promise.all(SHELL.map(async u=>{const r=await fetch(u,{cache:"reload"});if(!r.ok)throw new Error(u);await put(c,u,r)}));
  await Promise.all(OPT.map(async u=>{try{const r=await fetch(u);if(r.ok)await put(c,u,r)}catch(e){}}));
})())});
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith("localmind-")&&k!==V)await caches.delete(k);
  await self.clients.claim();
})()));
// Only this site's files (and the engine CDN fallback) go through here. Model files are handled by the app itself.
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||(u.origin!==location.origin&&!/(^|\.)(esm\.run|jsdelivr\.net)$/.test(u.hostname)))return;
  const nav=r.mode==="navigate",key=nav?"./index.html":r,fresh=nav||/\.(html|webmanifest)$/.test(u.pathname);
  e.respondWith((async()=>{
    const c=await caches.open(V),hit=await c.match(key);
    if(hit&&!fresh)return hit;
    const net=fetch(nav?"./index.html":r).then(async res=>{
      if(!(res.ok||res.type==="opaque"))return res;
      if(hit&&nav){const[a,b]=await Promise.all([hit.clone().text(),res.clone().text()]);if(a!==b)(await self.clients.matchAll()).forEach(x=>x.postMessage("UPDATED"))}
      await put(c,key,res.clone());return(await c.match(key))||res;
    }).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return(await net)||new Response("You are offline and this page was not saved yet. Open it once while online.",{status:503});
  })());
});
