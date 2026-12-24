/* DAPath 오프라인 — 받아 둔 파일로 앱을 연다.
   dapath-app  : 앱 화면과 기본 문제은행. 앱을 한 번 열면 저절로 채워진다
   dapath-data : 설정 화면에서 골라 받은 자료(index.html 의 「오프라인」이 채우고 지운다)
   dapath-font : 글꼴과 pdf.js. 주소에 판 번호가 있어 바뀌지 않으므로 받아 둔 것을 먼저 쓴다
   화면과 데이터는 늘 인터넷을 먼저 쓴다 — 원고를 고쳐 올리면 다음에 열 때 바로 보여야 한다. 끊겼거나 3초 안에 오지 않을 때만
   받아 둔 것을 쓴다. 여기서 새로 저장하는 것은 앱 화면뿐이고, 나머지는 이미 받아 둔 파일만 새것으로 바꾼다. */
var APP = "dapath-app", DATA = "dapath-data", FONT = "dapath-font";
var ROOT = new URL("./", self.location).href;
var SHELL = ["./", "data/manifest.js", "manifest.webmanifest", "icons/icon-192.png"].map(function(p){ return new URL(p, ROOT).href; });
var FONT_HOST = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
var WAIT = 3000, slowUntil = 0;      /* 한 번 느리거나 끊기면 잠시 동안은 기다리지 않는다 */

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(APP).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k.indexOf("dapath-") === 0 && [APP, DATA, FONT].indexOf(k) < 0; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

/* 받아 둔 곳 — { c: 캐시, r: 응답 } 또는 null */
function find(url){
  return caches.open(APP).then(function(a){ return a.match(url).then(function(r){
    if(r) return { c:a, r:r };
    return caches.open(DATA).then(function(d){ return d.match(url).then(function(r2){ return r2 ? { c:d, r:r2 } : null; }); });
  }); });
}
function netFirst(e, url){
  return find(url).then(function(hit){
    var net = fetch(e.request).then(function(res){
      if(res.ok && hit){ var copy = res.clone(); return hit.c.put(url, copy).catch(function(){}).then(function(){ return res; }); }
      if(res.status >= 500 && hit) return hit.r;
      return res;
    });
    if(!hit) return net;
    e.waitUntil(net.catch(function(){}));
    var saved = function(){ return hit.r.clone(); };
    if(Date.now() < slowUntil) return saved();
    var late = new Promise(function(ok){ setTimeout(function(){ ok(null); }, WAIT); });
    return Promise.race([net, late]).then(function(res){
      if(res) return res;
      slowUntil = Date.now() + 60000; return saved();
    }, function(){ slowUntil = Date.now() + 15000; return saved(); });
  });
}
/* 그림 — 받아 둔 것을 바로 보이고 뒤에서 새것으로 바꾼다 */
function savedFirst(e, url){
  return find(url).then(function(hit){
    if(!hit) return fetch(e.request);
    e.waitUntil(fetch(e.request).then(function(res){ if(res.ok) return hit.c.put(url, res); }).catch(function(){}));
    return hit.r.clone();
  });
}
function fontFirst(req){
  return caches.open(FONT).then(function(c){ return c.match(req.url).then(function(r){
    return r || fetch(req).then(function(res){
      if(res.ok && res.type === "cors") c.put(req.url, res.clone()).catch(function(){});
      return res;
    });
  }); });
}

self.addEventListener("fetch", function(e){
  var req = e.request, url = req.url.split("#")[0];
  if(req.method !== "GET" || req.headers.get("range")) return;
  if(FONT_HOST.test(url)){ if(req.mode === "cors") e.respondWith(fontFirst(req)); return; }
  if(url.indexOf(ROOT) !== 0) return;
  if(req.mode === "navigate"){
    var p = url.slice(ROOT.length).split("?")[0];
    if(p === "" || p === "index.html") e.respondWith(netFirst(e, ROOT));
    return;
  }
  if(/\.(png|jpe?g|gif|webp|svg)$/i.test(url)) e.respondWith(savedFirst(e, url));
  else if(/\.(js|webmanifest)$/i.test(url)) e.respondWith(netFirst(e, url));
});
