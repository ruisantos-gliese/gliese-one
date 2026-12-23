/* Gliese One v0.65.0 · abrir sem rede.
   A página vai sempre à rede primeiro (a versão nova entra logo); sem rede, ou ao fim de 4 s
   sem resposta, abre a última que ficou guardada. Dados, fotografias e Supabase não passam por aqui. */
'use strict';
var CACHE = 'gliese-one-pagina', FONTES = 'gliese-one-fontes';
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.add(new Request('./', { cache:'no-cache' })); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(l){ return Promise.all(l.filter(function(k){ return /^gliese-one/.test(k) && k !== CACHE && k !== FONTES; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
function pagina(req, ev){
  var guardada = caches.open(CACHE).then(function(c){ return c.match('./'); });
  var rede = fetch(req.url, { cache:'no-cache', credentials:'same-origin' }).then(function(r){
    if(r.ok && !r.redirected){ var copia = r.clone(); ev.waitUntil(caches.open(CACHE).then(function(c){ return c.put('./', copia); })); }
    return r;
  });
  var espera = new Promise(function(ok){ setTimeout(function(){ guardada.then(function(g){ if(g) ok(g); }); }, 4000); });
  rede.catch(function(){});
  return Promise.race([rede.then(function(r){ return r.ok ? r : guardada.then(function(g){ return g || r; }); }), espera])
    .catch(function(){ return guardada.then(function(g){ return g || Response.error(); }); });
}
self.addEventListener('fetch', function(ev){
  var req = ev.request; if(req.method !== 'GET') return;
  var u = new URL(req.url), base = new URL('./', self.location.href);
  if(req.mode === 'navigate' && u.origin === base.origin && (u.pathname === base.pathname || u.pathname === base.pathname + 'index.html')){ ev.respondWith(pagina(req, ev)); return; }
  if(u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'){
    ev.respondWith(caches.open(FONTES).then(function(c){ return c.match(req).then(function(g){ return g || fetch(req).then(function(r){ if(r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }); }); }));
  }
});
