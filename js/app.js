(function () {
  'use strict';

  const HANZI_RE = /[\u3400-\u9fff]/;
  const HANZI_DATA_BASES = [
    'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1',
    'https://fastly.jsdelivr.net/npm/hanzi-writer-data@2.0.1',
    'https://unpkg.com/hanzi-writer-data@2.0.1',
  ];
  const DICT = window.FLUX_DICT || {};

  const hanziDataCache = new Map();
  const wordGroupCache = new Map();

  const $ = (id) => document.getElementById(id);

  // ---------- 背景粒子 ----------
  const canvas = $('fx-canvas');
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let stars = [];
  let particles = [];
  let convParticles = [];
  let isProcessing = false;
  let activeWriter = null;
  let animTimeout = null;
  let currentReading = '';

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = [];
    for (let i = 0; i < 200; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.5,
        alpha: Math.random(),
        speed: 0.002 + Math.random() * 0.01,
      });
    }
  }

  class Particle {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      const angle = Math.random() * Math.PI * 2;
      const force = Math.random() * 15 + 2;
      this.vx = Math.cos(angle) * force;
      this.vy = Math.sin(angle) * force;
      this.size = Math.random() * 1.2;
      this.alpha = 1;
      this.friction = 0.95;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= this.friction;
      this.vy *= this.friction;
      this.alpha -= 0.01;
    }
  }

  function drawLoop() {
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      s.alpha += s.speed;
      if (s.alpha > 1 || s.alpha < 0) s.speed *= -1;
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, s.alpha * 0.3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    if (particles.length) {
      particles = particles.filter((p) => p.alpha > 0);
      for (const p of particles) {
        p.update();
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, p.alpha)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const p of convParticles) {
      if (p.alpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    requestAnimationFrame(drawLoop);
  }

  // ---------- 数据层 ----------
  function toneLess(s) {
    return s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ü/g, 'v')
      .toLowerCase();
  }

  function getPinyinReadings(char) {
    try {
      const arr = window.pinyinPro.pinyin(char, {
        multiple: true,
        toneType: 'symbol',
        type: 'array',
      });
      if (!Array.isArray(arr)) return [];
      return Array.from(new Set(arr.map((s) => String(s).trim()).filter(Boolean)));
    } catch (err) {
      return [];
    }
  }

  function resolveCharInfo(char) {
    const entry = DICT[char] || null;

    let rad = null;
    try {
      if (window.cnchar && typeof window.cnchar.radical === 'function') {
        const list = window.cnchar.radical(char);
        if (Array.isArray(list) && list[0]) rad = list[0];
      }
    } catch (err) {
      /* 忽略，使用字典兜底 */
    }

    let strokeCount = null;
    try {
      if (window.cnchar && typeof window.cnchar.stroke === 'function') {
        const n = window.cnchar.stroke(char);
        if (typeof n === 'number' && n > 0) strokeCount = n;
      }
    } catch (err) {
      /* 忽略 */
    }
    if (!strokeCount && entry && entry.s) strokeCount = entry.s;

    let readings = entry && Array.isArray(entry.p) && entry.p.length ? entry.p.slice() : [];
    if (!readings.length) readings = getPinyinReadings(char);

    return {
      char,
      readings,
      defs: (entry && entry.d) || {},
      etym: (entry && entry.e) || '',
      radical: (rad && rad.radical) || (entry && entry.r) || '',
      struct: (rad && rad.struct) || '',
      radicalCount: (rad && rad.radicalCount) || null,
      strokes: strokeCount,
    };
  }

  function getWordGroups(char, readings) {
    if (wordGroupCache.has(char)) return wordGroupCache.get(char);
    const groups = {};

    let words = [];
    try {
      if (window.cnchar && typeof window.cnchar.words === 'function') {
        words = window.cnchar.words(char) || [];
      }
    } catch (err) {
      words = [];
    }

    const seen = new Set();
    const filtered = [];
    for (const w of words) {
      if (typeof w !== 'string' || w.length < 2 || w.length > 4) continue;
      if (!w.includes(char) || seen.has(w)) continue;
      seen.add(w);
      filtered.push(w);
    }
    filtered.sort((a, b) => a.length - b.length);

    for (const w of filtered.slice(0, 360)) {
      let pyArr;
      try {
        pyArr = window.pinyinPro.pinyin(w, { toneType: 'symbol', type: 'array' });
      } catch (err) {
        continue;
      }
      if (!Array.isArray(pyArr)) continue;
      const py = pyArr[w.indexOf(char)];
      if (!py) continue;
      const target =
        readings.find((r) => r === py) || readings.find((r) => toneLess(r) === toneLess(py));
      if (!target) continue;
      if (!groups[target]) groups[target] = [];
      if (groups[target].length < 12) groups[target].push(w);
    }

    wordGroupCache.set(char, groups);
    return groups;
  }

  function loadHanziData(char) {
    if (hanziDataCache.has(char)) return hanziDataCache.get(char);
    const promise = (async () => {
      let lastErr = null;
      for (const base of HANZI_DATA_BASES) {
        try {
          const res = await fetch(`${base}/${encodeURIComponent(char)}.json`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          if (!data || !Array.isArray(data.strokes) || !data.strokes.length) {
            throw new Error('invalid stroke data');
          }
          return data;
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr || new Error('no stroke data');
    })();
    hanziDataCache.set(char, promise);
    promise.catch(() => hanziDataCache.delete(char));
    return promise;
  }

  // ---------- 信息面板渲染 ----------
  function makeChip(label, value) {
    const span = document.createElement('span');
    span.className = 'meta-chip';
    span.append(`${label} `);
    const strong = document.createElement('strong');
    strong.textContent = value;
    span.appendChild(strong);
    return span;
  }

  function renderMeta(info) {
    const meta = $('res-meta');
    meta.innerHTML = '';
    if (info.radical) meta.appendChild(makeChip('部首', info.radical));
    if (info.struct) meta.appendChild(makeChip('结构', info.struct));
    if (info.strokes) meta.appendChild(makeChip('笔画', String(info.strokes)));
    if (info.radicalCount) meta.appendChild(makeChip('部首笔画', String(info.radicalCount)));
  }

  function renderPinyinAndTabs(info) {
    const pinyinEl = $('res-pinyin');
    const badge = $('poly-badge');
    const tabs = $('reading-tabs');

    pinyinEl.textContent = currentReading || '--';
    if (info.readings.length > 1) {
      badge.hidden = false;
      badge.textContent = `多音字 · ${info.readings.length} 个读音`;
    } else {
      badge.hidden = true;
      badge.textContent = '';
    }

    tabs.innerHTML = '';
    if (info.readings.length <= 1) return;

    for (const reading of info.readings) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reading-tab' + (reading === currentReading ? ' active' : '');
      btn.textContent = reading;
      btn.addEventListener('click', () => {
        if (currentReading === reading) return;
        currentReading = reading;
        renderPinyinAndTabs(info);
        renderDefinitions(info);
        renderWords(info);
      });
      tabs.appendChild(btn);
    }
  }

  function renderDefinitions(info) {
    const container = $('res-def');
    container.innerHTML = '';

    if (info.etym) {
      const etym = document.createElement('div');
      etym.className = 'etym';
      const label = document.createElement('strong');
      label.textContent = '字源';
      etym.append(label, ` · ${info.etym}`);
      container.appendChild(etym);
    }

    const senses = (info.defs && info.defs[currentReading]) || [];
    if (senses.length) {
      const ol = document.createElement('ol');
      ol.className = 'senses';
      for (const sense of senses) {
        const li = document.createElement('li');
        li.textContent = sense;
        ol.appendChild(li);
      }
      container.appendChild(ol);
    } else {
      const p = document.createElement('p');
      p.className = 'muted';
      if (!info.readings.length) {
        p.textContent = '字库中暂无该字的读音与释义。';
      } else if (info.readings.length > 1) {
        p.textContent = `“${currentReading}”这个读音暂无详细释义。`;
      } else {
        p.textContent = '字库中暂无该字的详细释义。';
      }
      container.appendChild(p);
    }
  }

  function renderWords(info) {
    const section = $('word-section');
    section.innerHTML = '';

    const groups = getWordGroups(info.char, info.readings);
    const words = groups[currentReading] || [];
    if (!words.length) return;

    const label = document.createElement('div');
    label.className = 'section-label';
    label.textContent =
      info.readings.length > 1 ? `组词 · ${currentReading}` : '组词';

    const list = document.createElement('div');
    list.className = 'word-list';
    for (const w of words) {
      const chip = document.createElement('span');
      chip.className = 'word-chip';
      chip.textContent = w;
      list.appendChild(chip);
    }

    section.append(label, list);
  }

  function renderGallery(data) {
    const gallery = $('step-gallery');
    gallery.innerHTML = '';

    if (!data || !Array.isArray(data.strokes) || !data.strokes.length) {
      const empty = document.createElement('div');
      empty.className = 'gallery-empty';
      empty.textContent = '暂无该字的笔顺数据';
      gallery.appendChild(empty);
      return;
    }

    const strokes = data.strokes;
    const fragment = document.createDocumentFragment();

    strokes.forEach((strokePath, index) => {
      const item = document.createElement('div');
      item.className = 'step-item';
      item.title = `第 ${index + 1} 笔`;

      const paths = strokes
        .map((d, k) => {
          const cls = k < index ? 'done' : k === index ? 'current' : 'ghost';
          return `<path d="${d}" class="${cls}"></path>`;
        })
        .join('');

      item.innerHTML =
        `<svg viewBox="0 0 1024 1024" aria-hidden="true">` +
        `<g transform="translate(0, 900) scale(1, -1)">${paths}</g>` +
        `</svg><span class="step-index">${index + 1}</span>`;
      fragment.appendChild(item);
    });

    gallery.appendChild(fragment);
  }

  function renderCharacter(char, hanziData) {
    const target = $('character-target');
    target.innerHTML = '';
    target.style.visibility = 'visible';

    if (!hanziData) {
      const placeholder = document.createElement('div');
      placeholder.className = 'target-placeholder';
      placeholder.textContent = '暂无该字的书写动画数据';
      target.appendChild(placeholder);
      return;
    }

    const size = target.clientWidth || 280;
    const writer = HanziWriter.create(target, char, {
      width: size,
      height: size,
      padding: 15,
      strokeColor: '#fff',
      outlineColor: 'rgba(255,255,255,0.06)',
      delayBetweenStrokes: 300,
      strokeAnimationSpeed: 1.5,
      charDataLoader: (ch, onLoad, onError) => {
        if (ch === char) {
          onLoad(hanziData);
          return;
        }
        loadHanziData(ch).then(onLoad, onError);
      },
    });
    activeWriter = writer;

    const loopAnim = () => {
      if (writer !== activeWriter) return;
      writer.hideCharacter();
      writer.animateCharacter({
        onComplete: () => {
          if (writer !== activeWriter) return;
          animTimeout = setTimeout(loopAnim, 3000);
        },
      });
    };
    loopAnim();
  }

  function renderResults(char, hanziData) {
    const info = resolveCharInfo(char);
    currentReading = info.readings[0] || '';

    renderPinyinAndTabs(info);
    renderMeta(info);
    renderDefinitions(info);
    renderWords(info);
    renderGallery(hanziData);
    renderCharacter(char, hanziData);

    const stage = $('result-stage');
    stage.style.display = 'flex';
    gsap.to(stage, { opacity: 1, duration: 0.6, ease: 'power2.out' });
    gsap.to('#search-fab', {
      autoAlpha: 1,
      scale: 1,
      duration: 0.4,
      ease: 'power2.out',
      visibility: 'visible',
      pointerEvents: 'auto',
    });
  }

  // ---------- 搜索流程 ----------
  function extractHanzi(value) {
    const m = String(value || '').trim().match(HANZI_RE);
    return m ? m[0] : '';
  }

  async function runSearch(inputEl, containerEl) {
    if (isProcessing) return;
    const char = extractHanzi(inputEl.value);
    if (!char) {
      showToast('请输入单个汉字');
      return;
    }
    isProcessing = true;

    if (animTimeout) {
      clearTimeout(animTimeout);
      animTimeout = null;
    }
    activeWriter = null;

    const rect = containerEl.getBoundingClientRect();
    gsap.to(containerEl, {
      opacity: 0,
      scale: 0.9,
      duration: 0.2,
      ease: 'power2.out',
      onComplete: () => {
        containerEl.style.display = 'none';
      },
    });
    gsap.to('#result-stage', { opacity: 0, duration: 0.2, ease: 'power2.out' });

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    for (let i = 0; i < 600; i++) {
      particles.push(new Particle(cx, cy));
    }

    const hanziPromise = loadHanziData(char).catch(() => null);

    convParticles = [];
    const centerX = width / 2;
    const centerY = 200;
    for (let i = 0; i < 300; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.max(width, height);
      convParticles.push({
        x: centerX + Math.cos(a) * d,
        y: centerY + Math.sin(a) * d,
        size: 1.2,
        alpha: 0,
      });
    }

    try {
      await new Promise((resolve) => {
        const tl = gsap.timeline({ onComplete: resolve });
        tl.to(convParticles, { alpha: 1, duration: 0.3 }, 0);
        tl.to(convParticles, {
          x: centerX,
          y: centerY,
          duration: 0.7,
          ease: 'expo.inOut',
          stagger: 0.001,
        }, 0);
        tl.to(convParticles, { alpha: 0, duration: 0.2, delay: 0.6 }, 0);
      });
      convParticles = [];

      const hanziData = await hanziPromise;
      renderResults(char, hanziData);
    } finally {
      isProcessing = false;
    }
  }

  // ---------- 底部搜索栏 ----------
  function toggleMorph(open) {
    const fab = $('search-fab');
    const bar = $('bottom-search-bar');
    if (open) {
      gsap.to(fab, { autoAlpha: 0, scale: 0, duration: 0.2, ease: 'power2.out' });
      bar.style.display = 'flex';
      gsap.fromTo(
        bar,
        { opacity: 0, scale: 0.85, y: 24 },
        { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'power3.out' }
      );
      const input = $('bottom-input');
      input.value = '';
      input.focus();
    } else {
      gsap.to(bar, {
        opacity: 0,
        scale: 0.85,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => {
          bar.style.display = 'none';
          gsap.to(fab, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power2.out' });
        },
      });
    }
  }

  let toastTimeline = null;
  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    if (toastTimeline) toastTimeline.kill();
    toastTimeline = gsap.timeline();
    toastTimeline
      .to(toast, { opacity: 1, y: 10, duration: 0.3, ease: 'power2.out' })
      .to(toast, { opacity: 0, y: 0, duration: 0.3, ease: 'power2.in', delay: 2 });
  }

  function bindInput(input, container) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        runSearch(input, container);
      }
    });
  }

  // ---------- 初始化 ----------
  resize();
  drawLoop();
  window.addEventListener('resize', resize);

  bindInput($('search-input'), $('initial-search-ui'));
  bindInput($('bottom-input'), $('bottom-search-bar'));

  $('search-btn').addEventListener('click', () =>
    runSearch($('search-input'), $('initial-search-ui'))
  );
  $('bottom-search-btn').addEventListener('click', () =>
    runSearch($('bottom-input'), $('bottom-search-bar'))
  );
  $('search-fab').addEventListener('click', () => toggleMorph(true));
  $('close-morph-btn').addEventListener('click', () => toggleMorph(false));

  $('bottom-input').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleMorph(false);
  });
})();
