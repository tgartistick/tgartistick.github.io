/* ============================================================
   artistick — переходник
   ============================================================ */
(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const html = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- localStorage без падений ---------- */
  const store = {
    get(k, fb) {
      try { const v = localStorage.getItem(k); return v === null ? fb : v; }
      catch (e) { return fb; }
    },
    set(k, v) {
      try { localStorage.setItem(k, v); } catch (e) {}
    }
  };

  /* ---------- тост ---------- */
  const TOAST = $('#toast');
  let toastTimer = null;
  function toast(msg, ms = 2800) {
    if (!TOAST) return;
    TOAST.textContent = msg;
    TOAST.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => TOAST.classList.remove('show'), ms);
  }

  /* ---------- звук ---------- */
  const audio = $('#audio');
  const playBtns = $$('[data-play]');
  const seeks = $$('.js-seek');
  const vols = $$('.js-vol');
  const muteBtns = $$('.js-mute, #soundToggle');
  const soundToggle = $('#soundToggle');
  const pbSub = $('#pbSub');
  const curLabels = $$('.js-time');
  const durLabels = $$('.js-dur');
  const volLabels = $$('.js-vol-label');

  let analyser = null, freqData = null, audioCtx = null;
  let audioStarted = false;
  let userHasGestured = false;
  let unlockArmed = false;
  let audioHintTimer = null;

  function showAudioHint() {
    if (!TOAST) return;
    TOAST.dataset.audioHint = '1';
    TOAST.textContent = 'нажми в любом месте — включится музыка';
    TOAST.classList.add('show');
    clearTimeout(audioHintTimer);
    audioHintTimer = setTimeout(() => {
      TOAST.classList.remove('show');
      TOAST.dataset.audioHint = '';
    }, 7000);
  }

  function hideAudioHint() {
    if (TOAST && TOAST.dataset.audioHint === '1') {
      TOAST.classList.remove('show');
      TOAST.dataset.audioHint = '';
      clearTimeout(audioHintTimer);
    }
  }

  const fmt = (t) => {
    if (!isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return m + ':' + String(s).padStart(2, '0');
  };

  const paintRange = (el) => {
    const min = parseFloat(el.min) || 0;
    const max = parseFloat(el.max) || 100;
    const p = max > min ? ((parseFloat(el.value) - min) / (max - min)) * 100 : 0;
    el.style.setProperty('--p', Math.max(0, Math.min(100, p)).toFixed(2) + '%');
  };

  function syncPlayState() {
    const playing = !audio.paused && !audio.ended;
    body.classList.toggle('is-playing', playing);
    playBtns.forEach((b) => {
      b.classList.toggle('is-playing', playing);
      b.setAttribute('aria-label', playing ? 'Пауза' : 'Играть');
    });
    if (pbSub) {
      pbSub.textContent = playing
        ? 'сейчас играет · на репите'
        : (audioStarted ? 'на паузе · нажми ▶' : 'клик в любом месте включит музыку');
    }
  }

  function syncMuteState() {
    const muted = audio.muted || audio.volume === 0;
    muteBtns.forEach((b) => b.classList.toggle('is-muted', muted));
    if (soundToggle) {
      soundToggle.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук');
      const lbl = soundToggle.querySelector('.sound-label');
      if (lbl) lbl.textContent = muted ? 'звук: выкл' : 'звук: вкл';
    }
  }

  function syncTime() {
    const dur = isFinite(audio.duration) ? audio.duration : 0;
    const cur = audio.currentTime || 0;
    const frac = dur ? Math.max(0, Math.min(1, cur / dur)) : 0;
    seeks.forEach((s) => { s.value = Math.round(frac * 1000); paintRange(s); });
    curLabels.forEach((el) => { el.textContent = fmt(cur); });
    durLabels.forEach((el) => { el.textContent = fmt(dur); });
  }

  function syncVolume() {
    const v = Math.round((audio.volume || 0) * 100);
    vols.forEach((el) => { el.value = v; paintRange(el); });
    volLabels.forEach((el) => { el.textContent = v + '%'; });
    syncMuteState();
  }

  function togglePlay() {
    if (audio.paused || audio.ended) {
      startAudio();
    } else {
      audio.pause();
    }
  }

  /* автозапуск без кнопки «войти»: пробуем сразу, а если браузер запретил —
     трек стартует сам при первом клике / тапе / нажатии клавиши */
  function onFirstGesture(e) {
    userHasGestured = true;
    const t = e.target;
    if (t && t.closest && t.closest('[data-play]')) return; // кнопки play запускают сами
    if (!audio.paused) return;
    startAudio();
  }

  function armUnlock() {
    if (unlockArmed) return;
    unlockArmed = true;
    ['pointerdown', 'keydown', 'touchstart', 'touchend'].forEach((ev) =>
      window.addEventListener(ev, onFirstGesture, { passive: true })
    );
  }

  function disarmUnlock() {
    if (!unlockArmed) return;
    unlockArmed = false;
    ['pointerdown', 'keydown', 'touchstart', 'touchend'].forEach((ev) =>
      window.removeEventListener(ev, onFirstGesture)
    );
  }

  function startAudio() {
    if (userHasGestured) {
      initAudioGraph();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    }
    const p = audio.play();
    if (p && p.then) {
      p.then(() => {
        audioStarted = true;
        disarmUnlock();
        hideAudioHint();
        syncPlayState();
      }).catch(() => {
        armUnlock();
        showAudioHint();
        syncPlayState();
      });
    } else {
      audioStarted = true;
      disarmUnlock();
    }
  }

  function toggleMute() {
    if (audio.muted || audio.volume === 0) {
      if (audio.volume === 0) audio.volume = 0.6;
      audio.muted = false;
    } else {
      audio.muted = true;
    }
  }

  // стартовые значения
  const savedVol = parseFloat(store.get('artistick-vol', '70'));
  audio.volume = isFinite(savedVol) ? Math.max(0, Math.min(100, savedVol)) / 100 : 0.7;
  audio.muted = store.get('artistick-muted', '0') === '1';
  audio.loop = true;
  ['play', 'pause', 'ended'].forEach((ev) => audio.addEventListener(ev, syncPlayState));
  audio.addEventListener('playing', () => {
    audioStarted = true;
    disarmUnlock();
    hideAudioHint();
    syncPlayState();
  });
  audio.addEventListener('timeupdate', syncTime);
  audio.addEventListener('durationchange', syncTime);
  audio.addEventListener('loadedmetadata', () => { syncTime(); syncPlayState(); });
  audio.addEventListener('volumechange', () => {
    syncVolume();
    store.set('artistick-vol', Math.round(audio.volume * 100));
    store.set('artistick-muted', audio.muted ? '1' : '0');
  });

  playBtns.forEach((btn) => btn.addEventListener('click', togglePlay));
  muteBtns.forEach((btn) => btn.addEventListener('click', toggleMute));

  seeks.forEach((s) => {
    s.addEventListener('input', () => {
      const dur = isFinite(audio.duration) ? audio.duration : 0;
      if (dur) audio.currentTime = (parseFloat(s.value) / 1000) * dur;
      paintRange(s);
      syncTime();
    });
  });

  vols.forEach((v) => {
    v.addEventListener('input', () => {
      const val = Math.max(0, Math.min(100, parseFloat(v.value) || 0));
      audio.volume = val / 100;
      if (val > 0 && audio.muted) audio.muted = false;
      paintRange(v);
    });
  });

  const restartBtn = $('.js-restart');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      audio.currentTime = 0;
      if (audio.paused) {
        const p = audio.play();
        if (p && p.catch) p.catch(() => {});
      }
      syncTime();
    });
  }

  syncVolume();
  seeks.forEach(paintRange);
  syncPlayState();

  /* ---------- граф для визуализатора ---------- */
  function initAudioGraph() {
    if (audioCtx || audio._graphTried) return;
    audio._graphTried = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const source = ctx.createMediaElementSource(audio);
      const an = ctx.createAnalyser();
      an.fftSize = 128;
      an.smoothingTimeConstant = 0.82;
      source.connect(an);
      an.connect(ctx.destination);
      audioCtx = ctx;
      analyser = an;
      freqData = new Uint8Array(an.frequencyBinCount);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (err) {
      analyser = null;
      freqData = null;
      audioCtx = null;
    }
  }

  /* ---------- визуализатор ---------- */
  const viz = $('#viz');
  const vctx = viz ? viz.getContext('2d') : null;
  let vizW = 0, vizH = 0;
  const BAR_COUNT = 44;
  const barVals = new Float32Array(BAR_COUNT);

  function sizeViz() {
    if (!viz || !vctx) return;
    const rect = viz.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    vizW = Math.round(rect.width);
    vizH = Math.round(rect.height);
    viz.width = Math.round(vizW * dpr);
    viz.height = Math.round(vizH * dpr);
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawViz(now) {
    requestAnimationFrame(drawViz);
    if (!viz || !vctx || !vizW) return;
    const playing = !audio.paused && !audio.ended;
    if (playing && analyser && freqData && !reduceMotion) analyser.getByteFrequencyData(freqData);

    vctx.clearRect(0, 0, vizW, vizH);
    const gap = Math.max(2, Math.round((vizW / BAR_COUNT) * 0.36));
    const bw = (vizW - gap * (BAR_COUNT - 1)) / BAR_COUNT;
    const grad = vctx.createLinearGradient(0, vizH, 0, 0);
    grad.addColorStop(0, 'rgba(255,43,43,.95)');
    grad.addColorStop(0.55, 'rgba(241,237,228,.82)');
    grad.addColorStop(1, 'rgba(255,255,255,.95)');
    vctx.fillStyle = grad;

    const t = now / 1000;
    for (let i = 0; i < BAR_COUNT; i++) {
      let target = 0.07;
      if (playing) {
        if (analyser && freqData && !reduceMotion) {
          const idx = Math.floor(Math.pow(i / BAR_COUNT, 1.3) * 46) + 1;
          target = Math.pow((freqData[idx] || 0) / 255, 1.9);
          target = Math.max(0.07, target);
        } else {
          target = 0.1 + 0.9 * Math.abs(
            Math.sin(t * 2.1 + i * 0.47) * Math.cos(t * 1.27 + i * 0.19)
          ) * (0.55 + 0.45 * Math.abs(Math.sin(t * 0.7 + i)));
        }
      }
      barVals[i] += (target - barVals[i]) * (playing ? 0.24 : 0.12);
      const h = Math.max(2, barVals[i] * vizH);
      const x = i * (bw + gap);
      const y = vizH - h;
      const r = Math.min(bw / 2, 2);
      vctx.beginPath();
      if (vctx.roundRect) vctx.roundRect(x, y, bw, h, r);
      else vctx.rect(x, y, bw, h);
      vctx.fill();
    }
  }

  if (viz && vctx) {
    sizeViz();
    window.addEventListener('resize', sizeViz);
    if ('ResizeObserver' in window) {
      try { new ResizeObserver(sizeViz).observe(viz); } catch (e) {}
    }
    requestAnimationFrame(drawViz);
  }

  /* ---------- появление блоков ---------- */
  const revealEls = $$('.reveal');
  let revealStarted = false;
  function startReveal() {
    if (revealStarted) return;
    revealStarted = true;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in-view');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- запуск при открытии страницы ---------- */
  const visitCounter = $('#visitCounter');
  const prevVisits = parseInt(store.get('artistick-visits', '0'), 10) || 0;
  const visits = prevVisits + 1;
  store.set('artistick-visits', String(visits));
  if (visitCounter) visitCounter.textContent = String(visits).padStart(6, '0');

  startReveal();

  // пробуем запустить музыку сразу; если браузер запретил автоплей —
  // трек стартует сам при первом взаимодействии со страницей
  startAudio();

  /* ---------- глаза ведут в комнату ---------- */
  const eyesLinks = $$('.js-eyes');
  let eyeLeaving = false;
  eyesLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = link.getAttribute('href');
      if (!href || eyeLeaving) return;
      e.preventDefault();
      eyeLeaving = true;
      body.classList.add('eye-on');
      setTimeout(() => { window.location.href = href; }, reduceMotion ? 40 : 460);
    });
  });

  /* ---------- клавиатура ---------- */
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const tag = (t && t.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const inInteractive = !!(t && t.closest && t.closest('button, a'));
    if (e.code === 'Space' && !inInteractive) { e.preventDefault(); togglePlay(); }
    else if (e.code === 'KeyM') { toggleMute(); }
  });

  /* ---------- шапка при скролле ---------- */
  const head = $('#siteHead');
  if (head) {
    const onScroll = () => head.classList.toggle('is-scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- статус ---------- */
  /* статусы без ларпа */
  const statuses = [
    'онлайн',
    'не трогаю людей',
    'на связи',
    'в наушниках',
    'нормально',
    'людей в восторге: 0'
  ];
  const statusChip = $('#statusChip');
  const statusValue = $('#statusValue');
  let statusIdx = 0;
  if (statusChip && statusValue) {
    statusChip.addEventListener('click', () => {
      statusIdx = (statusIdx + 1) % statuses.length;
      statusValue.classList.remove('is-swap');
      void statusValue.offsetWidth;
      statusValue.textContent = statuses[statusIdx];
      statusValue.classList.add('is-swap');
    });
  }

  /* ---------- курсор ---------- */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !reduceMotion) {
    const ring = $('#cursor');
    const dot = $('#cursorDot');
    if (ring && dot) {
      html.classList.add('has-cursor');
      ring.style.opacity = '0';
      dot.style.opacity = '0';
      let mx = window.innerWidth / 2, my = window.innerHeight / 2;
      let rx = mx, ry = my, shown = false;

      window.addEventListener('mousemove', (e) => {
        mx = e.clientX; my = e.clientY;
        if (!shown) { shown = true; ring.style.opacity = '1'; dot.style.opacity = '1'; }
        dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      }, { passive: true });

      const hoverSel = 'a, button, input, label, .status-chip, .polaroid, .hero-float, .hero-eyes';
      window.addEventListener('mouseover', (e) => {
        const t = e.target;
        ring.classList.toggle('is-hover', !!(t && t.closest && t.closest(hoverSel)));
      }, { passive: true });

      (function loop() {
        rx += (mx - rx) * 0.18;
        ry += (my - ry) * 0.18;
        ring.style.transform = 'translate(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px)';
        requestAnimationFrame(loop);
      })();
    }
  }

  /* ---------- пепел / пыль ---------- */
  const ash = $('#ash');
  if (ash && !reduceMotion) {
    const actx = ash.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0, parts = [];

    const spawn = (initial) => ({
      x: Math.random() * W,
      y: initial ? Math.random() * H : H + 12,
      r: 0.5 + Math.random() * 1.5,
      vx: -(0.04 + Math.random() * 0.2),
      vy: -(0.07 + Math.random() * 0.28),
      a: 0.06 + Math.random() * 0.2,
      ph: Math.random() * Math.PI * 2,
      sp: 0.4 + Math.random() * 1.2
    });

    function resizeAsh() {
      W = window.innerWidth; H = window.innerHeight;
      ash.width = Math.round(W * dpr);
      ash.height = Math.round(H * dpr);
      actx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(18, Math.min(52, Math.round(W / 27)));
      parts = Array.from({ length: count }, () => spawn(true));
    }

    function ashLoop(t) {
      requestAnimationFrame(ashLoop);
      actx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.x += p.vx + Math.sin((t / 1400) * p.sp + p.ph) * 0.12;
        p.y += p.vy;
        if (p.y < -14 || p.x < -14) {
          Object.assign(p, spawn(false));
          p.x = Math.random() * (W + 40);
        }
        const alpha = p.a * (0.6 + 0.4 * Math.sin((t / 600) * p.sp + p.ph));
        actx.beginPath();
        actx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        actx.fillStyle = 'rgba(241,237,228,' + Math.max(0.02, alpha).toFixed(3) + ')';
        actx.fill();
      }
    }

    resizeAsh();
    requestAnimationFrame(ashLoop);
    let rz = null;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(resizeAsh, 150);
    });
  }
})();
