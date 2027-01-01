const CACHE='fishing-shell-v102';
const root=new URL('./',self.location.href).href;
const assets=['./','./weather-history.js','./voice-edit-75.js','./sand-theme.js','./sand-pages-65.js','./sand-theme.css','./sand-layout-64.css','./sand-stats-66.css','./sea-theme.css','./sea-theme.js','./worth.js','./ages.js','./open-excel.js','./sea.svg','./sea-home.svg','./sand-paper.svg','./sand-chart.svg','./sand-reference.webp','./manifest.webmanifest','./icon-192.png','./icon-512.png','./ichthys-transparent.webp','./nautical-background.png'].map(p=>new URL(p,root).href);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{let cache=await caches.open(CACHE);await cache.addAll(assets.map(a=>new Request(a,{cache:'reload'})));await self.skipWaiting()})());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(let key of await caches.keys())if(key.startsWith('fishing-shell-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 let request=event.request,url=new URL(request.url),base=new URL(root).pathname;
 if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(base))return;
 let name=url.pathname.slice(base.length),isHome=name===''||name==='index.html',isOld=/^app\d+\.html$/.test(name);
 if(request.mode==='navigate'&&(isHome||isOld)){
  event.respondWith((async()=>{
   let cache=await caches.open(CACHE);
   try{
    let response=await fetch(request);
    if(isHome&&response.ok&&response.headers.get('content-type')?.includes('text/html'))await cache.put(root,response.clone());
    return response;
   }catch{return await cache.match(root)||Response.error()}
  })());return;
 }
 let asset=assets.find(a=>a!==root&&new URL(a).pathname===url.pathname);
 if(asset)event.respondWith((async()=>{
  let cache=await caches.open(CACHE);
  if(/\.(js|css)$/.test(url.pathname))try{let r=await fetch(request,{cache:'no-cache'});if(r.ok){await cache.put(asset,r.clone());return r}}catch{}
  return await cache.match(asset)||fetch(request);
 })());
});
