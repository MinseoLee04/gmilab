(() => {
  'use strict';

  const DATA = window.GMILAB;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 도트 그림(pixels.js)을 넣습니다. 그 이름의 그림이 없으면 적힌 글자(이모지 등)를 그대로 보여 줍니다
  function putPixel(el, name) {
    // 두 모드의 그림을 함께 넣어 두고, 지금 모드에 맞는 것만 보이게 합니다 (style.css의 .px / .fl)
    const sprite = window.pixelSprite ? window.pixelSprite(name) : null;
    const flat = window.flatIcon ? window.flatIcon(name) : null;
    const all = [sprite, flat].filter(Boolean);
    if (all.length) { el.replaceChildren(...all); el.classList.add('has-px'); } else { el.textContent = name || ''; }
    return all.length > 0;
  }

  /* ───────── 모드: FORMAL(기본) ↔ GAME ─────────
     색·글꼴·그림·로딩 화면이 바뀝니다. 고른 모드는 이 브라우저에 기억됩니다. */
  const rootEl = document.documentElement;
  const isFormal = () => rootEl.dataset.mode !== 'game';
  {
    const sw = $('#modeSwitch');
    const relayout = () => window.dispatchEvent(new Event('resize')); // 글꼴이 바뀌면 크기를 다시 잽니다
    const setMode = (mode) => {
      rootEl.dataset.mode = mode;
      sw.setAttribute('aria-checked', String(mode === 'game'));
      try { localStorage.setItem('gmilab-mode', mode); } catch (e) { /* 저장이 막혀 있으면 이번 방문에만 적용 */ }
      relayout();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
      setTimeout(relayout, 400);
      // 앨범은 모드마다 화면이 달라서 다시 그립니다
      if (currentKey === 'album') { currentView = null; renderRoute(); }
    };
    sw.setAttribute('aria-checked', String(!isFormal()));
    sw.addEventListener('click', () => setMode(isFormal() ? 'game' : 'formal'));
  }

  // 요소를 만드는 작은 도우미: h('p', { class: 'x', text: '글자' }, 자식...)
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style') el.style.cssText = v;
      else el.setAttribute(k, v);
    });
    kids.flat().forEach((kid) => { if (kid !== null && kid !== undefined) el.append(kid); });
    return el;
  }

  /* ───────── 스프링 엔진 ─────────
     Roll links 원본(designbookmark)의 motion.js와 같은 방식입니다:
     스프링 값(x)이 목표(t)를 향해 가고, 1/4 프레임씩 네 번 계산하며, 타이머도 같은 시계로 돕니다. */
  const Motion = (() => {
    const S = (x, k = 400, c = 30) => ({ x, v: 0, t: x, k, c: reduceMotion ? 2 * Math.sqrt(k) : c });
    const step = (s, dt) => {
      const a = -s.k * (s.x - s.t) - s.c * s.v;
      s.v += a * dt;
      s.x += s.v * dt;
    };
    const timers = [];
    const after = (sec, fn) => { timers.push({ t: sec, fn }); };
    const comps = [];
    let last = performance.now();
    function loop(now) {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (let i = timers.length - 1; i >= 0; i--) {
        if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
      }
      const sub = 4;
      for (let k = 0; k < sub; k++) comps.forEach((c) => c.frame(dt / sub));
      comps.forEach((c) => c.render(now / 1000));
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    return { S, step, after, register: (c) => comps.push(c) };
  })();
  const { S, step, after } = Motion;

  /* ───────── 캐릭터 도안 (직접 그린 16×16 픽셀 캐릭터) ───────── */
  const CHOMPER = `
    <rect class="c-leg c-leg-a" x="4" y="13" width="2" height="3"/>
    <rect class="c-leg c-leg-b" x="9" y="13" width="2" height="3"/>
    <rect class="c-body" x="2" y="5" width="4" height="8"/>
    <g class="c-jaw">
      <rect class="c-body" x="2" y="10" width="12" height="3"/>
      <rect class="c-tooth" x="10" y="9" width="1" height="1"/>
      <rect class="c-tooth" x="12" y="9" width="1" height="1"/>
    </g>
    <g class="c-head">
      <rect class="c-body" x="7" y="0" width="1" height="2"/>
      <rect class="c-body" x="6" y="0" width="3" height="1"/>
      <rect class="c-body" x="2" y="2" width="12" height="7"/>
      <rect class="c-eye" x="9" y="4" width="3" height="3"/>
      <rect class="c-pupil" x="11" y="5" width="1" height="2"/>
      <rect class="c-tooth" x="9" y="9" width="1" height="1"/>
      <rect class="c-tooth" x="11" y="9" width="1" height="1"/>
      <rect class="c-tooth" x="13" y="9" width="1" height="1"/>
    </g>`;
  document.querySelectorAll('svg.chomper').forEach((svg) => { svg.innerHTML = CHOMPER; });

  /* ───────── 로딩 화면: 캐릭터가 글자를 하나씩 먹습니다 ───────── */
  const loader = $('#loader');
  const stage = $('#loaderStage');
  const chomperEl = $('#loaderChomper');
  const letters = [...$('#loaderWord').children];
  const LOADER_MS = reduceMotion ? 500 : 3200;
  let loaderRunning = false;
  let loaderRaf = 0;
  let loaderSafety = 0;
  let readyQueue = []; // 로딩이 끝난 뒤에 시작해야 하는 동작들

  const isLoading = () => document.body.classList.contains('is-loading');
  function whenReady(fn) {
    if (isLoading()) readyQueue.push(fn);
    else fn();
  }

  function finishLoader() {
    if (!loaderRunning) return;
    loaderRunning = false;
    cancelAnimationFrame(loaderRaf);
    clearTimeout(loaderSafety);
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    const queue = readyQueue;
    readyQueue = [];
    queue.forEach((fn) => fn());
  }

  function playLoader() {
    if (loaderRunning) return;
    loaderRunning = true;
    letters.forEach((l) => l.classList.remove('is-eaten'));
    chomperEl.style.transform = '';
    loader.classList.remove('is-done');
    document.body.classList.add('is-loading');

    // Formal mode: 캐릭터 없이, 원을 그리며 도는 글씨를 잠깐 보여 줍니다
    if (isFormal()) {
      loaderSafety = setTimeout(finishLoader, reduceMotion ? 500 : 2400);
      return;
    }

    let start = null;
    const frame = (now) => {
      if (!loaderRunning) return;
      if (start === null) start = now;
      const p = Math.min((now - start) / LOADER_MS, 1);

      const stageRect = stage.getBoundingClientRect();
      const cw = chomperEl.offsetWidth;
      const fromX = -cw * 0.15;
      const toX = window.innerWidth - stageRect.left + cw * 0.1; // 화면 오른쪽 밖으로 퇴장
      const x = fromX + (toX - fromX) * p;
      chomperEl.style.transform = `translate(${x}px, -61%)`;

      const mouthX = stageRect.left + x + cw * 0.8;
      letters.forEach((l) => {
        if (l.classList.contains('is-eaten')) return;
        const r = l.getBoundingClientRect();
        if (mouthX >= r.left + r.width * 0.35) l.classList.add('is-eaten');
      });

      if (p < 1) loaderRaf = requestAnimationFrame(frame);
      else finishLoader();
    };
    loaderRaf = requestAnimationFrame(frame);
    // 탭이 가려져 애니메이션이 멈춰도 화면이 로딩에 갇히지 않게 합니다
    loaderSafety = setTimeout(finishLoader, LOADER_MS + 2500);
  }

  $('#loaderSkip').addEventListener('click', finishLoader);

  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise((res) => setTimeout(res, 1200))]).then(playLoader);

  /* ───────── 홈 첫 화면: Roll links + 주제별 요소 ─────────
     글자마다 스프링(강도 380, 감쇠 24)이 하나씩 있고, 왼쪽부터 0.03초 간격으로 돌아갑니다.
     아무도 가리키지 않으면 주제를 차례로 스스로 보여 줍니다. */
  const homeView = $('#homeView');
  const pageView = $('#pageView');
  let currentKey = null;  // 지금 보고 있는 페이지 (홈은 '')
  let currentView = null; // 페이지 + 하위 항목

  const roll = (() => {
    const nav = $('#roll');
    const stageEl = $('#topicStage');
    const STAGGER = 0.03;
    let pointer = false;
    let auto = 0;
    let autoT = 0.9;
    let stageSize = 400;

    const links = DATA.topics.map((topic, i) => {
      const el = h('button', { type: 'button', class: 'lk', 'aria-label': topic.name });
      const word$ = h('span', { class: 'lk-word', 'aria-hidden': 'true' });
      const letterList = [];
      topic.name.split(' ').forEach((w) => {
        const w$ = h('span', { class: 'lk-w' });
        [...w].forEach((ch) => {
          const inner = h('span', { class: 'in' }, h('i', { text: ch }), h('i', { class: 'alt', text: ch }));
          w$.append(h('span', { class: 'ch' }, inner));
          letterList.push({ in: inner, s: S(0, 380, 24), last: -1 });
        });
        word$.append(w$);
      });
      // 번호는 마지막 낱말 안에 넣어, 이름이 두 줄로 나뉘어도 그 낱말 바로 뒤에 붙어 있게 합니다
      word$.lastElementChild.append(h('span', { class: 'n', text: String(i + 1).padStart(2, '0') }));
      el.append(word$);
      nav.append(el);

      // 이 주제를 가리키면 따라 나오는 요소들: 바닥 그림자 + 큰 그림
      const items = [];
      const add = (cls, text, spot, k, c) => {
        const node = h('span', { class: `tg-item ${cls}` });
        const px = Boolean(text) && putPixel(node, text);
        stageEl.append(node);
        items.push({ el: node, px, s: S(0, k, c), x: spot.x, y: spot.y, rot: spot.rot, phase: items.length * 1.7 });
      };
      add('tg-disc', '', { x: 0, y: 0, rot: 0 }, 260, 24);
      add('tg-main', topic.main, { x: 0, y: 0, rot: -24 }, 520, 16);

      const link = { el, letters: letterList, items, on: false };
      el.addEventListener('pointerenter', () => { pointer = true; hover(link); });
      el.addEventListener('pointerleave', () => unhover(link));
      el.addEventListener('focus', () => hover(link));
      el.addEventListener('blur', () => unhover(link));
      return link;
    });
    nav.addEventListener('pointerleave', () => { pointer = false; autoT = 0.9; });

    // 가운데 큰 그림: Formal mode는 3D 모형, Game mode는 스프라이트 스태킹 (stage.js)
    window.topicStage.mount(stageEl, DATA.topics);
    const mainVals = links.map(() => 0);

    function hover(link) {
      links.forEach((l) => { if (l !== link && l.on) unhover(l); });
      link.on = true;
      link.el.classList.add('on');
      nav.classList.add('hot');
      link.letters.forEach((l, k) => after(k * STAGGER, () => { if (link.on) l.s.t = 1; }));
      link.items.forEach((it, k) => after(k * 0.07, () => {
        if (!link.on) return;
        it.s.t = 1;
        // 플랫 아이콘은 나올 때마다 조각이 다시 튀어 올라옵니다
        it.el.classList.remove('is-drawing'); void it.el.offsetWidth; it.el.classList.add('is-drawing');
      }));
    }
    function unhover(link) {
      link.on = false;
      link.el.classList.remove('on');
      if (!links.some((l) => l.on)) nav.classList.remove('hot');
      link.letters.forEach((l, k) => after(k * STAGGER, () => { if (!link.on) l.s.t = 0; }));
      link.items.forEach((it) => { it.s.t = 0; });
    }

    const measure = () => { stageSize = stageEl.offsetWidth || 400; };
    window.addEventListener('resize', measure);
    measure();

    const visible = () => currentKey === '' && !isLoading() && window.scrollY < window.innerHeight * 0.7;

    Motion.register({
      frame(dt) {
        if (currentKey !== '') return;
        if (!pointer && visible() && (autoT -= dt) <= 0) {
          const cur = links.find((l) => l.on);
          if (cur) { unhover(cur); autoT = 0.45; auto = (auto + 1) % links.length; }
          else { hover(links[auto]); autoT = 2.4; }
        }
        links.forEach((link) => {
          link.letters.forEach((l) => step(l.s, dt));
          link.items.forEach((it) => step(it.s, dt));
        });
      },
      render(time) {
        if (currentKey !== '') return;
        links.forEach((link) => {
          link.letters.forEach((l) => {
            const y = Math.round(l.s.x * 5000) / 100;
            if (y === l.last) return;
            l.last = y;
            l.in.style.transform = `translateY(${-y}%)`;
          });
          link.items.forEach((it) => {
            let s = Math.max(it.s.x, 0);
            if (s < 0.002 && it.s.t === 0) {
              if (it.el.style.opacity !== '0') it.el.style.opacity = '0';
              return;
            }
            let bob = reduceMotion ? 0 : Math.sin(time * 1.7 + it.phase) * 6 * s;
            let rot = (1 - s) * it.rot;
            if (it.px && !isFormal()) {
              // 도트 그림은 픽셀 아트답게: 돌리지 않고, 크기와 위치가 계단처럼 뚝뚝 끊겨 바뀝니다
              s = Math.round(s * 6) / 6;
              bob = Math.round(bob / 4) * 4;
              rot = 0;
            }
            const x = it.x * stageSize * s;
            const y = it.y * stageSize * s + bob;
            it.el.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) rotate(${rot.toFixed(1)}deg) scale(${s.toFixed(3)})`;
            it.el.style.opacity = clamp(s * 1.6, 0, 1).toFixed(2);
          });
        });
        links.forEach((link, i) => { mainVals[i] = link.items[1].s.x; }); // items[1] = 가운데 큰 그림
        window.topicStage.render(time, mainVals);
      },
    });

    return { measure };
  })();

  $('#scrollCue').addEventListener('click', () => {
    $('#homeMore').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  // 스크롤해서 화면에 들어오면 떠오르게 합니다
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); } });
    }, { threshold: 0.2 });
    document.querySelectorAll('.on-scroll').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.on-scroll').forEach((el) => el.classList.add('in-view'));
  }

  // 메뉴 아이콘: index.html의 data-px="이름" 자리에 도트 그림을 넣습니다
  document.querySelectorAll('[data-px]').forEach((el) => putPixel(el, el.dataset.px));
  // Formal mode 메뉴 아이콘은 3D 그림으로: sculta 로 만든 모형을 찍어 둔 models/menu/이름.png (모형 스크립트는 같은 폴더의 .sculta).
  // 그림 이름은 data-px 와 같고, data-m3d="이름" 을 적으면 그 이름의 그림을 씁니다. 그림 파일이 없으면 원래의 플랫 아이콘이 그대로 나옵니다
  document.querySelectorAll('.mega-icon[data-px]').forEach((el) => {
    const img = h('img', { class: 'm3d', src: `models/menu/${el.dataset.m3d || el.dataset.px}.png`, alt: '', decoding: 'async' });
    img.addEventListener('load', () => el.classList.add('has-3d'));
    img.addEventListener('error', () => img.remove());
    el.append(img);
  });

  /* ───────── 맨 아래 연락처 ───────── */
  (() => {
    const c = DATA.contact;
    $('#siteFooter').append(h('div', { class: 'footer-inner' },
      h('p', { class: 'footer-title', text: 'Contact' }),
      h('p', { text: c.org }),
      h('p', { text: c.address }),
      h('p', { text: `Tel: ${c.tel}` }),
      h('p', {}, 'E-mail: ', h('a', { href: `mailto:${c.email}`, text: c.email })),
      h('p', { class: 'footer-copy', text: c.copyright })));
  })();

  /* ───────── 하위 페이지 그리기 ───────── */
  const pageHead = (kicker, title) => h('header', { class: 'page-head' },
    kicker ? h('p', { class: 'page-kicker', text: kicker }) : null,
    h('h1', { class: 'page-title', text: title }));

  // 내용 한 줄 = 블록 하나. 스크롤하면 화면 가운데에 온 블록이 커지고 앞뒤 블록은 작아집니다 (아래 '스크롤 강조' 참고)
  function entryList(list, fill) {
    return h('ol', { class: 'entry-list' }, list.map((item, i) => {
      const block = h('div', { class: 'entry', style: `--i:${Math.min(i, 10)}` });
      fill(block, item);
      return h('li', { class: 'focus-item' }, block);
    }));
  }

  // 연혁 (타임라인): 왼쪽 세로줄에 동그라미와 연도, 오른쪽에 내용.
  // 스크롤하면 화면 가운데에 온 줄만 진하고 조금 크게, 위아래 줄은 살짝만 흐리고 작게 보입니다 (아래 '스크롤 강조' 참고)
  function timeline(list, read) {
    return h('ol', { class: 'tl' }, list.map((item, i) => {
      const t = read(item);
      return h('li', { class: 'focus-item tl-item', style: `--i:${Math.min(i, 10)}` },
        h('span', { class: 'tl-dot', 'aria-hidden': 'true' }),
        h('div', { class: 'tl-when' },
          t.year ? h('span', { class: 'tl-year', text: t.year }) : null,
          t.period ? h('span', { class: 'tl-period', text: t.period }) : null),
        h('div', { class: 'tl-body' }, t.body));
    }));
  }
  const firstYear = (text) => (String(text).match(/\d{4}/) || [''])[0];
  
  // MEMBERS > PROFESSOR: 사진이 가운데에서 바깥으로 뿅 나오고, 이름과 학력이 아래로 스르륵 내려옵니다
  function renderProfessor(root) {
    const p = DATA.professor;
    const avatar = h('div', { class: 'prof-avatar', 'aria-hidden': 'true' });
    if (p.photo) avatar.append(h('img', { src: p.photo, alt: '' }));
    else putPixel(avatar, p.avatar);

    root.append(
      h('header', { class: 'prof-hero' },
        avatar,
        h('div', { class: 'prof-intro' },
          h('p', { class: 'page-kicker', text: 'PROFESSOR' }),
          h('h1', { class: 'prof-name', text: p.name }),
          h('p', { class: 'prof-links' },
            h('a', { class: 'pill', href: p.scholar, target: '_blank', rel: 'noopener', text: 'Scholar' }),
            h('a', { class: 'pill', href: p.cv, target: '_blank', rel: 'noopener', text: 'CV' })),
          p.degrees.map((d) => h('p', { class: 'prof-degree', text: d })))),
      h('h2', { class: 'section-title', text: 'Work Experience' }),
      // data.js 의 한 줄 = '직함, 소속, 기간'. 맨 뒤의 기간에서 연도를 꺼내 왼쪽에 적습니다
      timeline(p.work, (text) => {
        const parts = text.split(/,\s*/);
        const period = parts.length > 1 && /\d{4}/.test(parts[parts.length - 1]) ? parts.pop() : '';
        const role = parts.shift();
        return {
          year: firstYear(period), period,
          body: [h('strong', { class: 'tl-title', text: role }), parts.length ? h('span', { class: 'tl-meta', text: parts.join(', ') }) : null],
        };
      }),
      h('h2', { class: 'section-title', text: 'International Research Collaboration' }),
      timeline(p.collaboration, (c) => ({
        year: firstYear(c.period), period: c.period,
        body: [
          h('strong', { class: 'tl-title', text: c.place }),
          h('span', { class: 'tl-meta', text: `Topic: ${c.topic}` }),
          h('ul', { class: 'tl-sub' }, c.items.map((it) => h('li', { text: it }))),
        ],
      })));
  }

  // MEMBERS > STUDENTS: 흩어져 있다가 모이고, 마우스를 올리면 커집니다
  function memberCard(person) {
    const avatar = h('div', { class: 'member-avatar', 'aria-hidden': 'true' });
    if (person.photo) avatar.append(h('img', { src: person.photo, alt: '' }));
    else putPixel(avatar, person.avatar || 'laptop');
    const slot = h('div', { class: 'member-slot', tabindex: '0' },
      h('article', { class: 'member-card' },
        avatar,
        h('div', { class: 'member-body' },
          h('h3', { class: 'member-name', text: person.name }),
          h('p', { class: 'member-label', text: 'Education' }),
          person.education.map((line) => h('p', { class: 'member-text', text: line })),
          h('p', { class: 'member-label', text: 'Research Area' }),
          h('p', { class: 'member-text', text: person.area }))));

    // 커질 때 화면 밖이나 메뉴바 밑으로 나가지 않도록, 어느 쪽을 기준으로 커질지 정합니다
    const setOrigin = () => {
      const card = slot.firstChild;
      const grid = slot.parentElement.getBoundingClientRect();
      const r = slot.getBoundingClientRect();
      const zoom = parseFloat(getComputedStyle(card).getPropertyValue('--zoom')) || 1;
      const free = grid.width - r.width;
      const ox = free > 4 ? clamp((r.left - grid.left) / free, 0, 1) : 0.5;
      const extra = r.height * (zoom - 1);
      let oy = 0.5;
      if (extra > 0) {
        const top = $('.site-header').getBoundingClientRect().bottom + 10;
        const maxOy = (r.top - top) / extra;
        const minOy = 1 - (window.innerHeight - 10 - r.bottom) / extra;
        oy = clamp(clamp(0.5, minOy, 1), 0, clamp(maxOy, 0, 1));
      }
      card.style.setProperty('--ox', `${(ox * 100).toFixed(1)}%`);
      card.style.setProperty('--oy', `${(oy * 100).toFixed(1)}%`);
    };
    slot.addEventListener('pointerenter', setOrigin);
    slot.addEventListener('focus', setOrigin);
    return slot;
  }

  function scatterIn(slots) {
    const rand = (a, b) => a + Math.random() * (b - a);
    slots.forEach((slot, i) => {
      slot.style.setProperty('--sx', `${rand(-46, 46).toFixed(1)}vw`);
      slot.style.setProperty('--sy', `${rand(-30, 58).toFixed(1)}vh`);
      slot.style.setProperty('--sr', `${rand(-38, 38).toFixed(1)}deg`);
      slot.style.setProperty('--ry', `${rand(-55, 55).toFixed(1)}deg`);
      slot.style.setProperty('--gd', `${(i * 0.07).toFixed(2)}s`);
      slot.classList.add('is-scattered');
    });
    whenReady(() => {
      slots.forEach((slot) => {
        slot.classList.remove('is-scattered');
        slot.classList.add('is-gathering');
        slot.addEventListener('animationend', () => slot.classList.remove('is-gathering'), { once: true });
      });
    });
  }

  function renderPeople(root, groups, scatter = true) {
    const slots = [];
    groups.forEach((g) => {
      if (g.group) root.append(h('h2', { class: 'section-title', text: g.group }));
      const grid = h('div', { class: 'member-grid' });
      g.people.forEach((person) => { const s = memberCard(person); slots.push(s); grid.append(s); });
      root.append(grid);
    });
    if (scatter) scatterIn(slots);
  }

  function renderStudents(root) { renderPeople(root, DATA.students); }

  // MEMBERS 자체를 누르면: 교수 소개가 먼저 나오고, 이어서 학생들이 (날아오는 효과 없이) 바로 나옵니다
  function renderMembers(root) {
    renderProfessor(root);
    root.append(h('h2', { class: 'part-title', text: 'Students' }));
    renderPeople(root, DATA.students, false);
  }

  function renderAlumni(root) {
    root.append(pageHead('MEMBERS', 'Alumni'));
    if (DATA.alumni.length) renderPeople(root, [{ group: '', people: DATA.alumni }]);
    else root.append(h('p', { class: 'empty-note', text: 'No alumni listed yet.' }));
  }

  // PUBLICATION · PROJECT · AWARD: 메뉴에서 하위 항목(예: Journal)을 고르면 그 부분만 보여 줍니다
  const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function renderSections(root, kicker, title, data, sub, fill) {
    const all = Object.entries(data);
    const one = all.find(([name]) => slug(name) === sub);
    root.append(one ? pageHead(kicker, one[0]) : pageHead('', title));
    (one ? [one] : all).forEach(([section, list]) => {
      if (!one) root.append(h('h2', { class: 'section-title', text: section }));
      root.append(entryList(list, fill));
    });
  }

  function renderPublication(root, sub) {
    renderSections(root, 'PUBLICATION', 'Publication', DATA.publications, sub, (li, text) => {
      // 따옴표 안의 논문 제목만 굵게 보여 줍니다
      const m = text.match(/^(.*?)["“]([^"”]+)["”]\s*(.*)$/);
      if (m) li.append(m[1], h('strong', { text: m[2] }), ' ', m[3]);
      else li.textContent = text;
    });
  }

  function renderProject(root, sub) {
    renderSections(root, 'PROJECT', 'Project', DATA.projects, sub, (li, p) => {
      li.append(
        h('strong', { text: p.title }),
        h('span', { class: 'entry-meta' }, h('span', { class: 'entry-tag', text: p.period }), p.funder));
    });
  }

  function renderAward(root, sub) {
    renderSections(root, 'AWARD', 'Awards & Activities', DATA.awards, sub, (li, a) => {
      li.append(h('strong', { text: a.event }), h('span', { class: 'entry-meta', text: a.result }));
    });
  }

  /* ───────── ALBUM: 연도별 폴더 ───────── */
  // 사진 한 장(또는 임시 카드)을 그립니다
  // 작은 사진(photos/album-thumbs)을 먼저 쓰고, 없으면 원본을 씁니다
  function thumbImg(src, alt) {
    const img = h('img', { alt: alt || '', decoding: 'async', draggable: 'false' });
    img.addEventListener('error', () => { img.src = src; }, { once: true });
    img.src = src.replace('photos/album/', 'photos/album-thumbs/').replace(/\.\w+$/, '.jpg');
    return img;
  }
  function tile(photo) {
    const el = h('span', { class: `ph t${photo.tone}` });
    if (photo.src) el.append(thumbImg(photo.src, photo.ev.title));
    else el.append(h('span', { class: 'ph-emoji', 'aria-hidden': 'true', text: photo.emoji }));
    return el;
  }

  const ALBUM = DATA.album.map((y) => {
    const photos = [];
    y.events.forEach((ev, ei) => {
      const real = ev.photos || [];
      const n = real.length || ev.placeholders || 3;
      for (let k = 0; k < n; k++) {
        photos.push({ ev, src: real[k] || null, emoji: ev.emoji[k % ev.emoji.length], tone: (ei + k) % 4 });
      }
    });
    return { year: String(y.year), photos };
  });

  const menuFolders = []; // ALBUM 메뉴 안에 있는 폴더들
  const FP_POSE = [
    { x: -52, y: -50, r: -21 }, // 왼쪽 사진
    { x: 52, y: -50, r: 21 },   // 오른쪽 사진
    { x: 0, y: -78, r: 0 },     // 가운데 사진 (맨 앞)
  ];

  // 폴더 하나를 만듭니다. 마우스를 올리면 그 해 사진이 무작위로 튀어나옵니다
  function buildFolder(yd, extraClass) {
    const fps = FP_POSE.map((pose) => ({ el: h('span', { class: 'fp' }), s: S(0, 420, 18), pose, photo: null, last: null }));
    const link = h('a', {
      class: extraClass ? `folder ${extraClass}` : 'folder',
      href: `#/album/${yd.year}`,
      'aria-label': `${yd.year} album, ${yd.photos.length} photos`,
    },
      h('span', { class: 'folder-art' },
        h('span', { class: 'folder-back' }),
        h('span', { class: 'folder-photos' }, fps.map((f) => f.el)),
        h('span', { class: 'folder-front' })),
      h('span', { class: 'folder-year', text: yd.year }),
      h('span', { class: 'folder-count', text: `${yd.photos.length} photos` }));

    const folder = { yd, fps, hover: false, cycleT: 0, next: 0 };
    const setPhoto = (f, photo) => { f.photo = photo; f.el.replaceChildren(tile(photo)); };
    // 지금 나와 있지 않은 사진 중에서 아무거나 하나 고릅니다
    const pick = () => {
      const shown = fps.map((f) => f.photo);
      const pool = yd.photos.filter((p) => !shown.includes(p));
      const from = pool.length ? pool : yd.photos;
      return from[Math.floor(Math.random() * from.length)];
    };
    folder.swap = () => {
      const f = fps[folder.next];
      folder.next = (folder.next + 1) % fps.length;
      f.s.t = 0; // 폴더 안으로 쏙 들어갔다가
      after(0.24, () => {
        if (!folder.hover) return;
        setPhoto(f, pick()); // 다른 사진으로 바뀌어 다시 뿅 나옵니다
        f.s.t = 1;
      });
    };
    const open = () => {
      if (folder.hover) return;
      folder.hover = true;
      folder.cycleT = 1.5;
      fps.forEach((f) => { f.photo = null; });
      fps.forEach((f, i) => {
        setPhoto(f, pick());
        after(i * 0.07, () => { if (folder.hover) f.s.t = 1; });
      });
    };
    const close = () => {
      folder.hover = false;
      fps.forEach((f) => { f.s.t = 0; });
    };
    fps.forEach((f) => setPhoto(f, pick()));
    link.addEventListener('pointerenter', open);
    link.addEventListener('pointerleave', close);
    link.addEventListener('focus', open);
    link.addEventListener('blur', close);
    return { link, folder };
  }

  function renderAlbum(root) {
    if (isFormal()) { albumDesk.render(root); return; } // Formal mode: 연도 폴더 → 행사 포스트잇 → 사진 더미
    window.albumHall.mount(); // Game mode: 걸어 다니는 3D 복도 (hall.js)
  }

  // ALBUM 메뉴: 연도별 폴더를 그대로 작게 넣습니다
  ALBUM.forEach((yd, i) => {
    const f = buildFolder(yd, 'mega-item');
    f.link.style.setProperty('--i', String(i));
    menuFolders.push(f.folder);
    $('#albumMenu').append(f.link);
  });

  Motion.register({
    frame(dt) {
      menuFolders.forEach((folder) => {
        if (folder.hover && folder.yd.photos.length > folder.fps.length && (folder.cycleT -= dt) <= 0) {
          folder.cycleT = 1.5;
          folder.swap();
        }
        folder.fps.forEach((f) => step(f.s, dt));
      });
    },
    render() {
      menuFolders.forEach((folder) => folder.fps.forEach((f) => {
        const s = f.s.x;
        const key = Math.round(s * 400);
        if (key === f.last) return;
        f.last = key;
        f.el.style.transform = `translate(calc(-50% + ${(f.pose.x * s).toFixed(2)}%), ${(f.pose.y * s).toFixed(2)}%) rotate(${(f.pose.r * s).toFixed(2)}deg)`;
      }));
    },
  });

  /* ───────── 앨범 (Formal mode): 연도 폴더 → 행사 포스트잇 → 사진 더미 ─────────
     1) 연도마다 폴더가 하나 있고, 그 안에 행사 제목을 적은 포스트잇이 꽂혀 있습니다. 마우스를 올리면 뚜껑이 젖혀지고 포스트잇이 펼쳐집니다
        (beUI 의 Project Folder 와 같은 치수·각도입니다)
     2) 폴더를 누르면 포스트잇이 화면 가운데로 날아와 크게 놓입니다
     3) 포스트잇(행사)을 누르면 그 한 장만 남고 나머지는 왼쪽으로 밀려 나간 뒤, 그 행사의 사진이 한 더미로 나타납니다
        맨 앞 사진을 누르거나 끌어서 던지면 맨 뒤로 가고 다음 사진이 앞으로 옵니다 (Bencho 의 Card swap 과 같은 방식).
        ← → 키, 화살표 버튼, 아래의 작은 사진으로도 넘길 수 있습니다
     Esc 를 누르면 한 단계씩 돌아갑니다. 사진과 글은 data.js 의 album 에서 그대로 가져옵니다 */
  const albumDesk = (() => {
    const TINTS = ['#DCE5F3', '#FBE3BD', '#C9D8F0', '#FFF1D6', '#E7ECF6']; // 포스트잇 색
    const MINI = 0.58; // 폴더 안의 포스트잇은 큰 포스트잇을 이만큼 줄인 것입니다
    let ti = 0;
    const YEARS = DATA.album.map((y) => ({
      year: String(y.year),
      events: y.events.map((ev) => ({ ev, photos: ev.photos || [], tint: TINTS[ti++ % TINTS.length] })),
    })).filter((y) => y.events.length);
    const pad = (n) => String(n).padStart(2, '0');
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    const thumbUrl = (src) => src.replace('photos/album/', 'photos/album-thumbs/').replace(/\.\w+$/, '.jpg');
    const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

    let page = null; // 앨범 페이지에 그려진 폴더들
    let ov = null;   // 열려 있는 폴더 (화면을 덮는 창)

    // 포스트잇 한 장: 날짜, 행사 제목, 사진 수
    const note = (e, tag) => h(tag || 'span', { class: 'nt', style: `--tint:${e.tint}` },
      h('span', { class: 'nt-date', text: e.ev.date }),
      h('span', { class: 'nt-title', text: e.ev.title }),
      h('span', { class: 'nt-count', text: plural(e.photos.length, 'photo') }));

    // 폴더 안에서 포스트잇이 펼쳐지는 자리
    function fan(i, n) {
      const off = i - (n - 1) / 2, d = Math.abs(off);
      return {
        x: off * 52, y: 8 - Math.max(0, 2 - d) * 9, r: off * 6,
        s: d <= 0.5 ? 1.03 : d <= 1.5 ? 0.95 : 0.88,
        o: d <= 0.5 ? 1 : d <= 1.5 ? 0.82 : 0.62,
        z: 10 - Math.round(d),
      };
    }

    function render(root) {
      const folders = new Map();
      const row = h('div', { class: 'pf-row' });
      YEARS.forEach((y) => {
        const shown = y.events.slice(0, 5);
        const minis = shown.map((e, i) => {
          const f = fan(i, shown.length);
          const el = h('span', {
            class: 'pf-note',
            style: `--x0:${f.x}px;--y0:${f.y}px;--r0:${f.r}deg;--s0:${f.s};--o0:${f.o};--x1:${(f.x * 1.4).toFixed(1)}px;--y1:${f.y - 8}px;--r1:${(f.r * 1.3).toFixed(1)}deg;--s1:${(f.s * 1.02).toFixed(3)};--o1:${Math.min(1, f.o + 0.18)};z-index:${f.z}`,
          }, note(e));
          return { el, f };
        });
        const photos = y.events.reduce((s, e) => s + e.photos.length, 0);
        const btn = h('button', { type: 'button', class: 'pf', 'aria-haspopup': 'dialog', 'aria-label': `${y.year} album, ${plural(y.events.length, 'event')}` },
          h('span', { class: 'pf-back' }),
          h('span', { class: 'pf-files' }, minis.map((m) => m.el)),
          h('span', { class: 'pf-lid' },
            h('span', { class: 'pf-title', text: y.year }),
            h('span', { class: 'pf-meta' }, h('span', { text: plural(y.events.length, 'event') }), h('span', { text: plural(photos, 'photo') }))));
        const fo = { y, btn, minis, hover: false, focus: false };
        const sync = () => btn.classList.toggle('is-open', fo.hover || fo.focus || Boolean(ov && ov.fo === fo));
        fo.sync = sync;
        btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { fo.hover = true; sync(); } });
        btn.addEventListener('pointerleave', () => { fo.hover = false; sync(); });
        btn.addEventListener('focus', () => { fo.focus = true; sync(); });
        btn.addEventListener('blur', () => { fo.focus = false; sync(); });
        btn.addEventListener('click', () => expand(y.year));
        folders.set(y.year, fo);
        row.append(btn);
      });
      root.append(pageHead('', 'Album'), h('p', { class: 'pf-hint', text: 'Open a year, then pick an event.' }), row);
      page = { folders };
    }

    /* ── 2) 폴더 열기: 포스트잇이 폴더에서 날아와 크게 놓입니다 ── */
    function expand(year) {
      const fo = page && page.folders.get(String(year));
      if (!fo) return false;
      if (ov) { if (ov.fo === fo) return true; destroy(true); }
      const y = fo.y;
      const photos = y.events.reduce((s, e) => s + e.photos.length, 0);
      const notes = y.events.map((e, i) => {
        const b = note(e, 'button');
        b.type = 'button';
        b.classList.add('pfo-note');
        b.addEventListener('click', () => pick(i));
        return b;
      });
      const el = {
        scrim: h('button', { type: 'button', class: 'pfo-scrim', tabindex: '-1', 'aria-label': 'Close' }),
        title: h('h2', { class: 'pfo-title', id: 'pfoTitle', text: y.year }),
        sub: h('p', { class: 'pfo-sub', text: `${plural(y.events.length, 'event')} · ${plural(photos, 'photo')}` }),
        back: h('button', { type: 'button', class: 'pfo-back', hidden: 'hidden', text: '← All events' }),
        x: h('button', { type: 'button', class: 'pfo-x', 'aria-label': `Close ${y.year}`, text: '✕' }),
        grid: h('div', { class: 'pfo-grid' }, notes),
        slot: h('div', { class: 'pfo-slot' }),
        lines: h('div', { class: 'pfo-lines' }),
        box: h('div', { class: 'csw-box' }),
        count: h('span', { class: 'csw-count' }),
        prev: h('button', { type: 'button', class: 'csw-nav', 'aria-label': 'Previous photo', text: '←' }),
        next: h('button', { type: 'button', class: 'csw-nav', 'aria-label': 'Next photo', text: '→' }),
        thumbs: h('div', { class: 'csw-thumbs' }),
      };
      el.stage = h('div', { class: 'csw' }, el.box);
      el.view = h('div', { class: 'pfo-view' }, el.stage, h('div', { class: 'csw-bar' }, el.prev, el.count, el.next), el.thumbs);
      el.detail = h('div', { class: 'pfo-detail', hidden: 'hidden' }, h('aside', { class: 'pfo-side' }, el.slot, el.lines), el.view);
      el.body = h('div', { class: 'pfo-body' }, el.grid, el.detail);
      el.panel = h('div', { class: 'pfo-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pfoTitle' },
        h('header', { class: 'pfo-head' }, h('div', null, el.title, el.sub), h('div', { class: 'pfo-actions' }, el.back, el.x)), el.body);
      el.root = h('div', { class: 'pfo' }, el.scrim, el.panel);

      const ac = new AbortController();
      const others = [...document.body.children].filter((n) => !n.inert);
      ov = { fo, y, el, notes, mode: 'events', busy: false, sel: -1, ac, others, cards: [], order: [], step: { x: 34, y: 26, z: 70 }, drag: null };
      const me = ov;
      fo.sync();
      fo.btn.classList.add('is-expanded');
      others.forEach((n) => { n.inert = true; }); // 창이 열려 있는 동안 뒤의 페이지는 쓸 수 없습니다
      document.body.append(el.root);
      document.body.classList.add('is-locked');

      // 날아오기: 큰 포스트잇을 폴더 안 작은 포스트잇 자리에 겹쳐 놓았다가 제자리로 보냅니다
      if (!reduceMotion) {
        notes.forEach((b, i) => {
          const m = fo.minis[i];
          const from = center(m ? m.el : fo.btn), to = center(b);
          b.style.transition = 'none';
          b.style.transform = `translate(${(from[0] - to[0]).toFixed(1)}px, ${(from[1] - to[1]).toFixed(1)}px) rotate(${m ? (m.f.r * 1.3).toFixed(1) : 0}deg) scale(${(MINI * (m ? m.f.s : 0.8)).toFixed(3)})`;
          if (!m) b.style.opacity = '0';
        });
        void el.root.offsetWidth;
        notes.forEach((b, i) => { b.style.transition = ''; b.style.transitionDelay = `${i * 40}ms`; b.style.transform = ''; b.style.opacity = ''; });
        setTimeout(() => { if (ov === me) notes.forEach((b) => { b.style.transitionDelay = ''; }); }, 900);
      }
      el.root.classList.add('is-in');

      el.scrim.addEventListener('click', close, ac);
      el.x.addEventListener('click', close, ac);
      el.back.addEventListener('click', back, ac);
      el.prev.addEventListener('click', () => turn(-1), ac);
      el.next.addEventListener('click', () => turn(1), ac);
      document.addEventListener('keydown', (e) => {
        if (ov !== me || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'Escape') { e.preventDefault(); if (ov.mode === 'photos') back(); else close(); }
        if (ov.mode !== 'photos') return;
        if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
      }, ac);
      window.addEventListener('resize', () => { if (ov === me && ov.mode === 'photos') { sizeStack(); apply(); } }, ac);
      el.x.focus({ preventScroll: true });
      return true;
    }

    /* ── 3) 행사 고르기: 고른 포스트잇만 남고 나머지는 왼쪽으로 빠집니다 ── */
    function pick(i) {
      if (!ov || ov.busy || ov.mode !== 'events') return;
      const me = ov, { el, notes } = ov;
      ov.busy = true;
      ov.sel = i;
      const chosen = notes[i];
      chosen.classList.add('is-picked');
      let k = 0;
      notes.forEach((b, j) => { if (j !== i) { b.style.transitionDelay = `${k++ * 45}ms`; b.classList.add('is-out'); } });
      setTimeout(() => {
        if (ov !== me) return;
        const e = ov.y.events[i];
        const from = chosen.getBoundingClientRect();
        el.grid.hidden = true;
        el.detail.hidden = false;
        el.back.hidden = false;
        el.slot.append(chosen);
        el.lines.replaceChildren(...(e.ev.lines || []).map((t) => h('p', { text: t })));
        el.sub.textContent = e.ev.title;
        buildStack(e);
        flip(chosen, from);
        ov.mode = 'photos';
        el.root.classList.add('is-photos');
        setTimeout(() => { if (ov === me) ov.busy = false; }, 500);
      }, reduceMotion ? 0 : 380 + (notes.length - 2) * 45);
    }

    // 사진 더미에서 포스트잇 목록으로 돌아갑니다
    function back() {
      if (!ov || ov.busy || ov.mode !== 'photos') return;
      const me = ov, { el, notes } = ov;
      ov.busy = true;
      el.root.classList.remove('is-photos');
      el.detail.classList.add('is-leaving');
      setTimeout(() => {
        if (ov !== me) return;
        const chosen = notes[ov.sel];
        const from = chosen.getBoundingClientRect();
        el.detail.hidden = true;
        el.detail.classList.remove('is-leaving');
        el.back.hidden = true;
        el.grid.hidden = false;
        el.grid.insertBefore(chosen, el.grid.children[ov.sel] || null);
        const photos = ov.y.events.reduce((s, e) => s + e.photos.length, 0);
        el.sub.textContent = `${plural(ov.y.events.length, 'event')} · ${plural(photos, 'photo')}`;
        el.box.replaceChildren();
        el.thumbs.replaceChildren();
        ov.cards = [];
        flip(chosen, from);
        chosen.classList.remove('is-picked');
        let k = 0;
        notes.forEach((b, j) => { if (j !== ov.sel) { b.style.transitionDelay = `${k++ * 45}ms`; b.classList.remove('is-out'); } });
        ov.mode = 'events';
        ov.sel = -1;
        setTimeout(() => { if (ov === me) { ov.busy = false; notes.forEach((b) => { b.style.transitionDelay = ''; }); chosen.focus({ preventScroll: true }); } }, 520);
      }, reduceMotion ? 0 : 200);
    }

    // 자리를 옮긴 요소가 예전 자리에서부터 미끄러져 오게 합니다
    function flip(node, from) {
      if (reduceMotion) return;
      const to = node.getBoundingClientRect();
      node.style.transition = 'none';
      node.style.transitionDelay = '';
      node.style.transform = `translate(${(from.left - to.left).toFixed(1)}px, ${(from.top - to.top).toFixed(1)}px) scale(${(from.width / Math.max(to.width, 1)).toFixed(4)})`;
      void node.offsetWidth;
      node.style.transition = '';
      node.style.transform = '';
    }

    /* ── 사진 더미 (card swap): 순서만 기억하고, 순서가 곧 자리입니다 ── */
    const slot = (k) => `translate3d(${(k * ov.step.x).toFixed(1)}px, ${(-k * ov.step.y).toFixed(1)}px, ${(-k * ov.step.z).toFixed(1)}px) skewY(${k ? 6 : 0}deg)`;

    function buildStack(e) {
      const me = ov, { el } = ov;
      const n = e.photos.length;
      ov.order = e.photos.map((_, k) => k);
      ov.cards = e.photos.map((src, k) => {
        const img = h('img', { class: 'csw-img', alt: `${e.ev.title}, photo ${k + 1}`, draggable: 'false', decoding: 'async' });
        const card = h('div', { class: 'csw-card is-pre' }, img);
        img.addEventListener('load', () => {
          if (img.naturalWidth) card.style.setProperty('--a', clamp(img.naturalWidth / img.naturalHeight, 0.56, 1.78).toFixed(4));
        });
        img.addEventListener('error', () => { if (!card.dataset.full) { card.dataset.full = '1'; img.src = src; } });
        img.src = thumbUrl(src); // 작은 사진을 먼저 보여 주고, 앞쪽으로 오면 원본으로 바꿉니다
        card.addEventListener('pointerdown', (ev) => grab(ev, k));
        return card;
      });
      el.box.replaceChildren(...ov.cards);
      el.thumbs.replaceChildren(...e.photos.map((src, k) => {
        const b = h('button', { type: 'button', class: 'csw-tb', 'aria-label': `Photo ${k + 1} of ${n}` }, thumbImg(src));
        b.addEventListener('click', () => show(k));
        return b;
      }));
      [el.prev, el.next].forEach((b) => { b.hidden = n < 2; });
      sizeStack();
      apply();
      // 뒤에 있는 사진부터 한 장씩 들어옵니다
      const V = Math.min(n, 4);
      ov.cards.forEach((card, i) => {
        const k = ov.order.indexOf(i);
        setTimeout(() => { if (ov === me) card.classList.remove('is-pre'); }, reduceMotion ? 0 : 260 + Math.max(0, V - 1 - k) * 90);
      });
    }

    // 화면에 맞춰 사진 크기를 정합니다 (긴 변 = --L)
    function sizeStack() {
      const { el } = ov;
      const availW = el.view.clientWidth, availH = el.body.clientHeight - 150;
      let L = clamp(Math.min(availH - 100, availW - 130), 200, 580);
      const f = clamp(L / 330, 1, 1.5);
      ov.step = { x: Math.min(34 * f, availW * 0.07), y: 26 * f, z: 70 * f }; // 좁은 화면에서는 옆으로 덜 밀어 사진을 더 크게 보여 줍니다
      L = clamp(Math.min(availH - 3 * ov.step.y, availW - 3 * ov.step.x), 200, 580);
      el.stage.style.setProperty('--L', `${Math.round(L)}px`);
      el.stage.style.setProperty('--sx', `${(3 * ov.step.x).toFixed(0)}px`);
      el.stage.style.setProperty('--sy', `${(3 * ov.step.y).toFixed(0)}px`);
    }

    function upgrade(i) {
      const card = ov.cards[i], src = ov.y.events[ov.sel].photos[i];
      if (card.dataset.full) return;
      card.dataset.full = '1';
      const im = new Image();
      im.onload = () => { card.firstElementChild.src = src; };
      im.src = src;
    }

    function apply() {
      const { el, cards, order } = ov;
      const n = cards.length, V = Math.min(n, 4);
      cards.forEach((card, i) => {
        const k = order.indexOf(i);
        card.style.zIndex = String(n - k);
        card.style.transform = slot(Math.min(k, V - 1));
        card.style.opacity = k < V ? '1' : '0';
        card.classList.toggle('is-front', k === 0);
        if (k <= V || k === n - 1) upgrade(i);
      });
      const cur = order[0];
      el.count.textContent = `${pad(cur + 1)} / ${pad(n)}`;
      [...el.thumbs.children].forEach((b, k) => {
        b.classList.toggle('on', k === cur);
        if (k === cur && el.thumbs.scrollWidth > el.thumbs.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
    }
    // 다음 사진: 맨 앞 사진이 맨 뒤로 갑니다. 이전 사진: 맨 뒤 사진이 앞으로 옵니다
    function turn(dir) {
      if (!ov || ov.mode !== 'photos' || ov.order.length < 2) return;
      const o = ov.order;
      ov.order = dir > 0 ? [...o.slice(1), o[0]] : [o[o.length - 1], ...o.slice(0, -1)];
      apply();
    }
    function show(i) {
      if (!ov || ov.mode !== 'photos') return;
      const at = ov.order.indexOf(i);
      ov.order = [...ov.order.slice(at), ...ov.order.slice(0, at)];
      apply();
    }

    // 맨 앞 사진을 끌기: 멀리 끌거나 빠르게 던지면 뒤로 가고, 아니면 제자리로 돌아옵니다
    function grab(ev, i) {
      if (!ov || ev.button || ov.order[0] !== i || ov.drag || ov.cards[i].classList.contains('is-pre')) return;
      const me = ov, card = ov.cards[i];
      const d = ov.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, t: performance.now() };
      try { card.setPointerCapture(ev.pointerId); } catch (err) { /* 잡을 수 없으면 그냥 둡니다 */ }
      const rub = (v) => 160 * Math.tanh(v / 160);
      const mv = (e) => {
        if (e.pointerId !== d.id || ov !== me) return;
        d.dx = e.clientX - d.x; d.dy = e.clientY - d.y;
        if (Math.hypot(d.dx, d.dy) < 4) return;
        const x = rub(d.dx), y = rub(d.dy);
        card.style.transition = 'none';
        card.style.transform = `${slot(0)} translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(x * 0.05).toFixed(2)}deg)`;
      };
      const up = (e) => {
        if (e.pointerId !== d.id) return;
        card.removeEventListener('pointermove', mv);
        card.removeEventListener('pointerup', up);
        card.removeEventListener('pointercancel', up);
        if (ov !== me) return;
        ov.drag = null;
        card.style.transition = '';
        const far = Math.hypot(d.dx, d.dy);
        const quick = far / Math.max(1, performance.now() - d.t) > 0.6;
        if (e.type !== 'pointercancel' && (far < 6 || far > 70 || (quick && far > 24))) turn(1); else apply();
      };
      card.addEventListener('pointermove', mv);
      card.addEventListener('pointerup', up);
      card.addEventListener('pointercancel', up);
    }

    /* ── 닫기 ── */
    function close() {
      if (!ov || ov.closing) return;
      const me = ov, { el, notes, fo } = ov;
      ov.closing = true;
      el.root.classList.remove('is-in');
      if (ov.mode === 'events' && !reduceMotion) { // 포스트잇이 폴더로 날아 돌아갑니다
        notes.forEach((b, i) => {
          const m = fo.minis[i];
          const from = center(m ? m.el : fo.btn), to = center(b);
          b.style.transitionDelay = `${i * 25}ms`;
          b.style.transform = `translate(${(from[0] - to[0]).toFixed(1)}px, ${(from[1] - to[1]).toFixed(1)}px) rotate(${m ? (m.f.r * 1.3).toFixed(1) : 0}deg) scale(${(MINI * (m ? m.f.s : 0.8)).toFixed(3)})`;
          if (!m) b.style.opacity = '0';
        });
      } else {
        el.root.classList.add('is-fading');
      }
      setTimeout(() => { if (ov === me) destroy(false); }, reduceMotion ? 0 : ov.mode === 'events' ? 520 : 240);
    }

    function destroy(silent) {
      if (!ov) return;
      const { el, fo, ac, others } = ov;
      ov = null;
      ac.abort();
      el.root.remove();
      others.forEach((n) => { n.inert = false; });
      document.body.classList.remove('is-locked');
      fo.btn.classList.remove('is-expanded');
      fo.sync();
      if (silent) return;
      if (/^#\/?album\/./.test(location.hash)) history.replaceState(null, '', '#/album');
      fo.focus = false;
      fo.btn.focus({ preventScroll: true });
      fo.focus = false; // 닫고 돌아온 폴더는 다시 펼쳐 두지 않습니다
      fo.sync();
    }

    return {
      render,
      // #/album/2026 → 그 해 폴더를 엽니다
      goYear(year) {
        if (!page || !page.folders.has(String(year))) return false;
        if (ov && ov.fo === page.folders.get(String(year))) return true;
        requestAnimationFrame(() => expand(year));
        return true;
      },
      unmount() { destroy(true); page = null; },
    };
  })();

  /* ───────── 스크롤 강조 ─────────
     화면 가운데(강조선)에 가까운 블록일수록 크고 또렷하게, 멀수록 작고 흐리게 보여 줍니다.
     맨 위와 맨 아래 블록은 화면 가운데까지 올 수 없으므로, 그 구간에서는 강조선이 블록 쪽으로 마중 나갑니다. */
  const focus = (() => {
    let items = [];
    let dirty = true;
    const mark = () => { dirty = true; };
    window.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    fontsReady.then(mark);
    if ('ResizeObserver' in window) new ResizeObserver(mark).observe(pageView);

    Motion.register({
      frame() {},
      render() {
        if (!dirty || !items.length || pageView.hidden) return;
        dirty = false;
        const vh = window.innerHeight;
        const top = $('.site-header').getBoundingClientRect().bottom;
        const mid = top + (vh - top) / 2;
        const sy = window.scrollY;
        const maxScroll = Math.max(document.documentElement.scrollHeight - vh, 0);
        // 각 블록의 가운데 위치 (문서 기준). 가운데를 기준으로 커지고 작아지므로 크기가 바뀌어도 이 값은 그대로입니다
        const centers = items.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 + sy; });
        const a = centers[0];
        const b = centers[centers.length - 1];

        let line = sy + mid; // 강조선 (문서 기준)
        if (a < mid) {
          const ramp = Math.max(Math.min((mid - a) * 1.1, maxScroll * 0.6), 1);
          line = a + (sy + mid - a) * clamp(sy / ramp, 0, 1);
        }
        if (b > maxScroll + mid) {
          const ramp = Math.max(Math.min((b - maxScroll - mid) * 1.1, maxScroll * 0.6), 1);
          line += (b - line) * clamp(1 - (maxScroll - sy) / ramp, 0, 1);
        }
        const fall = clamp(vh * 0.34, 200, 340);
        const still = maxScroll < 4; // 스크롤할 것이 없는 짧은 페이지는 전부 또렷하게
        const fallTl = clamp(vh * 0.18, 120, 170); // 연혁은 줄 간격이 좁아서, 가운데 한 줄만 진해지도록 범위를 좁힙니다
        items.forEach((el, i) => {
          const tl = el.classList.contains('tl-item');
          let f = still ? 1 : 1 - clamp(Math.abs(centers[i] - line) / (tl ? fallTl : fall), 0, 1);
          f = f * f * (3 - 2 * f);
          // 연혁은 CSS 가 --f (0~1) 를 받아 동그라미·연도·내용을 살짝만 바꿉니다
          if (tl) { el.style.setProperty('--f', f.toFixed(3)); return; }
          el.style.transform = `scale(${(0.86 + 0.14 * f).toFixed(4)})`;
          el.style.opacity = (0.4 + 0.6 * f).toFixed(3);
        });
      },
    });

    return {
      refresh() { items = [...pageView.querySelectorAll('.focus-item')]; dirty = true; },
    };
  })();

  /* ───────── 페이지 이동 (데모용 간이 방식: 주소 뒤의 #/이름) ───────── */
  const ROUTES = {
    members: { nav: 'members', render: renderMembers },
    professor: { nav: 'members', render: renderProfessor },
    students: { nav: 'members', render: renderStudents },
    alumni: { nav: 'members', render: renderAlumni },
    publication: { nav: 'publication', render: renderPublication },
    project: { nav: 'project', render: renderProject },
    award: { nav: 'award', render: renderAward },
    album: { nav: 'album', render: renderAlbum },
  };
  const navLinks = [...document.querySelectorAll('.nav-link')];

  function renderRoute() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const route = ROUTES[parts[0]];
    const key = route ? parts[0] : '';
    const sub = route && key !== 'album' ? parts[1] || '' : ''; // 앨범의 뒷부분은 연도라서 따로 처리합니다
    const view = sub ? `${key}/${sub}` : key;
    const changed = view !== currentView;

    if (changed) {
      currentView = view;
      currentKey = key;
      homeView.hidden = Boolean(route);
      pageView.hidden = !route;
      window.albumHall.unmount(); // 3D 복도가 열려 있었다면 닫습니다
      albumDesk.unmount(); // 열려 있던 폴더 창도 닫습니다
      pageView.replaceChildren();
      if (route) {
        pageView.className = `view page-view page-${key}`;
        route.render(pageView, sub);
        focus.refresh();
      } else {
        roll.measure();
        measure();
      }
      navLinks.forEach((a) => {
        if (a.dataset.route === (route ? route.nav : '')) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      window.scrollTo(0, 0);
    }

    // #/album/2026 처럼 연도가 붙으면: Formal mode는 그 해 폴더를 열고, Game mode는 복도에서 그 해 사진 앞으로 걸어갑니다
    if (key === 'album' && parts[1]) {
      const ok = isFormal() ? albumDesk.goYear(parts[1]) : window.albumHall.goYear(parts[1]);
      if (!ok) location.replace('#/album');
    }
  }
  /* ───────── 펼침 메뉴 (MEMBERS · PUBLICATION · PROJECT · AWARD · ALBUM) ───────── */
  const menuItems = [...document.querySelectorAll('.nav-item.has-menu')];
  const noHover = window.matchMedia('(hover: none)');

  function closeMenu(item) {
    item.classList.remove('is-open');
    item.classList.add('is-suppressed'); // 마우스가 메뉴 밖으로 나갈 때까지 접어 둡니다
    if (item.contains(document.activeElement)) document.activeElement.blur();
  }
  menuItems.forEach((item) => {
    $('.nav-link', item).addEventListener('click', (e) => {
      // 마우스가 있으면: 누르는 즉시 그 페이지 전체로 이동하고 메뉴는 접습니다
      // 터치 기기면: 처음 누르면 메뉴가 열리고, 한 번 더 누르면 이동합니다
      if (!noHover.matches || item.classList.contains('is-open')) { closeMenu(item); return; }
      e.preventDefault();
      menuItems.forEach((other) => other.classList.remove('is-open', 'is-suppressed'));
      item.classList.add('is-open');
    });
    // 하위 메뉴를 누르면 페이지로 이동하면서 메뉴가 접힙니다
    item.querySelectorAll('.mega-item').forEach((a) => a.addEventListener('click', () => closeMenu(item)));
    item.addEventListener('pointerleave', () => item.classList.remove('is-suppressed'));
    item.addEventListener('focusin', () => item.classList.remove('is-suppressed'));
  });
  document.addEventListener('pointerdown', (e) => {
    menuItems.forEach((item) => { if (!item.contains(e.target)) item.classList.remove('is-open'); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    menuItems.forEach((item) => { if (item.matches(':hover, :focus-within, .is-open')) closeMenu(item); });
  });

  /* ───────── 홈 아래쪽 수상 캐러셀: 드래그하면 하나씩 강조됩니다 ───────── */
  const carousel = $('#carousel');
  const track = $('#carouselTrack');
  const cards = DATA.awards['International Competition'].map((a, i) => {
    const li = h('li', { class: 'award-card', role: 'option', id: `award-${i}` },
      h('span', { class: 'award-event', text: a.event }),
      h('span', { class: 'award-result', text: a.result }));
    track.appendChild(li);
    return li;
  });
  const N = cards.length;

  let pos = 0;        // 지금 가운데에 있는 카드 번호 (드래그 중에는 소수)
  let target = 0;
  let stepPx = 110;   // 카드 사이 간격(px)
  let animRaf = 0;

  // 목록이 끝없이 이어지도록 거리를 -N/2 ~ N/2 범위로 접습니다
  const wrap = (d) => {
    const m = ((d % N) + N) % N;
    return m > N / 2 ? m - N : m;
  };

  function render() {
    cards.forEach((card, i) => {
      const d = wrap(i - pos);
      const a = Math.abs(d);
      const near = Math.min(a, 1);                    // 가운데 → 바로 옆
      const far = Math.min(Math.max(a - 1, 0), 1);    // 바로 옆 → 그 바깥
      const y = Math.sign(d) * stepPx * (near + far * 0.5);
      const scale = 1 - 0.14 * near - 0.12 * far;
      const opacity = (1 - 0.4 * near) * (1 - far);
      const blur = 1.1 * near;
      card.style.transform = `translate(-50%, -50%) translateY(${y.toFixed(2)}px) scale(${scale.toFixed(4)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      card.style.zIndex = String(100 - Math.round(a * 10));
      card.style.visibility = a >= 2 ? 'hidden' : 'visible';
      const isActive = a < 0.5;
      card.setAttribute('aria-selected', String(isActive));
      if (isActive) carousel.setAttribute('aria-activedescendant', card.id);
    });
  }

  function measure() {
    const tallest = Math.max(...cards.map((c) => c.offsetHeight));
    if (tallest) stepPx = Math.round(tallest * 0.8);
    render();
  }

  function animateTo(t) {
    target = t;
    if (reduceMotion) { pos = target; render(); return; }
    if (animRaf) return;
    const tick = () => {
      pos += (target - pos) * 0.2;
      if (Math.abs(target - pos) < 0.002) {
        pos = target = ((target % N) + N) % N;
        animRaf = 0;
        render();
        return;
      }
      render();
      animRaf = requestAnimationFrame(tick);
    };
    animRaf = requestAnimationFrame(tick);
  }

  let dragging = false;
  let dragStartY = 0;
  let dragStartPos = 0;
  let dragMoved = 0;

  carousel.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    dragMoved = 0;
    dragStartY = e.clientY;
    dragStartPos = pos;
    cancelAnimationFrame(animRaf);
    animRaf = 0;
    carousel.setPointerCapture(e.pointerId);
    carousel.classList.add('is-dragging');
  });

  carousel.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dy = e.clientY - dragStartY;
    dragMoved = Math.max(dragMoved, Math.abs(dy));
    pos = dragStartPos - dy / stepPx;
    render();
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    carousel.classList.remove('is-dragging');

    if (dragMoved < 5) {
      // 드래그가 아니라 클릭: 누른 카드를 가운데로
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const card = hit && hit.closest ? hit.closest('.award-card') : null;
      const i = cards.indexOf(card);
      animateTo(i >= 0 ? Math.round(pos) + wrap(i - Math.round(pos)) : Math.round(pos));
      return;
    }
    // 조금만 끌어도 다음 카드로 넘어가게 합니다
    const moved = pos - dragStartPos;
    let t = Math.round(pos);
    if (t === Math.round(dragStartPos) && Math.abs(moved) > 0.12) t += Math.sign(moved);
    animateTo(t);
  }
  carousel.addEventListener('pointerup', endDrag);
  carousel.addEventListener('pointercancel', endDrag);

  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); animateTo(Math.round(target) + 1); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); animateTo(Math.round(target) - 1); }
  });

  window.addEventListener('resize', measure);
  fontsReady.then(() => { measure(); roll.measure(); });

  window.addEventListener('hashchange', renderRoute);
  renderRoute();
})();
