const CACHE = 'lamp-v9';            // код і картинки
const MEDIA = 'lamp-media-v1';      // відео та звук: зміни на v2, якщо замінив якийсь файл
const FILES = ['./', './index.html', './manifest.json', './picture.jpg', './bg.jpg',
  './icon-192.png', './icon-512.png', './video.js', './measures.js', './backup.js'];
const MEDIA_FILES = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(n => './video/' + n + '.mp4'),
  ...['2-3-4', '5-6', '7-8', '9-10', '11'].map(n => './music/' + n + '.mp3'),
  ...[0, 1, 2].map(n => './sound/' + n + '.mp3')
];

// завантажує в пам'ять лише те, чого там ще немає
async function saveMedia() {
  const c = await caches.open(MEDIA);
  for (const f of MEDIA_FILES) {
    try {
      if (!(await c.match(f))) await c.add(f);
    } catch (e) { /* не вийшло зараз: збережемо під час відтворення */ }
  }
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(saveMedia));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// відео та звук: спочатку з пам'яті телефону
async function media(request) {
  const c = await caches.open(MEDIA);
  let full = await c.match(request.url);
  if (!full) {
    full = await fetch(request.url);
    if (full.status !== 200) return full;
    await c.put(request.url, full.clone()).catch(() => {});
  }
  // плеєр часто просить лише шматок файлу (Range), віддаємо саме його
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.get('range') || '');
  if (!range) return full;
  const blob = await full.blob();
  const start = Number(range[1]);
  const end = range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1;
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': full.headers.get('Content-Type') || '',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', e => {
  if (/\/(video|music|sound)\//.test(new URL(e.request.url).pathname)) {
    e.respondWith(media(e.request));
    return;
  }
  // решта: спочатку з інтернету, без нього з пам'яті
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r.status === 200) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});
