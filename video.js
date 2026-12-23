// Ролики на весь екран.
// video/1.mp4 — стартовий; 2.mp4 — 0–99 балів; 3.mp4 — 100–199; ... 11.mp4 — 900–1000.
(function () {
  const old = document.getElementById('pic');
  const setup = old.style.display === 'none';   // перший запуск: ще немає звичок

  // стара картинка лишається в коді, але її не видно
  old.id = 'picOld';
  old.style.display = 'none';

  // кнопка перегляду на екрані звичок (вона тепер і є "pic")
  const btn = document.createElement('button');
  btn.id = 'pic';
  btn.textContent = '▶ Мій прогрес';
  btn.style.cssText = 'margin-top:8px;padding:12px 24px;border-radius:10px;border:1px solid #444;' +
    'background:#1c1c1c;color:#ddd;font-size:16px';
  if (setup) btn.style.display = 'none';
  old.before(btn);

  // чорний екран із відео поверх усього
  const screen = document.createElement('div');
  screen.style.cssText = 'display:none;position:fixed;inset:0;z-index:100;background:#000';

  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'auto';
  video.style.cssText = 'width:100%;height:100%;object-fit:contain';

  const play = document.createElement('button');
  play.textContent = '▶';
  play.style.cssText = 'display:none;position:absolute;inset:0;margin:auto;width:80px;height:80px;' +
    'border-radius:50%;border:none;background:rgba(255,255,255,.2);color:#fff;font-size:32px';

  const banner = document.createElement('div');
  banner.textContent = 'Новий етап!';
  banner.style.cssText = 'display:none;position:absolute;left:0;right:0;top:12%;text-align:center;' +
    'color:#fff;font-size:32px;font-weight:bold;text-shadow:0 2px 8px #000';

  const skip = document.createElement('div');
  skip.textContent = 'торкнись, щоб пропустити';
  skip.style.cssText = 'position:absolute;left:0;right:0;bottom:24px;text-align:center;' +
    'color:#fff;opacity:.5;font-size:13px';

  screen.append(video, banner, play, skip);
  document.body.appendChild(screen);

  let stage = 2;       // номер ролика за поточними балами
  let ready = false;   // стає true після запуску застосунку
  let timer;

  // фонова музика: свій трек для кожної групи етапів
  const music = new Audio();
  music.loop = true;
  music.volume = 0.3;    // тихо, щоб було чути звуки кнопок

  const mute = document.createElement('button');
  mute.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;width:48px;height:48px;' +
    'border-radius:50%;border:1px solid #444;background:#1c1c1c;color:#ddd;font-size:22px';
  if (setup) mute.style.display = 'none';
  document.body.appendChild(mute);

  const isMuted = () => localStorage.getItem('muted') === '1';

  function track() {
    if (stage <= 4) return '2-3-4';
    if (stage <= 6) return '5-6';
    if (stage <= 8) return '7-8';
    if (stage <= 10) return '9-10';
    return '11';
  }

  function updateMusic() {
    mute.textContent = isMuted() ? '🔇' : '🔊';
    // тиша під час відео, у фоні та коли вимкнено кнопкою
    if (setup || isMuted() || document.hidden || screen.style.display !== 'none') {
      music.pause();
      return;
    }
    const src = 'music/' + track() + '.mp3';
    if (music.getAttribute('src') !== src) music.src = src;
    if (music.paused) music.play().catch(() => {});
  }

  mute.onclick = () => {
    localStorage.setItem('muted', isMuted() ? '0' : '1');
    updateMusic();
  };
  // браузер може дозволити звук лише після першого дотику
  document.addEventListener('click', updateMusic);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    updateMusic();
  });

  function tryPlay() {
    play.style.display = 'none';
    // якщо браузер не дозволяє звук без дотику, показуємо кнопку
    video.play().catch(e => { if (e.name === 'NotAllowedError') play.style.display = 'block'; });
  }

  function open(n, isNew) {
    clearTimeout(timer);
    banner.style.display = isNew ? 'block' : 'none';
    if (isNew) timer = setTimeout(() => { banner.style.display = 'none'; }, 3000);
    screen.style.display = 'block';
    video.src = 'video/' + n + '.mp4';
    updateMusic();
    tryPlay();
  }

  function close() {
    video.pause();
    screen.style.display = 'none';
    updateMusic();
  }

  video.onended = close;
  video.onerror = close;          // якщо файл не завантажився, не застрягаємо
  screen.onclick = close;         // дотик пропускає
  play.onclick = e => { e.stopPropagation(); tryPlay(); };

  // ролик етапу + позначка, чи етап відкрито вперше
  function showStage() {
    const best = Number(localStorage.getItem('bestStage')) || 2;
    if (stage > best) localStorage.setItem('bestStage', String(stage));
    open(stage, stage > best);
  }
  btn.onclick = () => open(stage, false);

  // замінюємо стару функцію малювання картинки
  window.render = function (score) {
    stage = Math.min(11, Math.floor(score / 100) + 2);
    document.getElementById('label').textContent =
      'Сума: ' + score + ' / 1000   ·   Середнє: ' + (score / HABITS.length).toFixed(1) + ' / 100';

    // усі 10 за сьогодні відмічені: показуємо ролик один раз на день
    const vals = entries[TODAY] || [];
    const done = HABITS.every((_, i) => vals[i] != null);
    if (ready && done && localStorage.getItem('shown') !== TODAY) {
      localStorage.setItem('shown', TODAY);
      showStage();
    }
    if (ready) updateMusic();
  };

  refresh();
  ready = true;
  if (!setup) open(1, false);
  updateMusic();
})();

// Звуки кнопок: sound/0.mp3 (слиз), 1.mp3 (дерево), 2.mp3 (метал).
(function () {
  const sounds = [0, 1, 2].map(n => new Audio('sound/' + n + '.mp3'));
  // true = спрацювати раніше, ніж список перемалюється після натискання
  document.addEventListener('click', e => {
    const b = e.target.closest('#list .btns button');
    if (!b) return;
    const s = sounds[Number(b.textContent)];
    if (!s) return;
    sounds.forEach(a => { a.pause(); a.currentTime = 0; });
    s.play().catch(() => {});
  }, true);
})();
