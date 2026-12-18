/* عدستي Adasti — BODA theme-aware service worker */
var CACHE = 'adasti-v14';
var SHELL = [
 './','./index.html','./about.html','./privacy.html','./contact.html',
 './offline.html','./manifest.webmanifest','./icon.svg','./icon-maskable.svg','./theme.css'
];
function themed(res){
 if(!res || !res.ok) return res;
 var type=res.headers.get('content-type')||'';
 if(type.indexOf('text/html')===-1) return res;
 return res.clone().text().then(function(html){
  if(html.indexOf('theme.css')===-1){
   html=html.replace('</head>','<link rel="stylesheet" href="./theme.css?v=1"></head>');
  }
  var headers=new Headers(res.headers);
  headers.delete('content-length');headers.delete('content-encoding');
  return new Response(html,{status:res.status,statusText:res.statusText,headers:headers});
 });
}
self.addEventListener('install',function(event){
 event.waitUntil(caches.open(CACHE).then(function(cache){return cache.addAll(SHELL);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(event){
 event.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.map(function(key){if(key!==CACHE)return caches.delete(key);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(event){
 var req=event.request;if(req.method!=='GET')return;
 var url=new URL(req.url);if(url.origin!==self.location.origin)return;
 if(req.mode==='navigate'){
  event.respondWith(fetch(req).then(function(res){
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
 event.respondWith(caches.match(req).then(function(hit){
  if(hit)return hit;
  return fetch(req).then(function(res){
   if(res&&res.status===200){var copy=res.clone();caches.open(CACHE).then(function(cache){cache.put(req,copy);});}
   return res;
  });
 }));
});
