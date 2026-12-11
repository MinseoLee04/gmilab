/* ───────── ALBUM (Game mode): 걸어 다니는 3D 복도 ─────────
   둥근 복도 양쪽 벽에 앨범 사진이 액자로 걸려 있습니다.
   · 스크롤하거나 끌면 복도를 따라 걷습니다 (← → 키, 왼쪽 화살표 버튼도 됩니다)
   · 사진을 누르면 그 앞으로 다가가고, 한 번 더 누르면 그 행사의 사진 모음이 열립니다
   · LIST 를 누르면 모든 행사를 카드로 봅니다
   사진과 글은 data.js 의 album 에서 그대로 가져옵니다. 벽에는 photos/album-thumbs 의 작은 사진을 걸고,
   가까이 다가갈 때만 원본을 불러옵니다 (작은 사진이 없으면 원본을 그대로 씁니다).
   3D 는 three.js 를 씁니다. 앨범에 들어올 때만 내려받습니다. */
window.albumHall = (() => {
  'use strict';

  const DATA = window.GMILAB;
  const THREE_URL = 'three'; // index.html 의 importmap 이 실제 주소를 정합니다
  const TAU = Math.PI * 2;

  // 복도 크기 (미터). 고리 모양이고, 가운데가 원점입니다
  const R = 18;        // 바깥벽 반지름
  const RIN = 12.2;    // 안쪽 기둥 반지름
  const WALL_H = 6.2;  // 벽 높이
  const PY = 1.95;     // 액자 가운데 높이
  const N_OUT = 36;    // 바깥벽 액자 수
  const N_IN = 24;     // 안쪽 벽 액자 수
  const STEP = TAU / N_OUT;

  // Game mode 색 (style.css 의 3번 팔레트와 같은 계열)
  const C = {
    fog: '#1B1F31',
    frame: '#DAA464',
    text: '#F7F2DE',
    blank: '#2F3450',
    outer: [[0, '#131625'], [0.2, '#242944'], [0.6, '#242944'], [0.86, '#1E2239'], [1, '#11131F']],
    inner: [[0, '#151828'], [0.3, '#282D4A'], [0.8, '#242944'], [1, '#131625']],
    floor: [[0, '#10121D'], [0.55, '#1A1D2F'], [1, '#131625']],
    ceiling: '#171A2A',
  };

  const smallMQ = window.matchMedia('(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)');
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad2 = (n) => String(n).padStart(2, '0');
  const thumbOf = (src) => src.replace('photos/album/', 'photos/album-thumbs/').replace(/\.\w+$/, '.jpg');

  const EVENTS = DATA.album
    .flatMap((y) => y.events.map((ev) => ({ ev, year: String(y.year), photos: ev.photos || [] })))
    .filter((e) => e.photos.length);
  const ASPECT = new Map(); // 사진 주소 → 가로÷세로

  const cubic = (t) => 1 - (1 - t) ** 3;
  // 다가갈 때: 이동이 먼저 끝나고, 고개 돌리기는 조금 늦게 따라옵니다
  const EASE_FOCUS = { th: (t) => 1 - (1 - t) ** 4, yaw: (t) => 1 - (1 - t) ** 2, r: cubic, y: cubic, pitch: cubic };
  const expo = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
  const EASE_INTRO = { th: expo, yaw: expo, r: expo, y: expo, pitch: expo };

  let st = null; // 지금 열려 있는 복도 (없으면 null)

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // 작은 사진을 먼저 쓰고, 없으면 원본으로 바꿉니다
  function thumbImg(src) {
    const img = el('img');
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', () => { img.src = src; }, { once: true });
    img.src = thumbOf(src);
    return img;
  }

  /* ───────── 벽에 걸 사진 고르기 ───────── */
  // 액자 자리를 "걸어가는 순서"대로 줄 세웁니다 (앞으로 걸으면 각도가 줄어듭니다)
  function makeSlots() {
    const slots = [];
    for (let s = 0; s < N_OUT; s++) slots.push({ a: s * STEP, outer: true });
    for (let k = 0; k < N_IN; k++) slots.push({ a: (k + 0.5) * (TAU / N_IN), outer: false });
    const order = (a) => ((-a % TAU) + TAU) % TAU;
    return slots.sort((p, q) => order(p.a) - order(q.a));
  }
  // 자리 수(60)만큼 사진을 고릅니다. 모자라면 처음부터 다시 걸고, 넘치면 행사마다 고르게 덜어 냅니다
  function wallPhotos(n) {
    const all = [];
    EVENTS.forEach((e, ei) => e.photos.forEach((src, k) => all.push({ ei, k, src })));
    if (all.length <= n) return Array.from({ length: n }, (_, i) => all[i % all.length]);
    const picked = [];
    for (let round = 0; picked.length < n; round++) {
      EVENTS.forEach((e, ei) => {
        if (round < e.photos.length && picked.length < n) picked.push({ ei, k: round, src: e.photos[round] });
      });
    }
    return picked.sort((p, q) => p.ei - q.ei || p.k - q.k);
  }

  /* ───────── 화면 뼈대 ───────── */
  const MARKUP = `
    <div class="hall-gallery"><canvas aria-label="3D photo hall. Use the List button for a plain list of every event."></canvas><div class="hall-veil"></div></div>
    <div class="hall-ui">
      <div class="hall-arrows">
        <button type="button" class="hall-arrow" data-walk="-1" aria-label="Previous photo">←</button>
        <button type="button" class="hall-arrow" data-walk="1" aria-label="Next photo">→</button>
      </div>
      <p class="hall-hint"><span class="m"><span data-hint="0"></span></span><span class="m"><span data-hint="1"></span></span></p>
      <div class="hall-cap">
        <p class="hall-kicker m"><span></span></p>
        <div class="hall-headrow">
          <h1 class="hall-head m"><span></span></h1>
          <button type="button" class="hall-link m"><span></span></button>
        </div>
      </div>
    </div>
    <div class="hall-toggle" role="group" aria-label="View">
      <button type="button" data-view="hall">HALL</button>
      <button type="button" data-view="list">LIST</button>
    </div>
    <div class="hall-pill" aria-hidden="true">OPEN THE PHOTOS</div>
    <section class="hall-list" aria-label="All events" hidden>
      <h2 class="hl-title">GMIL ALBUM — ALL EVENTS</h2>
      <div class="hl-cards"></div>
    </section>
    <section class="hall-page" aria-label="Event photos" hidden>
      <div class="hp-wrap">
        <div class="hp-left">
          <div class="hp-sticky">
            <div class="hp-img"><img alt=""></div>
            <div class="hp-meta">
              <span class="hp-count"></span>
              <span class="hp-btns">
                <button type="button" class="hp-step" data-step="-1" aria-label="Previous photo">←</button>
                <button type="button" class="hp-step" data-step="1" aria-label="Next photo">→</button>
              </span>
            </div>
          </div>
        </div>
        <div class="hp-right">
          <p class="hp-date"></p>
          <h2 class="hp-title"></h2>
          <div class="hp-lines"></div>
          <p class="hp-label">PHOTOS <span></span></p>
          <div class="hp-chips"></div>
          <button type="button" class="hp-back">← BACK TO THE HALL</button>
        </div>
      </div>
      <div class="hp-band">
        <h3 class="hp-band-title">MORE EVENTS</h3>
        <div class="hp-cards"></div>
      </div>
    </section>
    <div class="hall-flyer" aria-hidden="true"></div>`;

  const HINT_WALK = ['Scroll or drag to walk round', 'Click a photo to look closer'];
  const HINT_FOCUS = ['Click the photo to open it', 'Esc or click away to step back'];

  function mount(year) {
    unmount();
    const root = el('div', 'hall');
    root.id = 'hall';
    root.innerHTML = MARKUP;
    document.body.append(root);
    document.body.classList.add('is-locked', 'has-hall');
    const q = (sel) => root.querySelector(sel);
    const ac = new AbortController();
    st = {
      root, ac, sig: { signal: ac.signal },
      gallery: q('.hall-gallery'), canvas: q('canvas'), pill: q('.hall-pill'), flyer: q('.hall-flyer'),
      hint: [...root.querySelectorAll('[data-hint]')], kicker: q('.hall-kicker span'), head: q('.hall-head span'), link: q('.hall-link'),
      toggle: [...root.querySelectorAll('.hall-toggle button')],
      page: q('.hall-page'), list: q('.hall-list'),
      img: q('.hp-img'), bigImg: q('.hp-img img'),
      overlay: null, pageEv: 0, pagePhoto: 0, capEi: -1, capFocus: null,
      startYear: year || null, timers: [],
      ready3d: false, mode: 'walk', focus: -1, glide: null, th: 0, target: 0, pose: null, dirty: 3,
      mouse: null, hit: -1, drag: null, last: performance.now(), raf: 0,
    };
    const me = st;

    root.querySelectorAll('.m').forEach((m, i) => m.style.setProperty('--i', String(i)));
    setHint(false);
    setCaption(0, false);
    setToggle();
    buildList();
    bindUi();
    resize();

    if (!EVENTS.length) { noHall(); return; }
    import(THREE_URL).then((T) => {
      if (st !== me) return;
      try { init3d(T); } catch (err) { console.warn('[album hall] 3D를 쓸 수 없어 목록으로 보여 줍니다.', err); noHall(); }
    }).catch((err) => {
      if (st !== me) return;
      console.warn('[album hall] three.js를 불러오지 못해 목록으로 보여 줍니다.', err);
      noHall();
    });
  }

  // 3D 를 쓸 수 없는 기기에서는 목록만 보여 줍니다
  function noHall() {
    st.root.classList.add('no-3d', 'is-ready');
    st.root.querySelector('.hp-back').textContent = '← ALL EVENTS';
    openList();
  }

  function unmount() {
    if (!st) return;
    const s = st;
    st = null;
    cancelAnimationFrame(s.raf);
    s.timers.forEach(clearTimeout);
    s.ac.abort();
    if (s.scene) {
      s.scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
    if (s.renderer) { s.renderer.dispose(); s.renderer.forceContextLoss(); }
    s.root.remove();
    document.body.classList.remove('is-locked', 'has-hall');
  }

  const isSmall = () => smallMQ.matches;
  const isTall = () => isSmall() && st.root.clientWidth < st.root.clientHeight; // 세로로 든 폰
  const walkOffset = () => (isTall() ? 0.14 + 0.9 * STEP : 0.14); // 걷는 위치는 보고 있는 액자보다 이만큼 뒤입니다
  const walkPose = () => (isTall()
    ? { r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
    : { r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 });

  function resize() {
    if (!st) return;
    const header = document.querySelector('.site-header');
    const top = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
    st.root.style.top = `${top}px`;
    const w = st.root.clientWidth;
    const hh = st.root.clientHeight;
    const small = isSmall();
    st.root.classList.toggle('is-small', small);
    st.root.classList.toggle('is-flat', small && w > hh && hh <= 500);
    st.root.style.setProperty('--u', small ? '1px' : `${Math.min(w / 1440, hh / 900).toFixed(4)}px`);
    st.root.style.setProperty('--w', small ? '1px' : `${(w / 1440).toFixed(4)}px`);
    st.root.style.setProperty('--hh', `${hh}px`);
    if (st.renderer) {
      st.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      st.renderer.setSize(w, hh, false);
      st.camera.aspect = w / Math.max(1, hh);
      st.camera.fov = w >= hh ? 56 : 70;
      st.camera.updateProjectionMatrix();
    }
    st.dirty = 3;
  }

  /* ───────── 3D 방 만들기 ───────── */
  function gradientTexture(T, stops) {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([p, col]) => grad.addColorStop(p, col));
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function floorTexture(T) {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(512, 512, 512 * RIN / R, 512, 512, 512);
    C.floor.forEach(([p, col]) => grad.addColorStop(p, col));
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 1024);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  // 액자 위에서 아래로 쏟아지는 따뜻한 조명
  function glowTexture(T) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const g = c.getContext('2d');
    g.save();
    g.translate(128, 186);
    g.scale(1, 1.3);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255,200,128,0.95)');
    grad.addColorStop(0.32, 'rgba(255,200,128,0.59)');
    grad.addColorStop(0.66, 'rgba(255,200,128,0.19)');
    grad.addColorStop(1, 'rgba(255,200,128,0)');
    g.fillStyle = grad;
    g.fillRect(-128, -400, 256, 800);
    g.restore();
    // 빛이 액자 옆이나 아래를 두르지 않게, 아래로 갈수록 지웁니다
    g.globalCompositeOperation = 'destination-in';
    const mask = g.createLinearGradient(0, 0, 0, 512);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.4, 'rgba(0,0,0,1)');
    mask.addColorStop(0.7, 'rgba(0,0,0,0.16)');
    mask.addColorStop(0.9, 'rgba(0,0,0,0)');
    g.fillStyle = mask;
    g.fillRect(0, 0, 256, 512);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function shadowTexture(T) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0,0,0,0.5)');
    grad.addColorStop(0.25, 'rgba(0,0,0,0.5)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  // 액자 아래 이름표: 행사 이름(두 줄까지)과 날짜
  function labelTexture(T, e) {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 260;
    const g = c.getContext('2d');
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-text').trim() || 'sans-serif';
    g.fillStyle = C.text;
    g.font = `600 46px ${font}`;
    const words = e.ev.title.split(' ');
    const lines = [''];
    words.forEach((w) => {
      const tryLine = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w;
      if (g.measureText(tryLine).width <= 600 || !lines[lines.length - 1]) lines[lines.length - 1] = tryLine;
      else lines.push(w);
    });
    if (lines.length > 2) {
      lines.length = 2;
      while (lines[1].length > 1 && g.measureText(`${lines[1]}…`).width > 600) lines[1] = lines[1].slice(0, -1);
      lines[1] += '…';
    }
    lines.forEach((t, i) => g.fillText(t, 20, 62 + i * 56));
    g.globalAlpha = 0.7;
    g.font = `500 30px ${font}`;
    g.fillText(e.ev.date, 20, 62 + lines.length * 56 + 2);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = st.maxAniso;
    return t;
  }
  // 벽의 곡면을 따라 살짝 휜 판 (빛과 그림자가 벽에 딱 붙도록)
  function bentPlane(T, w, hgt, outer) {
    const geo = new T.PlaneGeometry(w, hgt, 32, 1);
    const p = geo.attributes.position;
    const rr = outer ? R - 0.02 : RIN + 0.02;
    const sign = outer ? 1 : -1;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, sign * (rr - Math.sqrt(rr * rr - x * x)));
    }
    return geo;
  }
  const frameSize = (a) => (a >= 1 ? { w: 1.85, h: 1.85 / a } : { w: 1.83 * a, h: 1.83 });

  // 액자 하나를 (다시) 만듭니다: 조명 → 그림자 → 틀 → 사진 → 이름표
  function buildSlot(slot) {
    const T = st.T;
    const g = slot.group;
    while (g.children.length) {
      const o = g.children.pop();
      o.geometry.dispose();
      if (!o.userData.shared) o.material.dispose();
    }
    const { w, h } = frameSize(slot.aspect);
    slot.size = { w, h };

    const glow = new T.Mesh(bentPlane(T, 1.75 * w, 1.6 * h, slot.outer), st.glowMat);
    glow.position.set(0, PY + 0.276 * h, 0.005);
    const shadow = new T.Mesh(bentPlane(T, 1.25 * w, 1.18 * h, slot.outer), st.shadowMat);
    shadow.position.set(0.05, PY - 0.06, 0.01);
    const frame = new T.Mesh(new T.BoxGeometry(w + 0.07, h + 0.07, 0.06), st.frameMat);
    frame.position.set(0, PY, 0.045);
    slot.printMat = new T.MeshBasicMaterial(slot.tex ? { map: slot.tex } : { color: C.blank });
    const print = new T.Mesh(new T.PlaneGeometry(w, h), slot.printMat);
    print.position.set(0, PY, 0.077);
    print.userData.i = slot.i;
    slot.print = print;
    const label = new T.Mesh(new T.PlaneGeometry(1.2, 1.2 * 260 / 640), st.labelMats[slot.photo.ei]);
    label.position.set(-w / 2 + 0.6, PY - h / 2 - 0.34, 0.02);
    [glow, shadow, frame, label].forEach((o) => { o.userData.shared = true; });
    g.add(glow, shadow, frame, print, label);
    g.updateMatrixWorld(true);
    st.prints[slot.i] = print;
  }

  function init3d(T) {
    const me = st;
    st.T = T;
    const renderer = new T.WebGLRenderer({ canvas: st.canvas, antialias: true });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NoToneMapping;
    st.renderer = renderer;
    st.maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(C.fog, 10, 46);
    st.scene = scene;
    st.camera = new T.PerspectiveCamera(56, 1, 0.05, 100);
    st.ray = new T.Raycaster();

    // 방: 바깥벽 · 안쪽 기둥 · 바닥 · 천장 (조명 없이, 그러데이션 그림으로 음영을 냅니다)
    const outer = new T.Mesh(new T.CylinderGeometry(R, R, WALL_H, 160, 1, true),
      new T.MeshBasicMaterial({ map: gradientTexture(T, C.outer), side: T.BackSide }));
    outer.position.y = WALL_H / 2;
    const pillar = new T.Mesh(new T.CylinderGeometry(RIN, RIN, WALL_H, 120, 1, true),
      new T.MeshBasicMaterial({ map: gradientTexture(T, C.inner) }));
    pillar.position.y = WALL_H / 2;
    const floor = new T.Mesh(new T.CircleGeometry(R, 160), new T.MeshBasicMaterial({ map: floorTexture(T) }));
    floor.rotation.x = -Math.PI / 2;
    const ceiling = new T.Mesh(new T.CircleGeometry(R, 160), new T.MeshBasicMaterial({ color: C.ceiling, side: T.BackSide }));
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = WALL_H;
    scene.add(outer, pillar, floor, ceiling);
    st.pillar = pillar;

    st.glowMat = new T.MeshBasicMaterial({ map: glowTexture(T), transparent: true, depthWrite: false });
    st.shadowMat = new T.MeshBasicMaterial({ map: shadowTexture(T), transparent: true, depthWrite: false });
    st.frameMat = new T.MeshBasicMaterial({ color: C.frame });
    st.labelMats = EVENTS.map((e) => new T.MeshBasicMaterial({ map: labelTexture(T, e), transparent: true, depthWrite: false }));

    // 액자 60개
    const photos = wallPhotos(N_OUT + N_IN);
    st.prints = [];
    st.slots = makeSlots().map((s, i) => {
      const group = new T.Group();
      const rad = s.outer ? R - 0.02 : RIN + 0.02;
      group.position.set(rad * Math.cos(s.a), 0, rad * Math.sin(s.a));
      if (s.outer) group.lookAt(0, 0, 0);
      else group.lookAt(group.position.x * 2, 0, group.position.z * 2);
      scene.add(group);
      const photo = photos[i];
      return { ...s, i, group, photo, aspect: ASPECT.get(photo.src) || 0.75, tex: null, full: false };
    });
    scene.updateMatrixWorld(true);
    st.slots.forEach(buildSlot);

    const loader = new T.TextureLoader();
    st.loadTex = (url) => new Promise((res) => loader.load(url, res, undefined, () => res(null)));
    const loads = st.slots.map((slot) => st.loadTex(thumbOf(slot.photo.src))
      .then((tex) => tex || st.loadTex(slot.photo.src))
      .then((tex) => {
        if (st !== me || !tex) return;
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = st.maxAniso;
        slot.tex = tex;
        slot.aspect = clamp(tex.image.width / tex.image.height, 0.5, 1.8);
        ASPECT.set(slot.photo.src, slot.aspect);
        buildSlot(slot);
        st.dirty = 3;
      }));

    // 글꼴이 준비되면 이름표를 다시 그립니다
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(() => {
      if (st !== me) return;
      st.labelMats.forEach((m, ei) => { m.map.dispose(); m.map = labelTexture(T, EVENTS[ei]); m.needsUpdate = true; });
      st.dirty = 3;
    });

    // 시작 위치: 첫 사진(또는 주소에 붙은 연도의 첫 사진)이 오른쪽 앞에 보이는 곳
    const first = st.startYear ? Math.max(0, st.slots.findIndex((s) => EVENTS[s.photo.ei].year === st.startYear)) : 0;
    st.th = st.target = st.slots[first].a + walkOffset();
    st.pose = { ...walkPose(), th: st.th };
    st.ready3d = true;
    resize();
    st.last = performance.now();
    st.raf = requestAnimationFrame(frame);

    // 사진과 글꼴이 준비되면 들어옵니다 (4초가 지나면 그냥 시작합니다)
    let started = false;
    const start = () => {
      if (started || st !== me) return;
      started = true;
      st.root.classList.add('is-ready');
      const w = { ...walkPose(), th: st.th };
      st.pose = { ...w, th: w.th + 0.16, r: w.r - 0.35 }; // 살짝 뒤에서 한 걸음 들어옵니다
      glide(w, 1400, EASE_INTRO);
    };
    Promise.all([...loads, fonts]).then(start);
    st.timers.push(setTimeout(start, 4000));
  }

  /* ───────── 카메라 ───────── */
  function glide(to, dur, ease, done) {
    st.glide = { from: { ...st.pose }, to, t0: performance.now(), dur: reduce() ? 0 : dur, ease, done };
  }
  function applyCamera() {
    const p = st.pose;
    const cx = Math.cos(p.th);
    const sx = Math.sin(p.th);
    const x = p.r * cx;
    const z = p.r * sx;
    // 진행 방향(접선)과 바깥쪽(법선)을 섞어 바라보는 방향을 정합니다
    const dx = Math.cos(p.yaw) * sx + Math.sin(p.yaw) * cx;
    const dz = Math.cos(p.yaw) * -cx + Math.sin(p.yaw) * sx;
    st.camera.position.set(x, p.y, z);
    st.camera.lookAt(x + dx, p.y + p.pitch, z + dz);
  }
  function nearestSlot(angle) {
    let best = 0;
    let bestD = Infinity;
    st.slots.forEach((s, i) => {
      const d = Math.abs(((s.a - angle) % TAU + TAU + Math.PI) % TAU - Math.PI);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  function frame(now) {
    if (!st || !st.ready3d) return;
    st.raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - st.last) / 1000);
    st.last = now;
    let moving = false;
    if (st.glide) {
      const g = st.glide;
      const t = g.dur ? clamp((now - g.t0) / g.dur, 0, 1) : 1;
      st.pose = {
        th: lerp(g.from.th, g.to.th, g.ease.th(t)),
        r: lerp(g.from.r, g.to.r, g.ease.r(t)),
        yaw: lerp(g.from.yaw, g.to.yaw, g.ease.yaw(t)),
        y: lerp(g.from.y, g.to.y, g.ease.y(t)),
        pitch: lerp(g.from.pitch, g.to.pitch, g.ease.pitch(t)),
      };
      moving = true;
      if (t >= 1) { st.glide = null; if (g.done) g.done(); }
    } else if (st.mode === 'walk') {
      // 입력이 멈춘 뒤에도 0.8초쯤 부드럽게 미끄러집니다
      if (Math.abs(st.target - st.th) > 1e-5) {
        st.th += (st.target - st.th) * (reduce() ? 1 : 1 - Math.exp(-dt / 0.36));
        moving = true;
      }
      st.pose = { ...walkPose(), th: st.th };
    }
    if (st.overlay) return; // 사진 모음이나 목록이 덮고 있으면 그리지 않습니다
    if (!moving && st.dirty <= 0) return;
    if (st.dirty > 0) st.dirty--;
    applyCamera();
    st.renderer.render(st.scene, st.camera);
    hover();
    const i = st.mode === 'focus' ? st.focus : nearestSlot(st.pose.th - walkOffset());
    setCaption(st.slots[i].photo.ei, st.mode === 'focus');
    placePill();
  }

  function focusOn(i) {
    const s = st.slots[i];
    const a = s.a + Math.round((st.pose.th - s.a) / TAU) * TAU; // 가까운 쪽으로 돕니다
    const tall = isTall();
    const dist = tall ? 3.6 : 4.26; // 세로로 든 폰에서는 사진이 작아 보여서 조금 더 다가갑니다
    st.mode = 'focus';
    st.focus = i;
    setHint(true);
    glide({ th: a, r: s.outer ? R - dist : RIN + dist, yaw: s.outer ? Math.PI / 2 : -Math.PI / 2, y: PY - (tall ? 0.85 : 0.52), pitch: 0 }, 950, EASE_FOCUS);
    // 가까이에서는 원본 사진으로 바꿉니다
    if (!s.full && !/\.gif$/i.test(s.photo.src)) {
      s.full = true;
      const me = st;
      st.loadTex(s.photo.src).then((tex) => {
        if (st !== me || !tex) return;
        tex.colorSpace = st.T.SRGBColorSpace;
        tex.anisotropy = st.maxAniso;
        if (s.tex) s.tex.dispose();
        s.tex = tex;
        s.printMat.map = tex;
        s.printMat.needsUpdate = true;
        st.dirty = 3;
      });
    }
  }
  function stepBack() {
    if (st.mode !== 'focus') return;
    st.mode = 'walk';
    st.focus = -1;
    setHint(false);
    st.th = st.target = st.pose.th + walkOffset();
    glide({ ...walkPose(), th: st.th }, 950, EASE_FOCUS);
  }
  function walkBy(d) {
    if (st.mode === 'focus') stepBack();
    st.target += d;
  }
  // 다음(d=+1) · 이전(d=-1) 액자 자리로 딱 맞춰 걷습니다
  function snap(d) {
    if (st.mode === 'focus') stepBack();
    const off = walkOffset();
    st.target = (Math.round((st.target - off) / STEP) - d) * STEP + off;
  }

  /* ───────── 마우스 · 터치 ───────── */
  function pick(clientX, clientY) {
    const r = st.canvas.getBoundingClientRect();
    const v = new st.T.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    st.ray.setFromCamera(v, st.camera);
    const hits = st.ray.intersectObjects([st.pillar, ...st.prints], false);
    return hits.length && hits[0].object !== st.pillar ? hits[0].object.userData.i : -1;
  }
  function hover() {
    if (!st.mouse || st.drag) return;
    st.hit = pick(st.mouse.x, st.mouse.y);
    st.gallery.classList.toggle('is-over-print', st.hit >= 0);
  }
  // 액자가 화면에서 차지하는 네모
  function printRect(i) {
    const s = st.slots[i];
    const v = new st.T.Vector3();
    const r = st.canvas.getBoundingClientRect();
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      v.set(sx * s.size.w / 2, PY + sy * s.size.h / 2, 0.077);
      s.group.localToWorld(v);
      v.project(st.camera);
      const px = r.left + (v.x + 1) / 2 * r.width;
      const py = r.top + (1 - v.y) / 2 * r.height;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    });
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
  }
  function placePill() {
    const touch = isSmall() || window.matchMedia('(hover: none)').matches;
    const on = st.mode === 'focus' && !st.glide && (touch || (st.mouse && st.hit === st.focus));
    st.pill.classList.toggle('is-on', Boolean(on));
    if (!on) return;
    const base = st.root.getBoundingClientRect();
    if (touch) {
      const r = printRect(st.focus);
      st.pill.style.left = `${r.left + r.width / 2 - base.left}px`;
      st.pill.style.top = `${r.top + r.height * 0.55 - base.top}px`;
    } else {
      st.pill.style.left = `${st.mouse.x - base.left}px`;
      st.pill.style.top = `${st.mouse.y - base.top}px`;
    }
  }

  function bindUi() {
    const { root, gallery, sig } = st;

    gallery.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!st.ready3d) return;
      let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (e.deltaMode === 1) d *= 33;
      walkBy(-d * 0.0016); // 아래로 스크롤 = 앞으로
    }, { passive: false, signal: st.ac.signal });

    gallery.addEventListener('pointerdown', (e) => {
      if (!st.ready3d || (e.pointerType === 'mouse' && e.button !== 0)) return;
      st.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: st.target, moved: false };
      try { gallery.setPointerCapture(e.pointerId); } catch (err) { /* 붙잡지 못해도 끌기는 됩니다 */ }
    }, sig);
    gallery.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { st.mouse = { x: e.clientX, y: e.clientY }; st.dirty = Math.max(st.dirty, 1); }
      const d = st.drag;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) > 6) {
        d.moved = true;
        gallery.classList.add('is-drag');
        if (st.mode === 'focus') { stepBack(); d.from = st.target; }
      }
      // 왼쪽으로 끌거나 위로 밀면 앞으로 걷습니다
      if (d.moved) st.target = d.from + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * (isSmall() ? 0.0042 : 0.0022);
    }, sig);
    const up = (e) => {
      const d = st.drag;
      if (!d || d.id !== e.pointerId) return;
      st.drag = null;
      gallery.classList.remove('is-drag');
      if (d.moved || e.type === 'pointercancel') return;
      const i = pick(e.clientX, e.clientY);
      if (i < 0) stepBack();
      else if (st.mode === 'focus' && i === st.focus && !st.glide) openFromWall(i);
      else focusOn(i);
    };
    gallery.addEventListener('pointerup', up, sig);
    gallery.addEventListener('pointercancel', up, sig);
    gallery.addEventListener('pointerleave', () => { st.mouse = null; st.hit = -1; st.dirty = Math.max(st.dirty, 1); }, sig);

    root.querySelectorAll('.hall-arrow').forEach((b) => b.addEventListener('click', () => { if (st.ready3d) snap(Number(b.dataset.walk)); }, sig));
    st.link.addEventListener('click', () => openEvent(Math.max(0, st.capEi), 0, null), sig);
    st.toggle.forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.view === 'list') openList();
      else closeOverlay();
    }, sig));
    root.querySelector('.hp-back').addEventListener('click', () => closeOverlay(), sig);
    root.querySelectorAll('.hp-step').forEach((b) => b.addEventListener('click', () => showPhoto(st.pagePhoto + Number(b.dataset.step)), sig));

    document.addEventListener('keydown', (e) => {
      if (!st || (e.target.closest && e.target.closest('.site-header, input, textarea, select'))) return;
      const k = e.key;
      if (st.overlay === 'page') {
        if (k === 'ArrowLeft') { showPhoto(st.pagePhoto - 1); e.preventDefault(); }
        else if (k === 'ArrowRight') { showPhoto(st.pagePhoto + 1); e.preventDefault(); }
        else if (k === 'Escape') closeOverlay();
        return;
      }
      if (st.overlay === 'list') { if (k === 'Escape') closeOverlay(); return; }
      if (!st.ready3d) return;
      if (k === 'ArrowRight' || k === 'ArrowDown') { snap(1); e.preventDefault(); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { snap(-1); e.preventDefault(); }
      else if (k === 'Escape') stepBack();
    }, sig);

    window.addEventListener('resize', resize, sig);
    smallMQ.addEventListener('change', resize, sig);
  }

  /* ───────── 글자 ───────── */
  function setHint(focused) {
    (focused ? HINT_FOCUS : HINT_WALK).forEach((t, i) => { st.hint[i].textContent = t; });
  }
  // 왼쪽 아래 큰 글자: 지금 지나가는 사진의 연도와 행사 이름
  function setCaption(ei, focused) {
    if (focused !== st.capFocus) {
      st.capFocus = focused;
      st.kicker.textContent = focused ? 'YOU ARE LOOKING AT' : 'YOU ARE WALKING PAST';
    }
    if (ei === st.capEi || !EVENTS[ei]) return;
    const e = EVENTS[ei];
    const yearChanged = st.capEi < 0 || EVENTS[st.capEi].year !== e.year;
    st.capEi = ei;
    const linkText = st.link.firstElementChild;
    linkText.textContent = `${e.ev.title} →`;
    st.link.setAttribute('aria-label', `Open the photos of ${e.ev.title}`);
    const swap = (span) => { span.classList.remove('is-swap'); void span.offsetWidth; span.classList.add('is-swap'); };
    if (yearChanged) { st.head.textContent = e.year; if (st.root.classList.contains('is-ready')) swap(st.head); }
    if (st.root.classList.contains('is-ready')) swap(linkText);
  }
  function setToggle() {
    st.toggle.forEach((b) => {
      const on = b.dataset.view === 'list' ? st.overlay === 'list' : !st.overlay;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    st.root.classList.toggle('is-over', Boolean(st.overlay));
  }

  /* ───────── 행사 카드 (목록 · 사진 모음 아래) ───────── */
  function card(ei) {
    const e = EVENTS[ei];
    const b = el('button', 'hall-card');
    b.type = 'button';
    const pic = el('span', 'hc-img');
    pic.append(thumbImg(e.photos[0]));
    b.append(pic, el('span', 'hc-title', e.ev.title), el('span', 'hc-date', e.ev.date), el('span', 'hc-count', `${e.photos.length} PHOTOS`));
    b.addEventListener('click', () => {
      st.page.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' });
      openEvent(ei, 0, { rect: pic.getBoundingClientRect(), src: e.photos[0] });
    });
    return b;
  }
  function buildList() {
    st.list.querySelector('.hl-cards').replaceChildren(...EVENTS.map((_, ei) => card(ei)));
  }
  function showOverlay(which) {
    const node = which === 'page' ? st.page : st.list;
    const other = which === 'page' ? st.list : st.page;
    st.overlay = which;
    setToggle();
    node.hidden = false;
    void node.offsetWidth;
    node.classList.add('is-on');
    other.classList.remove('is-on');
    st.timers.push(setTimeout(() => { if (st && st.overlay === which) other.hidden = true; }, 320));
  }
  function openList() {
    if (st.overlay === 'list') return;
    st.list.scrollTop = 0;
    showOverlay('list');
  }

  /* ───────── 사진 모음 (액자를 한 번 더 누르면 열립니다) ───────── */
  function openFromWall(i) {
    const s = st.slots[i];
    openEvent(s.photo.ei, s.photo.k, { rect: printRect(i), src: s.photo.src });
  }
  function openEvent(ei, k, from) {
    const e = EVENTS[ei];
    const page = st.page;
    st.pageEv = ei;
    page.querySelector('.hp-date').textContent = e.ev.date;
    page.querySelector('.hp-title').textContent = e.ev.title;
    page.querySelector('.hp-lines').replaceChildren(...(e.ev.lines || []).map((t) => el('p', '', t)));
    st.chips = e.photos.map((src, n) => {
      const b = el('button', 'hp-chip');
      b.type = 'button';
      b.setAttribute('aria-label', `Photo ${n + 1}`);
      b.append(thumbImg(src));
      b.addEventListener('click', () => showPhoto(n));
      return b;
    });
    page.querySelector('.hp-chips').replaceChildren(...st.chips);
    page.querySelectorAll('.hp-step').forEach((b) => { b.hidden = e.photos.length < 2; });
    // 아래 띠: 이 행사 다음의 행사들
    const more = [];
    for (let n = 1; n < EVENTS.length && more.length < 4; n++) more.push((ei + n) % EVENTS.length);
    page.querySelector('.hp-cards').replaceChildren(...more.map(card));
    page.querySelector('.hp-band').hidden = !more.length;

    page.classList.remove('is-in');
    st.img.classList.remove('is-landed');
    if (st.overlay !== 'page') page.scrollTop = 0;
    showOverlay('page');
    showPhoto(k);
    const land = () => { if (st) st.img.classList.add('is-landed'); };
    if (from && !reduce()) fly(from, land); else land();
    // 글과 버튼은 사진이 자리를 잡은 뒤에 나타납니다
    st.timers.push(setTimeout(() => { if (st && st.overlay === 'page' && st.pageEv === ei) page.classList.add('is-in'); }, reduce() ? 0 : 1000));
  }
  function showPhoto(k) {
    const e = EVENTS[st.pageEv];
    const n = e.photos.length;
    st.pagePhoto = ((k % n) + n) % n;
    const src = e.photos[st.pagePhoto];
    const big = st.bigImg;
    st.img.style.setProperty('--a', String(ASPECT.get(src) || 0.75));
    st.img.style.backgroundImage = `url("${encodeURI(thumbOf(src))}")`;
    big.classList.remove('is-loaded');
    big.onload = () => {
      if (big.getAttribute('src') !== src) return;
      const a = clamp(big.naturalWidth / big.naturalHeight, 0.5, 1.8);
      ASPECT.set(src, a);
      st.img.style.setProperty('--a', String(a));
      big.classList.add('is-loaded');
    };
    big.alt = `${e.ev.title}, photo ${st.pagePhoto + 1} of ${n}`;
    big.setAttribute('src', src);
    const count = `${pad2(st.pagePhoto + 1)} / ${pad2(n)}`;
    st.page.querySelector('.hp-count').textContent = count;
    st.page.querySelector('.hp-label span').textContent = count;
    st.chips.forEach((b, i) => b.classList.toggle('on', i === st.pagePhoto));
  }
  // 누른 사진이 사진 모음의 큰 사진 자리로 날아갑니다
  function fly(from, done) {
    const to = st.img.getBoundingClientRect();
    const f = st.flyer;
    if (!to.width || !from.rect.width) { done(); return; }
    f.style.cssText = `display:block;left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;background-image:url("${encodeURI(thumbOf(from.src))}")`;
    const a = from.rect;
    const anim = f.animate([
      { transform: `translate(${a.left - to.left}px, ${a.top - to.top}px) scale(${a.width / to.width}, ${a.height / to.height})` },
      { transform: 'none' },
    ], { duration: 300, easing: 'cubic-bezier(.25,.75,.25,1)' });
    const end = () => { f.style.display = 'none'; done(); };
    anim.onfinish = end;
    anim.oncancel = end;
  }

  // 복도로 돌아갑니다. 사진 모음에서 돌아오면 마지막으로 본 사진 앞에 섭니다
  function closeOverlay() {
    if (!st.overlay) return;
    if (!st.ready3d) { if (st.overlay === 'page') openList(); return; } // 3D 가 없으면 목록이 바닥 화면입니다
    const was = st.overlay;
    st.overlay = null;
    setToggle();
    [st.page, st.list].forEach((node) => {
      node.classList.remove('is-on');
      st.timers.push(setTimeout(() => { if (st && !st.overlay) node.hidden = true; }, 320));
    });
    st.dirty = 3;
    if (was !== 'page') return;
    let i = st.slots.findIndex((s) => s.photo.ei === st.pageEv && s.photo.k === st.pagePhoto);
    if (i < 0) i = st.slots.findIndex((s) => s.photo.ei === st.pageEv);
    if (i < 0) return;
    const s = st.slots[i];
    const a = s.a + Math.round((st.pose.th - s.a) / TAU) * TAU;
    st.glide = null;
    st.mode = 'walk';
    st.th = st.target = a + walkOffset();
    st.pose = { ...walkPose(), th: st.th };
    focusOn(i);
  }

  // 주소가 #/album/2026 이면 그 해의 첫 사진 앞으로 걸어갑니다
  function goYear(year) {
    const y = String(year);
    if (!EVENTS.some((e) => e.year === y)) return false;
    if (!st) return true;
    if (!st.ready3d) { st.startYear = y; return true; }
    const i = st.slots.findIndex((s) => EVENTS[s.photo.ei].year === y);
    if (i < 0) return true;
    if (st.overlay) { st.overlay = null; setToggle(); [st.page, st.list].forEach((n) => { n.classList.remove('is-on'); n.hidden = true; }); st.dirty = 3; }
    if (st.mode === 'focus') stepBack();
    const a = st.slots[i].a + walkOffset();
    st.target = a + Math.round((st.target - a) / TAU) * TAU;
    return true;
  }

  return { mount, unmount, goYear, isOpen: () => Boolean(st) };
})();
