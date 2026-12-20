const C="keepsake-preview-v5";const F=["./","./index.html","./app.js","./preview.js","./styles.css","./manifest.webmanifest","./share-target.html","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf("keepsake")===0&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;
 // Only this app's own files. Anything else (link preview services, fonts) goes straight to the network.
 if(new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(m=>m||(e.request.mode==="navigate"?caches.match("./index.html"):undefined))))});
