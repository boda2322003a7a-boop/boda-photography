/* عدستي Adasti — BODA theme-aware service worker */
var CACHE = 'adasti-v50';
var SHELL = [
 './','./index.html','./about.html','./privacy.html','./contact.html',
 './offline.html','./community.html','./studio.html','./manifest.webmanifest','./icon.svg','./icon-maskable.svg','./theme.css','./transitions.js','./install.js','./ui-polish.css','./ui-polish.js'
];
function themed(res){
 if(!res || !res.ok) return res;
 var type=res.headers.get('content-type')||'';
 if(type.indexOf('text/html')===-1) return res;
 return res.clone().text().then(function(html){
  if(html.indexOf('theme.css')===-1){
   html=html.replace('</head>','<link rel="stylesheet" href="./theme.css?v=11"></head>');
  }
  var headers=new Headers(res.headers);
  headers.delete('content-length');headers.delete('content-encoding');
  return new Response(html,{status:res.status,statusText:res.statusText,headers:headers});
 });
}
self.addEventListener('install',function(event){
 event.waitUntil(caches.open(CACHE).then(function(cache){return cache.addAll(SHELL.map(function(u){return new Request(u,{cache:'reload'});}));}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(event){
 event.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.map(function(key){if(key!==CACHE)return caches.delete(key);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener('message',function(event){if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',function(event){
 var req=event.request;if(req.method!=='GET')return;
 var url=new URL(req.url);if(url.origin!==self.location.origin)return;
 if(req.mode==='navigate'){
  event.respondWith(fetch(req,{cache:'no-store'}).then(function(res){
   if(res&&res.ok){var copy=res.clone();caches.open(CACHE).then(function(cache){cache.put(req,copy);});}
   return themed(res);
  }).catch(function(){
   return caches.match(req,{ignoreSearch:true}).then(function(hit){
    if(hit)return themed(hit);
    return caches.match('./offline.html').then(themed);
   });
  }));
  return;
 }
 var isCode=/\.(?:js|css|html|webmanifest|json)$/.test(url.pathname)||['script','style','worker','manifest'].indexOf(req.destination)!==-1;
 if(isCode){
  event.respondWith(fetch(req,{cache:'no-store'}).then(function(res){
   if(res&&res.status===200){var copy=res.clone();caches.open(CACHE).then(function(cache){cache.put(req,copy);});}
   return res;
  }).catch(function(){return caches.match(req,{ignoreSearch:true});}));
  return;
 }
 event.respondWith(caches.match(req).then(function(hit){
  var net=fetch(req).then(function(res){
   if(res&&res.status===200){var copy=res.clone();caches.open(CACHE).then(function(cache){cache.put(req,copy);});}
   return res;
  }).catch(function(){return hit;});
  return hit||net;
 }));
});

/* Web Push: إشعارات مجتمع عدستي والموقع مقفول */
self.addEventListener('push',function(event){
 var data={};
 try{data=event.data?event.data.json():{};}catch(e){data={body:event.data?event.data.text():''};}
 var title=data.title||'عدستي 📸';
 var options={
  body:data.body||'فيه جديد في مجتمع عدستي',
  icon:'icon.svg',badge:'icon.svg',dir:'rtl',lang:'ar',
  tag:data.tag||'adasti-community',
  data:{url:(data.data&&data.data.url)||data.url||'community.html'}
 };
 event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',function(event){
 event.notification.close();
 var url=(event.notification.data&&event.notification.data.url)||'community.html';
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
  for(var i=0;i<list.length;i++){
   var c=list[i];
   if(c.url.indexOf('community.html')!==-1&&'focus' in c){c.navigate(url);return c.focus();}
  }
  return clients.openWindow(url);
 }));
});
