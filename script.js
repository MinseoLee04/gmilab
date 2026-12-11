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
  $('#replayLoader').addEventListener('click', playLoader);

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
      el.append(word$, h('span', { class: 'n', 'aria-hidden': 'true', text: String(i + 1).padStart(2, '0') }));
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
      entryList(p.work, (block, text) => { block.textContent = text; }),
      h('h2', { class: 'section-title', text: 'International Research Collaboration' }),
      entryList(p.collaboration, (block, c) => {
        block.append(
          h('strong', { text: `${c.place}, ${c.period}` }),
          h('span', { class: 'entry-meta', text: `Topic: ${c.topic}` }),
          h('ol', { class: 'entry-sub' }, c.items.map((it) => h('li', { text: it }))));
      }));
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
    if (isFormal()) { albumSide.render(root); return; } // Formal mode: 행사 목록 사이드바 + 사진 보기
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

  /* ───────── 앨범 (Formal mode): Sidebar collapse (designbookmark) ─────────
     왼쪽 사이드바에 행사 목록이 있고, 고른 행사의 사진이 오른쪽에 나옵니다. 사이드바는 화살표를 누르면 작은 사진만 남는 줄로 접힙니다.
     원본과 같은 스프링을 씁니다: 폭(260, 24) · 화살표 뒤집기(300, 22) · 강조 칸(380, 28) · 이름표마다(300, 26).
     이름표는 열릴 때 위에서부터 0.04초 간격으로 들어오고, 닫힐 때는 한꺼번에 사라집니다. */
  const albumSide = (() => {
    const EVENTS = DATA.album.flatMap((y) => y.events.map((ev) => ({ ev, year: String(y.year), photos: ev.photos || [] })));
    const OPEN = 280;  // 펼친 폭
    const CLOSED = 64; // 접은 폭
    const W = S(OPEN, 260, 24);
    const R = S(0, 300, 22);
    const Y = S(0, 380, 28);
    const narrow = window.matchMedia('(max-width: 700px)');
    let st = null;  // 지금 화면에 그려진 앨범 (다른 페이지로 가면 null)
    let sel = 0;    // 고른 행사
    let open = true;

    function setOpen(o, instant) {
      open = o;
      W.t = o ? OPEN : CLOSED;
      R.t = o ? 0 : 1;
      if (instant) { W.x = W.t; W.v = 0; R.x = R.t; R.v = 0; }
      if (!st) return;
      st.col.setAttribute('aria-expanded', String(o));
      st.col.setAttribute('aria-label', o ? 'Collapse event list' : 'Expand event list');
      st.side.classList.toggle('is-open', o);
      st.labels.forEach((l, i) => {
        if (instant) { l.s.t = o ? 1 : 0; l.s.x = l.s.t; l.s.v = 0; }
        else if (o) after(0.06 + i * 0.04, () => { if (open) l.s.t = 1; });
        else l.s.t = 0;
      });
    }

    function show(k) {
      const e = EVENTS[sel];
      const n = e.photos.length;
      if (!st || !n) return;
      st.photo = ((k % n) + n) % n;
      const img = h('img', { class: 'alb-photo', src: e.photos[st.photo], alt: e.ev.title, draggable: 'false' });
      const old = st.stage.querySelector('.alb-photo.is-on');
      st.stage.prepend(img);
      void img.offsetWidth;
      img.classList.add('is-on');
      if (old) { old.classList.remove('is-on'); setTimeout(() => old.remove(), 400); }
      st.count.textContent = `${String(st.photo + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
      st.thumbs.forEach((b, i) => b.classList.toggle('on', i === st.photo));
    }

    function pick(i, instant) {
      sel = i;
      if (!st) return;
      const e = EVENTS[i];
      st.items.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); });
      st.date.textContent = e.ev.date;
      st.title.textContent = e.ev.title;
      st.lines.replaceChildren(...(e.ev.lines || []).map((t) => h('p', { text: t })));
      st.stage.querySelectorAll('.alb-photo').forEach((p) => p.remove());
      st.thumbs = e.photos.map((src, k) => {
        const b = h('button', { type: 'button', class: 'alb-tb', 'aria-label': `Photo ${k + 1}` },
          thumbImg(src));
        b.addEventListener('click', () => show(k));
        return b;
      });
      st.thumbBox.replaceChildren(...st.thumbs);
      st.nav.forEach((b) => { b.hidden = e.photos.length < 2; });
      show(0);
      // 행사가 바뀌면 제목과 사진이 다시 떠오릅니다
      st.main.classList.remove('is-in'); void st.main.offsetWidth; st.main.classList.add('is-in');
      Y.t = st.items[i].offsetTop;
      if (instant) { Y.x = Y.t; Y.v = 0; }
    }

    function render(root) {
      const labels = [];
      const lb = (cls, ...kids) => {
        const el = h('span', { class: `lb ${cls}` }, ...kids);
        labels.push({ el, s: S(1, 300, 26) });
        return el;
      };
      const col = h('button', { type: 'button', class: 'alb-col' });
      col.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg>';
      const top = h('div', { class: 'alb-top' }, lb('alb-brand', 'ALBUM'), col);
      const hl = h('span', { class: 'alb-hl', 'aria-hidden': 'true' });
      const list = h('div', { class: 'alb-list' }, hl);
      const items = [];
      let year = '';
      EVENTS.forEach((e, i) => {
        if (e.year !== year) { year = e.year; list.append(h('p', { class: 'alb-year' }, lb('', year))); }
        const b = h('button', { type: 'button', class: 'alb-it', title: e.ev.title },
          h('span', { class: 'alb-th' }, e.photos[0] ? thumbImg(e.photos[0]) : null),
          lb('alb-txt', h('span', { class: 'alb-t', text: e.ev.title }), h('span', { class: 'alb-d', text: e.ev.date })));
        b.addEventListener('click', () => { pick(i); if (narrow.matches && open) setOpen(false); });
        items.push(b);
        list.append(b);
      });
      const side = h('aside', { class: 'alb-side', 'aria-label': 'Events' }, top, list);

      const date = h('p', { class: 'alb-date' });
      const title = h('h1', { class: 'alb-title' });
      const lines = h('div', { class: 'alb-lines' });
      const count = h('span', { class: 'alb-count' });
      const prev = h('button', { type: 'button', class: 'alb-nav alb-prev', 'aria-label': 'Previous photo', text: '←' });
      const next = h('button', { type: 'button', class: 'alb-nav alb-next', 'aria-label': 'Next photo', text: '→' });
      const stage = h('div', { class: 'alb-stage', tabindex: '0', 'aria-label': 'Photos. Use the arrow keys to browse.' }, prev, next, count);
      const thumbBox = h('div', { class: 'alb-thumbs' });
      const main = h('section', { class: 'alb-main' }, h('header', { class: 'alb-head' }, date, title, lines), stage, thumbBox);

      prev.addEventListener('click', () => show(st.photo - 1));
      next.addEventListener('click', () => show(st.photo + 1));
      main.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { show(st.photo - 1); e.preventDefault(); }
        if (e.key === 'ArrowRight') { show(st.photo + 1); e.preventDefault(); }
      });
      col.addEventListener('click', () => setOpen(!open));

      root.append(h('div', { class: 'alb' }, h('div', { class: 'alb-rail' }, side), main));
      st = { side, col, hl, items, labels, main, date, title, lines, count, stage, thumbBox, thumbs: [], nav: [prev, next], photo: 0 };
      setOpen(!narrow.matches, true); // 좁은 화면에서는 접힌 채로 시작합니다
      pick(sel, true);
    }

    // #/album/2026 → 그 해의 첫 행사
    function goYear(year) {
      const i = EVENTS.findIndex((e) => e.year === String(year));
      if (i < 0) return false;
      if (EVENTS[sel].year !== String(year)) pick(i);
      return true;
    }

    Motion.register({
      frame(dt) {
        if (!st) return;
        step(W, dt); step(R, dt); step(Y, dt);
        st.labels.forEach((l) => step(l.s, dt));
      },
      render() {
        if (!st) return;
        if (!st.side.isConnected) { st = null; return; }
        st.side.style.width = `${W.x.toFixed(2)}px`;
        st.col.firstElementChild.style.transform = `rotate(${(180 * R.x).toFixed(2)}deg)`;
        st.col.style.right = `${(clamp(R.x, 0, 1) * 4).toFixed(2)}px`; // 접히면 화살표가 줄 가운데로 옵니다
        st.labels.forEach((l) => {
          const o = clamp(l.s.x, 0, 1);
          l.el.style.opacity = o.toFixed(3);
          l.el.style.transform = `translateX(${((1 - o) * -10).toFixed(2)}px)`;
        });
        Y.t = st.items[sel].offsetTop;
        st.hl.style.transform = `translateY(${Y.x.toFixed(2)}px)`;
      },
    });

    return { render, goYear };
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
        items.forEach((el, i) => {
          let f = still ? 1 : 1 - clamp(Math.abs(centers[i] - line) / fall, 0, 1);
          f = f * f * (3 - 2 * f);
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

    // #/album/2026 처럼 연도가 붙으면: Formal mode는 그 해의 첫 행사를 고르고, Game mode는 복도에서 그 해 사진 앞으로 걸어갑니다
    if (key === 'album' && parts[1]) {
      const ok = isFormal() ? albumSide.goYear(parts[1]) : window.albumHall.goYear(parts[1]);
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
