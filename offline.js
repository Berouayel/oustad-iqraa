'use strict'
const key='oustad-19-core'
const good=r=>r.ok&&!r.redirected&&r.headers.get('content-type')?.includes('text/html')
async function keep(r,c){
 if(!good(r))throw Error('Unexpected response')
 const html=await r.clone().text()
 if(!html.includes('<title>Oustad V')||!html.includes('</html>'))throw Error('Incomplete offline copy')
 await c.put('/',r)
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(key)
 const r=await fetch('/',{cache:'reload',credentials:'omit'})
 await keep(r,c)
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||e.request.mode!=='navigate'||u.origin!==location.origin||!['/','/index.html'].includes(u.pathname))return
 let network=fetch(e.request)
 e.waitUntil(network.then(r=>{if(!good(r))return;let copy=r.clone();return caches.open(key).then(c=>keep(copy,c))}).catch(()=>{}))
 e.respondWith((async()=>{
  const saved=await (await caches.open(key)).match('/')
  try{
   const r=await (saved?Promise.race([network,new Promise(ok=>setTimeout(()=>ok(saved),2800))]):network)
   return good(r)||!saved?r:saved
  }catch(err){if(saved)return saved;throw err}
 })())
})
