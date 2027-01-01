/* 鹤职院校园导航 - Service Worker（离线缓存） */
var CACHE = 'hbvtc-campus-nav-v42';
var CORE = [
  './',
  './index.html',
  './manifest.json',
  './campus-map.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

/* 首次安装：预缓存核心文件 */
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

/* 激活：清理旧版本缓存 */
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* 请求：
   - 页面（HTML）：网络优先，失败回退缓存（保证更新后第一次打开即可看到新版）
   - 其余静态资源：缓存优先 + 后台更新（stale-while-revalidate）
   仅处理同源 GET */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  var isDoc = e.request.mode === 'navigate' || /\.html?$/i.test(url.pathname) || url.pathname === '/' ;
  if (isDoc) {
    e.respondWith(
      fetch(e.request).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(e.request, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(e.request).then(function (hit) { return hit || caches.match('./index.html'); });
      })
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(e.request).then(function (hit) {
        var fetching = fetch(e.request).then(function (res) {
          if (res && res.status === 200) { cache.put(e.request, res.clone()); }
          return res;
        }).catch(function () { return hit; });
        return hit || fetching;
      });
    })
  );
});
