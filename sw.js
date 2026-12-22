/* 맨몸코치 — 오프라인 캐시. 배포할 때마다 VERSION을 올린다.
   앱 파일: 네트워크 먼저(새 버전 반영), 안 되면 캐시.
   음성·사진(voice/, img/): 캐시 먼저(한 번 받으면 기기에 두고 쓴다). 음성을 다시 만들면 MEDIA 이름을 바꾼다. */
const VERSION = 'mmc-v4';
const MEDIA = 'mmc-media-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/figure.js', 'js/data.js', 'js/audio.js', 'js/plan.js', 'js/player.js', 'js/photos.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'assets/awake.mp4',
  'voice/injoon/index.json', 'voice/sunhi/index.json', 'img/index.json'
];
self.addEventListener('install', e => {
  // 하나라도 못 받으면 addAll 전체가 실패하므로 파일마다 따로 받는다
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const isMedia = u => /\/(voice|img)\/.+\.(mp3|webp|jpg|png)$/.test(u.pathname);
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.headers.has('range')) return;
  if (isMedia(url)) {
    e.respondWith(caches.open(MEDIA).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
