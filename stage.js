/* ───────── 홈: 연구 주제마다 크게 나오는 그림 ─────────
   · Formal mode — 3D 모형. sculta(github.com/wrong-nebula/sculta)로 만든 models/*.glb 를 three.js 로 돌려 보여 줍니다.
     모형을 만든 스크립트는 models/*.sculta 에 있습니다 (고쳐서 다시 만들 수 있습니다).
   · Game mode — 스프라이트 스태킹(github.com/danielwh2/sprite-stacking 의 방식).
     작은 복셀(정육면체 점) 모형을 한 층씩 잘라 두고, 아래층부터 1픽셀씩 올려 그리면 도트 그림이 입체로 돌아갑니다.
     모형은 이 파일 아래쪽 STACKS 에 직접 만든 것입니다 (다른 게임의 그림을 쓰지 않습니다).
   어느 주제에 어느 그림이 나오는지는 data.js 의 topics (model, stack) 에서 정합니다.
   끌면 손으로 돌릴 수 있습니다. 3D 를 못 쓰는 기기에서는 원래의 아이콘이 그대로 나옵니다. */
window.topicStage = (() => {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFormal = () => document.documentElement.dataset.mode !== 'game';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  let stage = null;
  let topics = [];
  let c3d = null;    // Formal: 3D 캔버스
  let cStack = null; // Game: 도트 캔버스
  let size = 0;      // 무대 한 변 (px)
  let lastT = 0;
  let mains = [];    // 주제마다 원래 나오던 큰 아이콘 (그림이 준비되면 숨깁니다)

  // 돌림판: 저절로 천천히 돌고, 끌면 손을 따라 돌다가 서서히 원래 속도로 돌아옵니다
  const turn = { yaw: 0.6, vel: 0, drag: null };
  const AUTO = reduce ? 0 : 0.42; // 초당 라디안

  function bindDrag(canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      turn.drag = { id: e.pointerId, x: e.clientX, t: performance.now() };
      turn.vel = 0;
      canvas.classList.add('is-drag');
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 붙잡지 못해도 끌기는 됩니다 */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      const d = turn.drag;
      if (!d || d.id !== e.pointerId) return;
      const now = performance.now();
      const dx = e.clientX - d.x;
      turn.yaw += dx * 0.012;
      turn.vel = clamp(dx * 0.012 / Math.max(0.008, (now - d.t) / 1000), -9, 9);
      d.x = e.clientX;
      d.t = now;
    });
    const up = (e) => {
      if (!turn.drag || turn.drag.id !== e.pointerId) return;
      turn.drag = null;
      canvas.classList.remove('is-drag');
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }

  /* ───────── Formal mode: sculta 3D 모형 ───────── */
  // 모형 안에서 따로 도는 부품 (이름은 .sculta 스크립트의 부품 이름). 숫자는 초당 라디안 — 톱니 수 12:24 에 맞춘 비율입니다
  const PART_SPIN = { optimization: { pinion: 1.5, wheel: -0.75 } };
  const F = { state: 'idle', T: null, renderer: null, scene: null, camera: null, models: [] };

  function prepModel(T, root, key) {
    root.updateMatrixWorld(true);
    // 따로 도는 부품은 제 가운데(축)를 중심으로 돌도록 받침을 끼웁니다
    const spins = [];
    Object.entries(PART_SPIN[key] || {}).forEach(([name, rate]) => {
      const node = root.getObjectByName(name);
      if (!node) return;
      const c = new T.Box3().setFromObject(node).getCenter(new T.Vector3());
      const pivot = new T.Group();
      pivot.position.copy(c);
      node.parent.add(pivot);
      pivot.add(node);
      node.position.sub(c);
      spins.push({ pivot, rate });
    });
    // 크기가 제각각인 모형을 같은 크기로 맞추고 한가운데에 둡니다
    const box = new T.Box3().setFromObject(root);
    const center = box.getCenter(new T.Vector3());
    const radius = box.getSize(new T.Vector3()).length() / 2 || 1;
    root.position.sub(center);
    const fit = new T.Group();
    fit.scale.setScalar(1 / radius);
    fit.add(root);
    const holder = new T.Group();
    holder.add(fit);
    holder.visible = false;
    return { holder, spins };
  }

  async function initFormal() {
    if (F.state !== 'idle') return;
    F.state = 'loading';
    try {
      const [T, gltf, room] = await Promise.all([
        import('three'),
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/environments/RoomEnvironment.js'),
      ]);
      const renderer = new T.WebGLRenderer({ canvas: c3d, antialias: true, alpha: true });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      const scene = new T.Scene();
      // 스튜디오 조명: 금속이 주변을 비추도록 방 모양 환경을 두르고, 윤곽이 살게 빛 하나를 더합니다
      const pmrem = new T.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new room.RoomEnvironment(), 0.04).texture;
      const key = new T.DirectionalLight(0xffffff, 1.4);
      key.position.set(-3, 5, 4);
      scene.add(key);
      const camera = new T.PerspectiveCamera(28, 1, 0.1, 50);
      const elev = 0.44; // 위에서 살짝 내려다봅니다
      const DIST = 4.3;  // 카메라 거리. 줄이면 모형이 커집니다
      camera.position.set(0, Math.sin(elev) * DIST, Math.cos(elev) * DIST);
      camera.lookAt(0, 0, 0);

      const loader = new gltf.GLTFLoader();
      const models = await Promise.all(topics.map((t) => (t.model
        ? loader.loadAsync(`models/${t.model}.glb`).then((g) => prepModel(T, g.scene, t.model), () => null)
        : null)));
      if (!models.some(Boolean)) throw new Error('no models');
      models.forEach((m) => { if (m) scene.add(m.holder); });
      Object.assign(F, { T, renderer, scene, camera, models, state: 'ready' });
      // 모형이 없는 주제는 원래 아이콘을 그대로 둡니다
      models.forEach((m, i) => { if (mains[i]) mains[i].classList.toggle('has-model', Boolean(m)); });
      stage.classList.add('is-live-formal');
      resize();
    } catch (err) {
      F.state = 'failed'; // 3D 를 못 쓰면 원래 아이콘이 그대로 나옵니다
      console.warn('[topic stage] 3D 모형을 불러오지 못해 아이콘으로 보여 줍니다.', err);
    }
  }

  function renderFormal(time, vals) {
    if (F.state === 'idle') initFormal();
    if (F.state !== 'ready') return;
    let any = false;
    F.models.forEach((m, i) => {
      if (!m) return;
      const s = Math.max(vals[i] || 0, 0);
      m.holder.visible = s > 0.002;
      if (!m.holder.visible) return;
      any = true;
      m.holder.scale.setScalar(Math.min(s, 1.25));
      m.holder.rotation.y = turn.yaw - (1 - Math.min(s, 1)) * 1.5; // 나타날 때 빙글 돌며 들어옵니다
      m.holder.position.y = reduce ? 0 : Math.sin(time * 1.7 + i * 1.7) * 0.03 * s;
      m.spins.forEach((p) => { p.pivot.rotation.y = reduce ? 0 : time * p.rate; });
    });
    if (!any && !F.blank) { F.renderer.clear(); F.blank = true; return; }
    if (!any) return;
    F.blank = false;
    F.renderer.render(F.scene, F.camera);
  }

  /* ───────── Game mode: 스프라이트 스태킹 ─────────
     복셀 모형: 가로 x(오른쪽+) · 세로 y(앞쪽+) · 높이 z(위쪽+). 색 번호는 pixels.js 와 같은 팔레트입니다 */
  const COLORS = ['', '#1F2338', '#2F3450', '#767F9E', '#DAA464', '#DEC384', '#E8DDB4', '#F7F2DE', '#C96A4B', '#5E8F7B', '#FFFFFF'];
  const K = 1; const N = 2; const B = 3; const G = 4; const Y = 5; const C = 6; const W = 7; const R = 8; const T_ = 9;

  class Vox {
    constructor(w, d, h) { this.w = w; this.d = d; this.h = h; this.a = new Uint8Array(w * d * h); }
    set(x, y, z, c) { if (x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.d && z < this.h) this.a[(z * this.d + y) * this.w + x] = c; }
    get(x, y, z) { return (x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.d && z < this.h) ? this.a[(z * this.d + y) * this.w + x] : 0; }
    // 상자: x0..x1, y0..y1, z0..z1 (끝 값은 포함하지 않습니다). r 을 주면 모서리를 둥글립니다
    box(x0, y0, z0, x1, y1, z1, c, r = 0) {
      for (let z = z0; z < z1; z++) {
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            if (r) {
              const dx = Math.max(x0 + r - (x + 0.5), 0, (x + 0.5) - (x1 - r));
              const dy = Math.max(y0 + r - (y + 0.5), 0, (y + 0.5) - (y1 - r));
              if (dx * dx + dy * dy > r * r) continue;
            }
            this.set(x, y, z, c);
          }
        }
      }
      return this;
    }
    // 타원 기둥: 가운데 (cx, cy), 반지름 rx·ry, 높이 z0..z1
    disc(cx, cy, rx, ry, z0, z1, c) {
      for (let z = z0; z < z1; z++) {
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
          for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
            const dx = (x + 0.5 - cx) / rx;
            const dy = (y + 0.5 - cy) / ry;
            if (dx * dx + dy * dy <= 1) this.set(x, y, z, c);
          }
        }
      }
      return this;
    }
    // 공: 가운데 (cx, cy, cz), 반지름 r
    ball(cx, cy, cz, r, c) {
      for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
        const k = 1 - ((z + 0.5 - cz) / r) ** 2;
        if (k > 0) this.disc(cx, cy, r * Math.sqrt(k), r * Math.sqrt(k), z, z + 1, c);
      }
      return this;
    }
  }

  /* 스프라이트 스태킹은 위에서 내려다본 층을 쌓는 방식이라, 윗면에 특징이 있는 납작하고 넓은 모형이 어느 각도에서나 잘 읽힙니다 */
  const STACKS = {
    // GAME: 조이스틱과 버튼이 달린 조종기
    stick() {
      const v = new Vox(38, 28, 26);
      v.box(1, 1, 0, 37, 27, 7, N, 4);        // 몸통
      v.box(1, 1, 0, 37, 27, 1, K, 4);        // 바닥
      v.box(1, 1, 3, 37, 27, 4, G, 4);        // 옆면 금색 띠
      v.box(3, 3, 7, 35, 25, 8, C, 3);        // 윗판
      v.disc(11, 14, 4.2, 4.2, 8, 9, K);      // 조이스틱 받침
      v.disc(11, 14, 2.6, 2.6, 9, 10, N);
      v.box(10, 13, 10, 12, 15, 18, B);       // 막대
      v.ball(11, 14, 21, 4.1, R);             // 손잡이
      [[20.5, 9, G], [26, 9, T_], [31.5, 9, R], [20.5, 18, R], [26, 18, G], [31.5, 18, T_]].forEach(([x, y, c]) => {
        v.disc(x, y, 2.6, 2.6, 8, 9, K);      // 버튼 테두리
        v.disc(x, y, 2.1, 2.1, 8, 11, c);     // 버튼
      });
      return v;
    },
    // REINFORCEMENT LEARNING: 격자 세계 — 로봇(에이전트)이 벽을 피해 깃발(목표)까지 가는 길을 배웁니다
    gridworld() {
      const v = new Vox(36, 36, 22);
      v.box(1, 1, 0, 35, 35, 3, N);           // 판
      v.box(1, 1, 0, 35, 35, 1, K);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) v.box(2 + 8 * i, 2 + 8 * j, 3, 10 + 8 * i, 10 + 8 * j, 4, (i + j) % 2 ? C : W); // 바닥 칸
      }
      v.box(10, 10, 3, 18, 18, 4, R);         // 함정 칸 (벌점)
      v.box(26, 2, 3, 34, 10, 4, G);          // 목표 칸 (보상)
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          const special = (i === 1 && j === 1) || (i === 3 && j === 0) || (i === 0 && j === 3); // 함정 · 목표 · 로봇이 서 있는 칸
          if (!special) v.box(5 + 8 * i, 5 + 8 * j, 4, 7 + 8 * i, 7 + 8 * j, 5, G); // 칸(state)마다 한가운데에 보상 코인 하나
        }
      }
      v.box(17, 2, 4, 19, 19, 10, B);         // 벽
      v.box(9, 24, 4, 27, 26, 10, B);
      v.box(29, 5, 4, 31, 7, 20, K);          // 깃대
      v.box(31, 5, 14, 36, 7, 20, R);         // 깃발
      v.box(31, 5, 16, 34, 7, 18, Y);
      v.box(3, 27, 4, 9, 33, 6, K);           // 로봇: 바퀴
      v.box(3, 27, 6, 9, 33, 12, W);          // 몸
      v.box(3, 27, 11, 9, 33, 12, C);
      v.box(4, 32, 7, 8, 33, 11, K);          // 얼굴 화면
      v.box(4, 32, 8, 5, 33, 10, G);          // 눈
      v.box(7, 32, 8, 8, 33, 10, G);
      v.box(5, 29, 12, 7, 31, 15, K);         // 안테나
      v.box(5, 29, 15, 7, 31, 17, R);
      return v;
    },
    // OPTIMIZATION: 맞물려 도는 톱니바퀴 두 개 (Formal mode의 3D 모형과 같은 그림). 부품마다 따로 돕니다
    gears() {
      const plate = new Vox(48, 34, 5);
      plate.box(1, 1, 0, 47, 33, 3, N, 5);    // 받침판
      plate.box(1, 1, 0, 47, 33, 1, K, 5);
      plate.box(3, 3, 3, 45, 31, 4, C, 4);    // 윗면
      // 톱니바퀴: 톱니 n개, 톱니 끝·골 반지름, 구멍 개수
      const gear = (size, n, rTip, rRoot, phase, c, hub, holes) => {
        const g = new Vox(size, size, 11);
        const mid = (size - 1) / 2;
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const dx = x - mid;
            const dy = y - mid;
            const r = Math.hypot(dx, dy);
            const tooth = Math.cos(n * Math.atan2(dy, dx) + phase) > 0.1;
            if (r > (tooth ? rTip : rRoot)) continue;
            let hole = false;
            for (let k = 0; k < holes; k++) {
              const a = (k / holes) * Math.PI * 2;
              if (Math.hypot(dx - Math.cos(a) * rRoot * 0.62, dy - Math.sin(a) * rRoot * 0.62) < 2.8) hole = true;
            }
            if (hole) continue;
            for (let z = 4; z < 7; z++) g.set(x, y, z, c);
            if (r < hub) g.set(x, y, 7, N);                 // 가운데 덮개
            if (r < 1.3) { g.set(x, y, 8, K); g.set(x, y, 9, K); } // 축
          }
        }
        return g;
      };
      return [
        { vox: plate },
        // 도트로도 톱니가 또렷하게 보이도록 톱니를 크게(6개 · 10개) 잡았습니다. 맞물리려면 톱니 수와 빠르기가 반비례해야 합니다
        { vox: gear(19, 6, 8.7, 5.3, 0, G, 2.6, 0), x: -11.2, y: 0, spin: 1.5, side: 0.62 },       // 작은 톱니 (금색)
        { vox: gear(29, 10, 13.4, 10.0, Math.PI, B, 3.4, 0), x: 7.47, y: 0, spin: -0.9, side: 0.62 }, // 큰 톱니: 반대 방향으로 6/10 빠르기
      ];
    },
  };

  const BW = 64;  // 도트 캔버스 크기 (도트 단위)
  const BH = 72;
  const GX = 32;  // 바닥 가운데가 놓이는 자리 (가로)
  const FIT = 57; // 무대 한 변에 들어가는 도트 수. 줄이면 도트(와 그림)가 커집니다
  const SQUASH = 0.75; // 위에서 비스듬히 내려다보는 정도
  const S = { ready: false, ctx: null, img: null, buf: null, stacks: [], edge: [] };

  const hexToAbgr = (hex, f, alpha = 255) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => clamp(Math.round(v * f), 0, 255);
    return ((alpha << 24) | (ch(n & 255) << 16) | (ch((n >> 8) & 255) << 8) | ch((n >> 16) & 255)) >>> 0;
  };
  // 복셀마다 색을 미리 정해 둡니다: 아래층은 조금 어둡게, 윗면(위가 뚫린 곳)은 밝게, 옆면은 어둡게
  function bake(v, side = 0.86) {
    const col = new Uint32Array(v.a.length);
    const foot = new Uint8Array(v.w * v.d); // 위에서 본 바닥 모양 (그림자용)
    let top = 0;
    for (let z = 0; z < v.h; z++) {
      const f = 0.84 + 0.16 * (z / Math.max(1, v.h - 1));
      for (let y = 0; y < v.d; y++) {
        for (let x = 0; x < v.w; x++) {
          const c = v.get(x, y, z);
          if (!c) continue;
          col[(z * v.d + y) * v.w + x] = hexToAbgr(COLORS[c], v.get(x, y, z + 1) ? f * side : f * 1.05);
          foot[y * v.w + x] = 1;
          top = z + 1;
        }
      }
    }
    return { w: v.w, d: v.d, h: top, col, foot, rad: Math.ceil(Math.hypot(v.w, v.d) / 2) + 1 };
  }
  // 모형 = 부품 하나 이상. 부품마다 놓이는 자리(x, y: 모형 가운데에서 떨어진 거리), 따로 도는 빠르기(spin), 옆면 어둡기(side)를 가질 수 있습니다
  function build(def) {
    const parts = (Array.isArray(def) ? def : [{ vox: def }]).map((p) => ({ ...bake(p.vox, p.side), px: p.x || 0, py: p.y || 0, spin: p.spin || 0 }));
    const h = Math.max(...parts.map((p) => p.h));
    return { parts, h, gy: Math.round((BH + h) / 2) }; // 세로로 가운데에 오도록 바닥 높이를 정합니다
  }

  function initStack() {
    S.ctx = cStack.getContext('2d');
    S.img = S.ctx.createImageData(BW, BH);
    S.buf = new Uint32Array(S.img.data.buffer);
    S.stacks = topics.map((t) => (STACKS[t.stack] ? build(STACKS[t.stack]()) : null));
    S.outline = hexToAbgr(COLORS[K], 1);
    S.shadow = hexToAbgr(COLORS[K], 1, 46);
    S.ready = S.stacks.some(Boolean);
    S.stacks.forEach((m, i) => { if (mains[i]) mains[i].classList.toggle('has-stack', Boolean(m)); });
    stage.classList.toggle('is-live-game', S.ready);
  }

  // 한 층 그리기: 층을 yaw 만큼 돌리고 → 세로로 눌러서 → (GX + offX, cy) 에 찍습니다. one 이 있으면 그 색 한 가지로 (그림자)
  function drawLayer(m, layer, z, cos, sin, cy, offX, one) {
    const { buf } = S;
    const ox = (m.w - 1) / 2; // 층의 한가운데 (짝수 크기에서도 흔들리지 않게)
    const oy = (m.d - 1) / 2;
    const x0 = Math.max(0, Math.floor(GX + offX - m.rad));
    const x1 = Math.min(BW - 1, Math.ceil(GX + offX + m.rad));
    const y0 = Math.max(0, Math.floor(cy - m.rad * SQUASH));
    const y1 = Math.min(BH - 1, Math.ceil(cy + m.rad * SQUASH));
    const base = z * m.d * m.w;
    for (let py = y0; py <= y1; py++) {
      const dy = (py - cy) / SQUASH;
      for (let px = x0; px <= x1; px++) {
        const dx = px - GX - offX;
        const sx = Math.round(dx * cos + dy * sin + ox);
        const sy = Math.round(-dx * sin + dy * cos + oy);
        if (sx < 0 || sy < 0 || sx >= m.w || sy >= m.d) continue;
        const c = layer[base + sy * m.w + sx];
        if (c) buf[py * BW + px] = one || c;
      }
    }
  }
  // 층을 아래부터 차례로, 한 층에 1도트씩 위로 올려 그립니다
  function drawStack(m, yaw, grow, lift, time) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const parts = m.parts.map((p) => {
      const a = yaw + (reduce ? 0 : p.spin * time);
      // 부품이 놓이는 자리도 모형과 함께 돕니다
      return { p, cos: Math.cos(a), sin: Math.sin(a), dx: p.px * cy - p.py * sy, dy: (p.px * sy + p.py * cy) * SQUASH };
    });
    // 바닥 그림자: 바닥 모양을 오른쪽 아래로 살짝 밀어서
    parts.forEach((q) => drawLayer(q.p, q.p.foot, 0, q.cos, q.sin, m.gy + 3 + q.dy, 2 + q.dx, S.shadow));
    const top = Math.ceil(clamp(grow, 0, 1) * m.h); // 나타날 때는 바닥부터 한 층씩 자라납니다
    for (let z = 0; z < top; z++) {
      parts.forEach((q) => { if (z < q.p.h) drawLayer(q.p, q.p.col, z, q.cos, q.sin, m.gy - z - lift + q.dy, q.dx, 0); });
    }
  }
  // 다 쌓은 그림의 바깥쪽에만 테두리를 한 번 두릅니다 (층마다 두르면 줄무늬가 생깁니다)
  function outline() {
    const { buf, edge } = S;
    const o = S.outline;
    const sh = S.shadow;
    const solid = (i) => buf[i] !== 0 && buf[i] !== sh;
    for (let y = 0; y < BH; y++) {
      for (let x = 0; x < BW; x++) {
        const i = y * BW + x;
        if (solid(i)) continue;
        if ((x > 0 && solid(i - 1)) || (x < BW - 1 && solid(i + 1)) || (y > 0 && solid(i - BW)) || (y < BH - 1 && solid(i + BW))) edge.push(i);
      }
    }
    edge.forEach((i) => { buf[i] = o; });
    edge.length = 0;
  }

  function renderStack(time, vals) {
    if (!S.ctx) initStack();
    if (!S.ready) return;
    let best = -1;
    let bestS = 0.002;
    vals.forEach((s, i) => { if (S.stacks[i] && s > bestS) { bestS = s; best = i; } });
    if (best < 0 && S.blank) return;
    S.buf.fill(0);
    if (best >= 0) {
      const bob = reduce ? 0 : Math.round(Math.sin(time * 1.7 + best * 1.7) * 1.2); // 도트 단위로 뚝뚝 끊겨 오르내립니다
      drawStack(S.stacks[best], turn.yaw, bestS, bob + 1, time);
      outline();
    }
    S.blank = best < 0;
    S.ctx.putImageData(S.img, 0, 0);
  }

  /* ───────── 공통 ───────── */
  function resize() {
    if (!stage) return;
    size = stage.offsetWidth || 400;
    // 도트 그림은 정수 배로만 키워야 점이 또렷합니다
    const k = Math.max(1, Math.round(size / FIT));
    S.scale = k;
    cStack.style.width = `${BW * k}px`;
    cStack.style.height = `${BH * k}px`;
    cStack.style.left = `${Math.round((size - BW * k) / 2)}px`;
    cStack.style.top = `${Math.round((size - BH * k) / 2)}px`;
    if (F.renderer) {
      const px = Math.round(size * 1.3);
      F.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      F.renderer.setSize(px, px, false);
      F.blank = false;
    }
  }

  function mount(stageEl, topicList) {
    stage = stageEl;
    topics = topicList;
    c3d = document.createElement('canvas');
    c3d.className = 'ts-3d';
    cStack = document.createElement('canvas');
    cStack.className = 'ts-stack';
    cStack.width = BW;
    cStack.height = BH;
    mains = [...stage.querySelectorAll('.tg-main')];
    stage.prepend(c3d, cStack);
    bindDrag(c3d);
    bindDrag(cStack);
    window.addEventListener('resize', resize);
    resize();
  }

  // 화면을 그릴 때마다 부릅니다. vals[i] = i번째 주제가 얼마나 나와 있는지 (0 ~ 1, 스프링이라 1을 살짝 넘기도 합니다)
  function render(time, vals) {
    if (!stage) return;
    const dt = clamp(time - lastT, 0, 0.05);
    lastT = time;
    if (!turn.drag) {
      turn.yaw += (AUTO + turn.vel) * dt;
      turn.vel *= Math.exp(-2.6 * dt);
    }
    if (isFormal()) renderFormal(time, vals);
    else renderStack(time, vals);
  }

  return { mount, render, resize };
})();
