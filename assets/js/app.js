/* YOUNEUNBI STUDIO — front-end
   1) data → hero, archive, reel  2) one rAF loop (Lenis + scroll reads)  3) album / viewer / lightbox */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { if (a === undefined) a = 0; if (b === undefined) b = 1; return Math.min(b, Math.max(a, v)); };
  var range = function (v, a, b) { return clamp((v - a) / (b - a)); };

  var DATA = null;
  var ALBUM = {};
  var lenis = null;
  var els = {};

  /* ─────────────────────────────── boot */
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    els.hero = $('.hero');
    els.stage = $('#heroStage');
    els.cards = $('#heroCards');
    els.heroIdx = $('#heroIdx');
    els.topbar = $('#topbar');
    els.tabs = $('#tabs');
    els.folders = $('#folders');
    els.reel = $('#selection');
    els.reelTrack = $('#reelTrack');
    els.reelNow = $('#reelNow');
    els.reelTotal = $('#reelTotal');
    els.reelBar = $('#reelBar');

    setupLenis();

    fetch('assets/data/archive.json')
      .then(function (r) { if (!r.ok) throw new Error('archive'); return r.json(); })
      .then(function (d) {
        DATA = d;
        d.albums.forEach(function (a) { ALBUM[a.id] = a; });
        buildHero(d);
        buildArchive(d);
        buildReel(d);
        bindAlbum();
        bindLightbox();
        bindRate();
        bindForm();
        routeFromHash(false);
        requestAnimationFrame(function () { document.body.classList.add('is-ready'); });
        startLoop();
      })
      .catch(function () {
        document.body.classList.add('is-ready');
        if (els.folders) els.folders.innerHTML = '<p class="folder__empty">아카이브를 불러오지 못했습니다. 새로고침해 주세요.</p>';
      });

    watchReveals();
    bindKeyboard();
    if (!reduced) setTimeout(function () { document.body.classList.add('is-ready'); }, 2400);
    window.addEventListener('resize', measure, { passive: true });
    measure();
  }

  /* ─────────────────────────────── smooth scroll */
  function setupLenis() {
    if (reduced || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1, touchMultiplier: 1.6, smoothWheel: true });
  }

  function startLoop() {
    if (!window.requestAnimationFrame) return;
    function frame(t) {
      if (lenis) lenis.raf(t);
      update();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ─────────────────────────────── hero */
  function buildHero(d) {
    var slides = d.hero || [];
    slides.forEach(function (id, i) {
      var s = document.createElement('div');
      s.className = 'hero__slide' + (i === 0 ? ' is-on' : '');
      var img = document.createElement('img');
      img.src = 'assets/images/hero/' + id + '.webp';
      img.alt = '';
      img.decoding = 'async';
      if (i === 0) { img.setAttribute('fetchpriority', 'high'); } else { img.loading = 'lazy'; }
      s.appendChild(img);
      els.stage.appendChild(s);
    });
    els.slides = $$('.hero__slide', els.stage);
    els.heroIdx.textContent = '01 / ' + pad(slides.length);
    if (!reduced && els.slides.length > 1) cycleSlides();

    buildCards(d.cards || []);
  }

  var slideI = 0, slideTimer = null;
  function cycleSlides() {
    slideTimer = setInterval(function () {
      if (document.hidden || window.scrollY > window.innerHeight * 1.3) return;
      els.slides[slideI].classList.remove('is-on');
      slideI = (slideI + 1) % els.slides.length;
      els.slides[slideI].classList.add('is-on');
      els.heroIdx.textContent = pad(slideI + 1) + ' / ' + pad(els.slides.length);
    }, 5200);
  }

  function buildCards(pool) {
    if (!pool.length) return;
    var picks = [], seen = {};
    shuffle(pool.slice()).forEach(function (id) {
      var p = id.split('-')[0];
      if (!seen[p] && picks.length < 3) { seen[p] = 1; picks.push(id); }
    });
    var timers = [0, 1150, 2200];
    picks.forEach(function (startId, i) {
      var card = document.createElement('div');
      card.className = 'pcard';
      var frame = document.createElement('div');
      frame.className = 'pcard__frame';
      var cap = document.createElement('span');
      cap.className = 'pcard__cap';
      card.appendChild(frame);
      card.appendChild(cap);
      els.cards.appendChild(card);

      var poolCopy = pool.slice();
      var cur = startId;
      putCard(frame, cap, cur, i);
      poolCopy.splice(poolCopy.indexOf(cur), 1);

      if (reduced) return;
      setTimeout(function () {
        setInterval(function () {
          if (document.hidden) return;
          var next = poolCopy.shift();
          poolCopy.push(cur);
          /* keep the collection names on screen different from each other */
          var tries = 0;
          while (tries++ < poolCopy.length && next.split('-')[0] === cur.split('-')[0]) {
            poolCopy.push(next);
            next = poolCopy.shift();
          }
          cur = next;
          putCard(frame, cap, cur, i);
        }, 3000 + i * 260);
      }, timers[i]);
    });
  }

  function putCard(frame, cap, id, n) {
    if (frame.dataset.id === id) return;
    frame.dataset.id = id;
    var img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = 'assets/images/thumb/' + id + '.webp';
    var done = function () {
      requestAnimationFrame(function () { img.classList.add('is-on'); });
      $$('img', frame).forEach(function (o) {
        if (o === img) return;
        o.classList.remove('is-on');
        setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 950);
      });
    };
    if (img.complete) done(); else img.addEventListener('load', done, { once: true });
    frame.appendChild(img);
    cap.innerHTML = '<b>' + pad((n || 0) + 1) + '</b>' + id.split('-')[0];
  }

  /* ─────────────────────────────── archive */
  var CATS = [];
  function buildArchive(d) {
    var order = ['ALL', 'FASHION SHOW', 'EDITORIAL', 'LOOKBOOK', 'COMMERCIAL', 'EVENT', 'GUESTS'];
    var counts = {};
    d.albums.forEach(function (a) { counts[a.category] = (counts[a.category] || 0) + 1; });
    CATS = order.filter(function (c) { return c === 'ALL' || counts[c]; });

    els.tabs.innerHTML = '';
    CATS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab' + (i === 0 ? ' is-on' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      b.dataset.cat = c;
      b.innerHTML = '<span class="tab__name">' + label(c) + '</span><span>' +
        pad(c === 'ALL' ? d.albums.length : counts[c]) + '</span>';
      b.addEventListener('click', function () {
        $$('.tab', els.tabs).forEach(function (o) { o.classList.remove('is-on'); o.setAttribute('aria-selected', 'false'); });
        b.classList.add('is-on'); b.setAttribute('aria-selected', 'true');
        renderFolders(d.albums.filter(function (a) { return c === 'ALL' || a.category === c; }));
      });
      els.tabs.appendChild(b);
    });
    renderFolders(d.albums);
  }

  function label(c) {
    return { 'ALL': '전체', 'FASHION SHOW': '패션쇼', 'EDITORIAL': '에디토리얼', 'LOOKBOOK': '룩북',
      'COMMERCIAL': '커머셜', 'EVENT': '이벤트', 'GUESTS': '게스트' }[c] || c;
  }

  function renderFolders(list) {
    els.folders.innerHTML = '';
    list.forEach(function (a, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'folder';
      b.setAttribute('aria-label', a.title + ' 컬렉션 열기, ' + a.images.length + '컷');
      var stack = document.createElement('div');
      stack.className = 'folder__stack';
      stack.innerHTML = '<span class="folder__sheet folder__sheet--1"></span>' +
        '<span class="folder__sheet folder__sheet--2"></span>' +
        '<span class="folder__cover"><img src="assets/images/thumb/' + a.cover + '.webp" alt="" loading="lazy" decoding="async"></span>';
      var cat = document.createElement('p'); cat.className = 'folder__cat'; cat.textContent = a.category;
      var idx = document.createElement('span'); idx.className = 'folder__idx'; idx.textContent = pad(i + 1);
      var t = document.createElement('p'); t.className = 'folder__title'; t.textContent = a.title;
      var m = document.createElement('p'); m.className = 'folder__meta';
      m.innerHTML = '<b>' + pad(a.images.length) + '</b>컷 · ' + a.subtitle;
      b.appendChild(stack); b.appendChild(idx); b.appendChild(cat); b.appendChild(t); b.appendChild(m);
      b.addEventListener('click', function () { openAlbum(a.id, 0, true); });
      els.folders.appendChild(b);
    });
  }

  /* ─────────────────────────────── reel */
  var reel = { p: 0, travel: 0, top: 0, h: 0, cards: [] };
  function buildReel(d) {
    var list = d.reel || [];
    els.reelTotal.textContent = pad(list.length);
    list.forEach(function (r, i) {
      var li = document.createElement('li');
      li.className = 'reel__card';
      li.innerHTML =
        '<div class="reel__frame"><img src="assets/images/thumb/' + r.id + '.webp" alt="' +
        (r.title + ' 촬영 컷') + '" loading="lazy" decoding="async" width="' + r.w + '" height="' + r.h + '"></div>' +
        '<div class="reel__cap"><b>' + r.title + '</b><i>' + pad(i + 1) + '</i></div>';
      els.reelTrack.appendChild(li);
    });
    reel.cards = $$('.reel__card', els.reelTrack);
    measure();
  }

  /* ─────────────────────────────── measure + loop */
  function measure() {
    reel.vw = window.innerWidth;
    reel.top = els.reel ? els.reel.offsetTop : 0;
    reel.h = els.reel ? els.reel.offsetHeight : 0;
    reel.vh = window.innerHeight;
    if (els.reelTrack) {
      reel.travel = Math.max(0, els.reelTrack.offsetLeft + els.reelTrack.scrollWidth - reel.vw * 0.94);
    }
    heroH = els.hero ? els.hero.offsetHeight : window.innerHeight;
  }

  var heroH = window.innerHeight;
  var lastPinned = null;
  var lastDark = null;

  function update() {
    var y = window.scrollY || window.pageYOffset || 0;

    /* header */
    var pinned = y > heroH * 0.72;
    if (pinned !== lastPinned) {
      els.topbar.classList.toggle('is-pinned', pinned);
      lastPinned = pinned;
    }
    if (els.reel) {
      var rr = els.reel.getBoundingClientRect();
      var overDark = rr.top <= 64 && rr.bottom >= 64;
      if (overDark !== lastDark) { els.topbar.classList.toggle('is-dark', overDark); lastDark = overDark; }
    }

    /* hero parallax + lift */
    if (!reduced && els.hero) {
      var hp = clamp(y / heroH, 0, 1);
      if (els.slides) {
        for (var i = 0; i < els.slides.length; i++) {
          els.slides[i].style.transform = 'translate3d(0,' + (hp * 62).toFixed(2) + 'px,0)';
        }
      }
      var lead = $('.hero__lead');
      if (lead) {
        lead.style.transform = 'translate3d(0,' + (-hp * 34).toFixed(2) + 'px,0)';
        lead.style.opacity = String(clamp(1 - hp * 1.5, 0, 1));
      }
      if (els.cards) els.cards.style.transform = 'translate3d(0,' + (-hp * 70).toFixed(2) + 'px,0)';
    }

    /* reel */
    if (reel.travel > 0 && els.reelTrack) {
      var p = range(y - reel.top, 0, Math.max(1, reel.h - reel.vh));
      var k = reduced ? 1 : range(p, 0.03, 0.97);
      if (!reduced) els.reelTrack.style.transform = 'translate3d(' + (-k * reel.travel).toFixed(2) + 'px,0,0)';
      if (els.reelBar) els.reelBar.style.transform = 'scaleX(' + k.toFixed(3) + ')';
      var nearest = 0;
      if (reel.cards.length) {
        var focus = reel.vw * 0.55, best = Infinity;
        for (var j = 0; j < reel.cards.length; j++) {
          var r = reel.cards[j].getBoundingClientRect();
          var off = (r.left + r.width / 2 - focus) / reel.vw;
          var a = clamp(Math.abs(off) * 1.7, 0, 1);
          reel.cards[j].style.opacity = String(1 - a * 0.62);
          var im = reel.cards[j].firstChild.firstChild;
          if (im) im.style.transform = 'translate3d(' + (off * -46).toFixed(1) + 'px,0,0) scale(1.16)';
          if (Math.abs(off) < best) { best = Math.abs(off); nearest = j; }
        }
      }
      if (els.reelNow) els.reelNow.textContent = pad(k <= 0.001 ? 1 : nearest + 1);
    }
  }

  /* ─────────────────────────────── reveals */
  function watchReveals() {
    var targets = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (t) { t.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    targets.forEach(function (t) { io.observe(t); });
    setTimeout(function () { targets.forEach(function (t) { t.classList.add('is-in'); }); }, 3000);
  }

  /* ─────────────────────────────── album */
  var alb = { id: null, i: 0, list: [] };

  function bindAlbum() {
    els.album = $('#album');
    els.albumScroll = $('#albumScroll');
    els.sheet = $('#sheet');
    els.albumTitle = $('#albumTitle');
    els.albumMeta = $('#albumMeta');
    els.albumCount = $('#albumCount');
    els.vImg = $('#vImg');
    els.vNow = $('#vNow');
    els.vTotal = $('#vTotal');
    els.vCap = $('#vCap');
    $('#albumClose').addEventListener('click', function () { closeAlbum(true); });
    $('#vPrev').addEventListener('click', function () { select(alb.i - 1); });
    $('#vNext').addEventListener('click', function () { select(alb.i + 1); });
    $('#vShot').addEventListener('click', function () { openLb(alb.i); });
    $('#vZoom').addEventListener('click', function () { openLb(alb.i); });
  }

  function openAlbum(id, index, push) {
    var a = ALBUM[id];
    if (!a) return;
    alb.id = id; alb.list = a.images; alb.i = clamp(index || 0, 0, a.images.length - 1);
    els.albumTitle.textContent = a.title;
    els.albumMeta.textContent = a.subtitle;
    els.albumCount.textContent = pad(a.images.length) + ' FRAMES';
    els.vTotal.textContent = pad(a.images.length);

    els.sheet.innerHTML = '';

    /* magazine spread: one large frame, two split frames, typewritten caption */
    var spread = document.createElement('div');
    spread.className = 'spread';
    var pos = (DATA && DATA.albums ? DATA.albums.indexOf(a) : 0) + 1;
    var notes = {
      dior: '빛이 떨어지는 자리에서 잡은 컷.', wingka: '백스테이지에서 런웨이까지.',
      rerhee: '서울패션위크, 무대 뒤의 표정.', youser: '옷의 선이 먼저 보이는 순간.',
      duckdive: '걸음마다 바뀌는 실루엣.', ajobyajo: '소재와 사람 사이.',
      doucan: '마지막 컷까지 같은 톤으로.', editorial: '지면을 위해 고른 프레임.',
      lookbook: '브랜드의 톤을 그대로.', commercial: '제품이 주인공인 프레임.',
      popup: '사람으로 가득한 하루.', public: '행사가 진행되는 속도 그대로.',
      concert: '조명이 바뀌는 타이밍에.', guests: '기다리던 순간들.'
    };
    var s1 = a.images[0], s2 = a.images[1] || s1, s3 = a.images[2] || s2;
    spread.innerHTML =
      '<div class="spread__main">' +
        '<svg class="spread__clip" viewBox="0 0 30 56" fill="none" aria-hidden="true">' +
          '<path d="M9.5 19V9.5a5.5 5.5 0 0 1 11 0V19" stroke="#A8A196" stroke-width="1.6"/>' +
          '<rect x="4" y="18" width="22" height="21" rx="2.5" fill="#161210"/>' +
          '<path d="M7.5 39v7.5a7.5 7.5 0 0 0 15 0V39" stroke="#A8A196" stroke-width="1.6"/>' +
        '</svg><span class="spread__tape"></span>' +
        '<img src="assets/images/view/' + s1.id + '.webp" alt="' + a.title + ' 대표 컷" loading="lazy" decoding="async">' +
      '</div>' +
      '<div class="spread__side">' +
        '<div class="spread__cell"><img src="assets/images/thumb/' + s2.id + '.webp" alt="" loading="lazy" decoding="async"><i>02</i></div>' +
        '<div class="spread__cell"><img src="assets/images/thumb/' + s3.id + '.webp" alt="" loading="lazy" decoding="async"><i>03</i></div>' +
        '<div class="spread__cap">' +
          '<p class="spread__idx">COLLECTION ' + pad(pos) + ' · ' + pad(a.images.length) + ' FRAMES</p>' +
          '<p class="spread__tw">' + a.title + ' / ' + a.subtitle + ' / SEOUL</p>' +
          '<p class="spread__note">' + (notes[a.id] || '') + '</p>' +
        '</div>' +
      '</div>';
    els.sheet.appendChild(spread);

    var grid = document.createElement('div');
    grid.className = 'sheet__grid';
    a.images.forEach(function (im, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'shot';
      b.setAttribute('aria-label', a.title + ' ' + (i + 1) + '번째 컷 보기');
      b.innerHTML = '<span class="shot__frame"><img src="assets/images/thumb/' + im.id + '.webp" alt="" loading="lazy" decoding="async"></span>' +
        '<span class="shot__no">' + pad(i + 1) + '</span>';
      b.addEventListener('click', function () { select(i, true); });
      grid.appendChild(b);
    });
    els.sheet.appendChild(grid);

    els.album.hidden = false;
    els.album.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () { els.album.classList.add('is-open'); });
    if (lenis) lenis.stop();
    document.documentElement.style.overflow = 'hidden';
    els.albumScroll.scrollTop = 0;
    select(alb.i, false);

    if (push) history.pushState({ album: id }, '', '#/album/' + id);
    else history.replaceState({ album: id }, '', '#/album/' + id);
  }

  function closeAlbum(push) {
    if (!alb.id) return;
    els.album.classList.remove('is-open');
    els.album.setAttribute('aria-hidden', 'true');
    setTimeout(function () { els.album.hidden = true; }, 420);
    alb.id = null;
    if (lenis) lenis.start();
    document.documentElement.style.overflow = '';
    if (push !== false) history.replaceState({}, '', '#archive');
  }

  function select(i, scroll) {
    if (!alb.list.length) return;
    var n = alb.list.length;
    alb.i = ((i % n) + n) % n;
    var im = alb.list[alb.i];
    els.vImg.src = 'assets/images/view/' + im.id + '.webp';
    els.vImg.alt = ALBUM[alb.id].title + ' ' + (alb.i + 1) + '번째 컷';
    els.vNow.textContent = pad(alb.i + 1);
    els.vCap.textContent = ALBUM[alb.id].title + ' · ' + ALBUM[alb.id].subtitle;
    var shots = $$('.shot', els.sheet);
    shots.forEach(function (s, k) { s.classList.toggle('is-on', k === alb.i); });
    if (scroll && shots[alb.i]) {
      var s = shots[alb.i];
      var top = s.offsetTop - els.albumScroll.clientHeight * 0.35;
      els.albumScroll.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  /* ─────────────────────────────── lightbox */
  var lb = { i: 0 };
  function bindLightbox() {
    els.lb = $('#lb');
    els.lbImg = $('#lbImg');
    els.lbCap = $('#lbCap');
    $('#lbClose').addEventListener('click', closeLb);
    $('#lbPrev').addEventListener('click', function () { lbShow(lb.i - 1); });
    $('#lbNext').addEventListener('click', function () { lbShow(lb.i + 1); });
    els.lb.addEventListener('click', function (e) { if (e.target === els.lb) closeLb(); });
  }
  function openLb(i) {
    if (!alb.id) return;
    els.lb.hidden = false;
    els.lb.setAttribute('aria-hidden', 'false');
    lbShow(i);
  }
  function lbShow(i) {
    var n = alb.list.length;
    lb.i = ((i % n) + n) % n;
    var im = alb.list[lb.i];
    els.lbImg.src = 'assets/images/view/' + im.id + '.webp';
    els.lbImg.alt = ALBUM[alb.id].title + ' ' + (lb.i + 1) + '번째 컷';
    els.lbCap.textContent = (lb.i + 1) + ' / ' + n + '  ·  ' + ALBUM[alb.id].title;
  }
  function closeLb() {
    els.lb.hidden = true;
    els.lb.setAttribute('aria-hidden', 'true');
  }

  /* ─────────────────────────────── keyboard + routing */
  function bindKeyboard() {
    document.addEventListener('keydown', function (e) {
      var lbOpen = els.lb && !els.lb.hidden;
      var albOpen = alb.id;
      if (e.key === 'Escape') {
        if (lbOpen) { closeLb(); return; }
        if (albOpen) { closeAlbum(true); return; }
      }
      if (!albOpen) return;
      if (e.key === 'ArrowRight') { lbOpen ? lbShow(lb.i + 1) : select(alb.i + 1); }
      if (e.key === 'ArrowLeft') { lbOpen ? lbShow(lb.i - 1) : select(alb.i - 1); }
    });

    window.addEventListener('popstate', function () { routeFromHash(true); });
  }

  function routeFromHash(animate) {
    var m = (location.hash || '').match(/^#\/album\/(.+)$/);
    if (m && ALBUM[m[1]]) {
      if (alb.id !== m[1]) openAlbum(m[1], 0, false);
    } else if (alb.id) {
      closeAlbum(false);
    }
    if (animate) return;
  }

  /* ─────────────────────────────── rate tabs */
  function bindRate() {
    var tabs = $$('.rate__tab');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (o) { o.classList.remove('is-on'); o.setAttribute('aria-selected', 'false'); });
        t.classList.add('is-on'); t.setAttribute('aria-selected', 'true');
        $$('.rate__view').forEach(function (v) {
          var on = v.id === 'rate-' + t.dataset.rate;
          v.classList.toggle('is-on', on);
          v.hidden = !on;
        });
      });
    });
  }

  /* ─────────────────────────────── contact (real mailto) */
  function bindForm() {
    var f = $('#cform');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#cf-name'), mail = $('#cf-mail');
      var ok = true;
      [name, mail].forEach(function (el) {
        var bad = !el.value.trim() || (el === mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
        el.parentNode.classList.toggle('is-bad', bad);
        if (bad) ok = false;
      });
      var hint = $('#cfHint');
      if (!ok) { hint.textContent = '이름과 이메일을 확인해 주세요.'; return; }
      var v = function (id) { return ($(id).value || '').trim(); };
      var purpose = v('#cf-purpose') || '촬영 문의';
      var body = [
        '이름 / 브랜드: ' + name.value.trim(),
        '이메일: ' + mail.value.trim(),
        '촬영 목적: ' + purpose,
        '희망 일정 · 소요 시간: ' + v('#cf-date'),
        '예산: ' + v('#cf-budget'),
        '',
        '레퍼런스 · 무드 · 기타:',
        v('#cf-note') || '-'
      ].join('\n');
      var href = 'mailto:youneunbi@gmail.com?subject=' + encodeURIComponent('[촬영 문의] ' + purpose + ' — ' + name.value.trim()) +
        '&body=' + encodeURIComponent(body);
      hint.textContent = '메일 앱이 열립니다. 전송 전에 내용을 확인해 주세요.';
      window.location.href = href;
    });
  }

  /* ─────────────────────────────── utils */
  function pad(n) { return String(n).padStart(2, '0'); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
})();
