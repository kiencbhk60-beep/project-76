const cache='project76-v1';self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['/','/hero.jpg','/style.css','/fonts.css']))));self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(u.origin!==location.origin||u.pathname.startsWith('/api/')||e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){let copy=r.clone();e.waitUntil(caches.open(cache).then(c=>c.put(e.request,copy)))}return r}).catch(()=>caches.match(e.request)))})
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  let data={};
  try{data=event.data?.json()||{}}catch{}
  event.waitUntil(self.registration.showNotification('PROJECT 76',{body:data.body||'M? hành trình d? xem ti?n d? c?a hai b?n.',tag:data.tag,icon:'/icon192.png'}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/'));
});
