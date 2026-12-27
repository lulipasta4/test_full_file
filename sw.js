const V="hauky-v19",
 SCOPE=self.registration.scope,
 U=p=>new URL(p,SCOPE).href,
 FILES=["./","index.html","manifest.json","css/base.css","css/modules.css","core/rtbar.js","core/app.js","core/modules.js","modules/index.js","modules/counting/counting.js","modules/counting/counting.css","modules/notes/notes.js","modules/notes/notes.css","modules/search/search.js","modules/search/search.css","logo.jpg","icon-192.png","icon-512.png","icon-maskable-512.png",...Array.from({length:30},(_,i)=>"icons/"+String(i+1).padStart(2,"0")+".jpg")];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(U))));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;
 const u=new URL(e.request.url);
 if(u.origin===location.origin&&u.href.startsWith(U("wallpaper/"))){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const c=n.clone();caches.open(V).then(x=>x.put(e.request,c))}return n})));return}
 e.respondWith(fetch(e.request).then(r=>{if(u.origin===location.origin&&r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match(U("index.html")))))});

/* ===== nhắc cuối ngày: dữ liệu chung với app qua IndexedDB ===== */
const idb=(m,k,v)=>new Promise(res=>{try{const q=indexedDB.open("hauky",1);q.onupgradeneeded=()=>q.result.createObjectStore("kv");q.onerror=()=>res(null);
 q.onsuccess=()=>{const db=q.result,tx=db.transaction("kv",m==="get"?"readonly":"readwrite"),st=tx.objectStore("kv"),r=m==="get"?st.get(k):st.put(v,k);tx.oncomplete=()=>{db.close();res(m==="get"?r.result:true)};tx.onerror=()=>res(null)}}catch(e){res(null)}});
const p2=n=>String(n).padStart(2,"0"),iso=d=>d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()),
 created=id=>{const n=parseInt(String(id).slice(0,-4),36);return n>1.5e12&&n<4e12?n:0},
 LAB={jong:"종편",mix:"믹싱",gmix:"가믹싱",dir:"감독 컨펌",ott:"OTT 컨펌",check:"체크",nap:"납품"};
/* chạy khi trình duyệt cho phép nhắc nền (không đảm bảo đúng giờ, tùy Chrome) */
async function eodBg(){const s=await idb("get","snap");if(!s||!s.eod||!/^\d\d:\d\d$/.test(s.eodT||""))return;const n=new Date(),t=iso(n),lim=new Date(t+"T"+s.eodT).getTime();if(n.getTime()<lim)return;
 const sent=(await idb("get","sent"))||{};let ch=false;
 for(const x of s.items){if(x.d!==t||sent[x.id]===t)continue;const c=created(x.id);if(c&&c>lim)continue;
  await self.registration.showNotification("🚨 Còn task chưa hoàn thành",{body:(LAB[x.k]||"")+" · "+x.p+(x.t?" — "+x.t:""),tag:"eod-"+x.id,icon:U("icon-192.png"),badge:U("icon-192.png"),requireInteraction:true,actions:[{action:"done",title:"Đã xong"},{action:"move",title:"Dời"},{action:"snooze",title:"Nhắc lại"}],data:{pid:x.pid,id:x.id}});
  sent[x.id]=t;ch=true}
 if(ch)await idb("set","sent",sent)}
self.addEventListener("periodicsync",e=>{if(e.tag==="eod-check")e.waitUntil(eodBg())});
self.addEventListener("notificationclick",e=>{e.notification.close();const d=e.notification.data||{},a=e.action;
 e.waitUntil((async()=>{const cl=await clients.matchAll({type:"window",includeUncontrolled:true});
  if(d.id&&a==="done"){            /* Đã xong: báo cho app đang mở, hoặc ghi hàng chờ để app áp dụng khi mở lần sau */
   if(cl.length)cl.forEach(c=>c.postMessage({type:"eod",action:"done",pid:d.pid,id:d.id}));
   else{const q=(await idb("get","queue"))||[];q.push({action:"done",pid:d.pid,id:d.id});await idb("set","queue",q)}
   return}
  if(d.id&&a==="snooze"){            /* Nhắc lại: app (đang mở hoặc mở lần sau) sẽ nhắc tiếp sau số phút đã cài */
   const sn=(await idb("get","snap"))||{},min=sn.sn||30,ts=Date.now();
   if(cl.length)cl.forEach(c=>c.postMessage({type:"eod",action:"snooze",pid:d.pid,id:d.id,ts,min}));
   else{const q=(await idb("get","queue"))||[];q.push({action:"snooze",pid:d.pid,id:d.id,ts,min});await idb("set","queue",q)}
   return}
  if(d.id){                         /* Dời (hoặc bấm vào thông báo): mở app ở phần chỉnh sửa của mục đó */
   if(cl.length){try{await cl[0].focus()}catch(x){}cl[0].postMessage({type:"eod",action:"move",pid:d.pid,id:d.id})}
   else await clients.openWindow(SCOPE+"?eod=move&pid="+encodeURIComponent(d.pid)+"&id="+encodeURIComponent(d.id));
   return}
  if(cl.length)return cl[0].focus();return clients.openWindow(SCOPE)})())});
