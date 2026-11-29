/* ============================================================
   YOUNEUNBI STUDIO — book portfolio
   magenta paper · hardcover covers · 3D page turns
   ============================================================ */
(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = n => String(n).padStart(2, '0');
  const view  = id => `assets/images/view/${id}.webp`;
  const thumb = id => `assets/images/thumb/${id}.webp`;

  const shelfGrid = $('#shelfGrid');
  const reader    = $('#reader');
  const stage     = $('#readerStage');
  const bookEl    = $('#book');
  const slotL     = $('#slotL');
  const slotR     = $('#slotR');
  const coverEl   = $('#bookCover');
  const coverFront= $('#coverFront');
  const readerBook= $('#readerBook');
  const pageNow   = $('#pageNow');
  const pageTotal = $('#pageTotal');
  const btnPrev   = $('#pagePrev');
  const btnNext   = $('#pageNext');
  const btnClose  = $('#readerClose');
  const btnContents = $('#readerContents');

  const lb     = $('#lb');
  const lbImg  = $('#lbImg');
  const lbCap  = $('#lbCap');
  const lbNow  = $('#lbNow');
  const lbTotal= $('#lbTotal');

  let DATA = null;
  let lastFocus = null;

  /* ── data helpers ─────────────────────────────────────── */
  const chapterById = id => DATA.chapters.find(c => c.id === id);
  const bookChapters = book => book.sections.flatMap(s => s.chapters.map(chapterById)).filter(Boolean);
  const bookFrames = book => bookChapters(book).reduce((n, c) => n + c.images.length, 0);

  /* ── shelf ────────────────────────────────────────────── */
  function renderShelf() {
    shelfGrid.innerHTML = DATA.books.map(book => {
      const chs = bookChapters(book);
      const cover = chapterById(chs[0]?.id)?.cover || book.cover;
      return `
      <button class="tome" type="button" data-book="${book.id}" aria-label="${book.title} 책자 열기 — ${chs.length}개 챕터, ${bookFrames(book)}장">
        <span class="tome__cover">
          <span class="tome__num"><span>${book.index} <i>✦</i> ${book.title.split(' ')[0]}</span></span>
          <span class="tome__plate">
            <span class="tome__frame">
              <img src="${thumb(cover)}" alt="" width="480" height="640" loading="lazy" decoding="async">
              <i class="tape tape--tr" aria-hidden="true"></i>
            </span>
          </span>
          <span class="tome__title">${book.title}</span>
          <span class="tome__sub">${book.subtitle}</span>
          <span class="tome__meta"><span>${pad(chs.length)} CHAPTERS</span><i>✦</i><span>${pad(bookFrames(book))} FRAMES</span></span>
        </span>
      </button>`;
    }).join('');
  }

  /* ── page building ────────────────────────────────────── */
  function chunk(list, pattern) {
    const out = [];
    let i = 0, p = 0;
    while (i < list.length) {
      const size = Math.min(pattern[p % pattern.length], list.length - i);
      out.push(list.slice(i, i + size));
      i += size; p++;
    }
    return out;
  }

  function layoutsForChapter(chapter) {
    const pages = [];
    const imgs = chapter.images;
    let i = 0;
    while (i < imgs.length) {
      // gather a run of same orientation
      const land = imgs[i].w > imgs[i].h;
      let j = i;
      while (j < imgs.length && (imgs[j].w > imgs[j].h) === land) j++;
      const run = imgs.slice(i, j);
      if (land) {
        chunk(run, [2, 2, 1]).forEach(g => {
          pages.push({ layout: g.length === 1 ? 'single' : 'stack', images: g });
        });
      } else {
        chunk(run, [1, 2, 2]).forEach(g => {
          pages.push({ layout: g.length === 1 ? 'single' : g.length === 2 ? 'duo' : g.length === 3 ? 'trio' : 'quad', images: g });
        });
      }
      i = j;
    }
    return pages;
  }

  function buildPages(book) {
    const pages = [];
    const chs = bookChapters(book);

    pages.push({ kind: 'title', book });
    pages.push({ kind: 'contents', book });

    let n = 0;
    chs.forEach(ch => {
      const layouts = layoutsForChapter(ch);
      layouts.forEach((l, li) => {
        n++;
        pages.push({ kind: 'plates', book, chapter: ch, layout: l.layout, images: l.images, num: n, first: li === 0 });
      });
    });
    return pages;
  }

  /* ── page markup ─────────────────────────────────────── */
  function photo(i, chapter, gi) {
    return `<figure class="plate" data-ch="${chapter.id}" data-idx="${gi}">
      <img src="${thumb(i.id)}" alt="${chapter.title} 촬영 컷 ${gi + 1}" width="${i.w}" height="${i.h}" loading="lazy" decoding="async">
      <i class="tape" aria-hidden="true"></i>
    </figure>`;
  }

  function platesPage(page, side) {
    const ch = page.chapter;
    const head = `<div class="page__head">
        <b>${ch.title}</b>
        <span>${page.book.title}${page.first ? ' · CHAPTER ' + pad(chapterIndex(page.book, ch.id)) : ''}</span>
      </div>`;
    const cells = page.images.map(i => `<div class="ph">${photo(i, ch, ch.images.findIndex(x => x.id === i.id))}</div>`).join('');
    return `<div class="page page--plates page--${side}">
      ${head}
      <div class="page__grid layout-${page.layout}">${cells}</div>
      <span class="page__num">${pad(page.num)}</span>
    </div>`;
  }

  function chapterIndex(book, chId) {
    return bookChapters(book).findIndex(c => c.id === chId) + 1;
  }

  function titlePage(page, side) {
    const book = page.book;
    const chs = bookChapters(book);
    const coverId = chs[0]?.cover || book.cover;
    const altId = (chs[1] && chs[1].cover) || (chs[0]?.images[1]?.id) || coverId;
    return `<div class="page page--title page--${side}">
      <div class="page__head"><span>YOUNEUNBI STUDIO</span><span>${book.index}</span></div>
      <div class="title__plate">
        <img src="${thumb(altId)}" alt="${book.title} 대표 사진" loading="eager" decoding="async">
        <i class="tape tape--tc" aria-hidden="true"></i>
      </div>
      <p class="title__name">${book.title}</p>
      <div class="title__meta"><span>${book.subtitle}</span><span>${pad(chs.length)} CHAPTERS <i class="title__mark">✦</i> ${pad(bookFrames(book))} FRAMES</span></div>
    </div>`;
  }

  function contentsPage(page, side) {
    const book = page.book;
    const dense = bookChapters(book).length > 8;
    const cols = bookChapters(book).length > 11;
    let n = 0;
    const body = [];
    book.sections.forEach(sec => {
      const rows = sec.chapters.map(id => {
        const ch = chapterById(id);
        if (!ch) return '';
        const start = R.pages.find(p => p.kind === 'plates' && p.chapter.id === id);
        return `<button class="contents__row" type="button" data-jump="${id}">
            <i>${pad(++n)}</i>
            <span>${ch.title}</span>
            <em>${ch.subtitle || ''}</em>
            <span class="contents__page">${start ? pad(start.num) : ''}</span>
          </button>`;
      }).join('');
      body.push(`<div class="contents__sec"><h3>${sec.title}</h3>${rows}</div>`);
    });

    const chs = bookChapters(book);
    const stripItems = chs.length <= 2
      ? (chs[0]?.images || []).slice(0, 4).map(i => ({ id: i.id, label: '' }))
      : chs.slice(0, 4).map(c => ({ id: c.cover, label: c.title }));
    const strip = `<div class="contents__strip">${stripItems.map(t => `
        <span class="contents__thumb"><img src="${thumb(t.id)}" alt="" loading="lazy"><em>${t.label}</em></span>`).join('')}</div>`;

    return `<div class="page page--contents page--${side}${chs.length <= 2 ? ' is-sparse' : ''}">
      <p class="contents__sub">THE BOOKS · ${book.title}</p>
      <h2 class="contents__title">CONTENTS</h2>
      <div class="contents__list${cols ? ' is-cols' : ''}${dense ? ' is-dense' : ''}">${body.join('')}</div>
      ${strip}
    </div>`;
  }

  const eager = html => html.replace(/loading="lazy"/g, 'loading="eager"');

  /* fit each print exactly to its cell — never crops, keeps the original ratio */
  function fitPlates(root) {
    if (!root) return;
    root.querySelectorAll('.ph').forEach(ph => {
      const plate = ph.querySelector('.plate');
      const img = plate && plate.querySelector('img');
      if (!plate || !img) return;
      const ar = (Number(img.getAttribute('width')) || 1) / (Number(img.getAttribute('height')) || 1);
      const cw = ph.clientWidth, ch = ph.clientHeight;
      if (!cw || !ch) return;
      let w = cw, h = cw / ar;
      if (h > ch) { h = ch; w = ch * ar; }
      // +8 : the 4px paper mat on each side (border-box)
      plate.style.width = Math.floor(w) + 8 + 'px';
      plate.style.height = Math.floor(h) + 8 + 'px';
    });
  }

  function pageEl(page, side) {
    if (!page) return `<div class="page page--${side}"><span class="page__num"></span></div>`;
    if (page.kind === 'title') return titlePage(page, side);
    if (page.kind === 'contents') return contentsPage(page, side);
    return platesPage(page, side);
  }

  /* ── reader state ─────────────────────────────────────── */
  const R = {
    book: null,
    pages: [],
    pos: 0,          // spread index (desktop) / page index (mobile)
    mode: 'spread',
    anim: false,
    open: false,
  };

  const isMobile = () => window.matchMedia('(max-width:760px)').matches;
  const pageOf = i => R.pages[i] || null;
  const totalSlots = () => R.mode === 'spread' ? Math.ceil(R.pages.length / 2) : R.pages.length;

  function currentPair(pos) {
    return R.mode === 'spread'
      ? [pageOf(pos * 2), pageOf(pos * 2 + 1)]
      : [pageOf(pos), null];
  }

  function renderAt(pos) {
    R.pos = pos;
    const [l, r] = currentPair(pos);
    slotL.innerHTML = pageEl(l, 'l');
    if (R.mode === 'spread') slotR.innerHTML = pageEl(r, 'r');
    else slotR.innerHTML = '';
    requestAnimationFrame(() => { fitPlates(slotL); fitPlates(slotR); });
    updateNav();
  }

  function updateNav() {
    const total = totalSlots();
    pageNow.textContent = pad(R.pos + 1);
    pageTotal.textContent = pad(total);
    btnPrev.disabled = R.pos <= 0;
    btnNext.disabled = R.pos >= total - 1;
  }

  function flip(dir) {
    if (R.anim) return;
    const total = totalSlots();
    const next = R.pos + dir;
    if (next < 0 || next >= total) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      renderAt(next);
      return;
    }

    R.anim = true;
    const sheet = document.createElement('div');
    const [curL, curR] = currentPair(R.pos);
    const [nxL, nxR] = currentPair(next);

    if (R.mode === 'spread') {
      sheet.className = 'sheet ' + (dir > 0 ? 'sheet--next' : 'sheet--prev');
      const front = dir > 0 ? curR : curL;
      const back  = dir > 0 ? nxL : nxR;
      sheet.innerHTML = `
        <div class="sheet__face sheet__face--front">${eager(pageEl(front, dir > 0 ? 'r' : 'l'))}<div class="sheet__shade"></div></div>
        <div class="sheet__face sheet__face--back">${eager(pageEl(back, dir > 0 ? 'l' : 'r'))}<div class="sheet__shade"></div></div>`;
      bookEl.appendChild(sheet);
      fitPlates(sheet);
      if (dir > 0) { slotR.innerHTML = pageEl(nxR, 'r'); fitPlates(slotR); }
      else { slotL.innerHTML = pageEl(nxL, 'l'); fitPlates(slotL); }
    } else {
      sheet.className = 'sheet ' + (dir > 0 ? 'sheet--next' : 'sheet--prev') + ' sheet--single';
      const cur = curL;
      sheet.innerHTML = `
        <div class="sheet__face sheet__face--front">${eager(pageEl(cur, 'l'))}<div class="sheet__shade"></div></div>
        <div class="sheet__face sheet__face--back"><div class="page page--l"><span class="page__num"></span></div><div class="sheet__shade"></div></div>`;
      bookEl.appendChild(sheet);
      fitPlates(sheet);
      slotL.innerHTML = pageEl(nxL, 'l');
      fitPlates(slotL);
    }

    R.pos = next;
    updateNav();

    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-turn')));

    const done = () => {
      if (R.mode === 'spread') {
        if (dir > 0) { slotL.innerHTML = pageEl(nxL, 'l'); fitPlates(slotL); }
        else { slotR.innerHTML = pageEl(nxR, 'r'); fitPlates(slotR); }
      }
      sheet.remove();
      R.anim = false;
    };
    sheet.addEventListener('transitionend', function onEnd(e) {
      if (e.propertyName !== 'transform') return;
      sheet.removeEventListener('transitionend', onEnd);
      done();
    });
    setTimeout(() => { if (R.anim) { sheet.remove(); R.anim = false; if (R.mode === 'spread') renderAt(next); } }, 1100);
  }

  function jumpToChapter(chId) {
    const idx = R.pages.findIndex(p => p.kind === 'plates' && p.chapter.id === chId);
    if (idx < 0) return;
    const target = R.mode === 'spread' ? Math.floor(idx / 2) : idx;
    const bookRect = bookEl.getBoundingClientRect();
    bookEl.style.transition = 'opacity .22s ease';
    bookEl.style.opacity = '.25';
    setTimeout(() => {
      renderAt(target);
      bookEl.style.opacity = '1';
      setTimeout(() => { bookEl.style.transition = ''; }, 240);
    }, 160);
  }

  /* ── open / close ─────────────────────────────────────── */
  function openBook(bookId, trigger) {
    const book = DATA.books.find(b => b.id === bookId);
    if (!book) return;
    lastFocus = trigger || document.activeElement;

    R.book = book;
    R.mode = isMobile() ? 'page' : 'spread';
    R.pages = buildPages(book);
    R.pos = R.mode === 'page' ? 1 : 0;
    R.anim = false;

    readerBook.textContent = book.title;
    const coverId = bookChapters(book)[0]?.cover || book.cover;
    coverFront.innerHTML = `
      <p class="cover__kicker">YOUNEUNBI STUDIO <i>✦</i> ${book.index}</p>
      <div class="cover__plate">
        <img src="${thumb(coverId)}" alt="${book.title} 표지" decoding="async">
        <i class="tape tape--tc" aria-hidden="true"></i>
      </div>
      <div>
        <p class="cover__title">${book.title}</p>
        <p class="cover__meta">${book.subtitle} · ${pad(bookChapters(book).length)} CHAPTERS · ${pad(bookFrames(book))} FRAMES</p>
      </div>`;

    const back = $('.cover__face--back');
    if (back) back.innerHTML = pageEl(R.pages[R.pos], 'l');

    renderAt(R.pos);
    bookEl.classList.add('is-closed');
    bookEl.classList.remove('is-open', 'is-done');

    reader.hidden = false;
    reader.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    R.open = true;

    requestAnimationFrame(() => {
      setTimeout(() => {
        bookEl.classList.remove('is-closed');
        bookEl.classList.add('is-open');
      }, 240);
      setTimeout(() => bookEl.classList.add('is-done'), 1260);
    });

    btnClose.focus({ preventScroll: true });
  }

  function closeBook() {
    if (!R.open) return;
    R.open = false;
    reader.hidden = true;
    reader.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    bookEl.classList.remove('is-open', 'is-closed', 'is-done');
    coverEl.style.pointerEvents = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ── lightbox ─────────────────────────────────────────── */
  const LB = { list: [], i: 0, chip: '' };

  function openLb(chapterId, index) {
    const ch = chapterById(chapterId);
    if (!ch) return;
    LB.list = ch.images.map(i => i.id);
    LB.chip = ch.title + (ch.subtitle ? ' · ' + ch.subtitle : '');
    LB.i = Math.max(0, Math.min(index, LB.list.length - 1));
    lb.hidden = false;
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    showLb();
  }

  function showLb() {
    const id = LB.list[LB.i];
    lbImg.src = view(id);
    lbImg.alt = LB.chip + ' ' + (LB.i + 1);
    lbCap.textContent = LB.chip;
    lbNow.textContent = pad(LB.i + 1);
    lbTotal.textContent = pad(LB.list.length);
    lbPrevHidden();
  }

  function lbStep(d) {
    LB.i = (LB.i + d + LB.list.length) % LB.list.length;
    showLb();
  }

  function lbPrevHidden() {
    $('#lbPrev').style.visibility = LB.list.length > 1 ? 'visible' : 'hidden';
    $('#lbNext').style.visibility = LB.list.length > 1 ? 'visible' : 'hidden';
  }

  function closeLb() {
    lb.hidden = true;
    lb.setAttribute('aria-hidden', 'true');
    if (reader.hidden) document.body.classList.remove('is-locked');
  }

  /* ── events ───────────────────────────────────────────── */
  shelfGrid.addEventListener('click', e => {
    const t = e.target.closest('.tome');
    if (t) openBook(t.dataset.book, t);
  });

  btnClose.addEventListener('click', closeBook);
  btnPrev.addEventListener('click', () => flip(-1));
  btnNext.addEventListener('click', () => flip(1));
  btnContents.addEventListener('click', () => { renderAt(R.mode === 'page' ? 1 : 0); });

  stage.addEventListener('click', e => {
    const plate = e.target.closest('.plate');
    if (plate) {
      openLb(plate.dataset.ch, Number(plate.dataset.idx || 0));
    }
    const row = e.target.closest('[data-jump]');
    if (row) jumpToChapter(row.dataset.jump);
  });

  /* keyboard */
  document.addEventListener('keydown', e => {
    if (!lb.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); lbStep(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); lbStep(-1); }
      return;
    }
    if (!R.open) return;
    if (e.key === 'Escape') { e.preventDefault(); closeBook(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); flip(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); flip(-1); }
    if (e.key === 'Home') { e.preventDefault(); renderAt(0); }
  });

  /* lightbox events */
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => lbStep(-1));
  $('#lbNext').addEventListener('click', () => lbStep(1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__stage')) closeLb(); });

  /* swipe */
  let sx = 0, sy = 0, swiping = false;
  stage.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiping = true;
  }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (!swiping) return;
    swiping = false;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) flip(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* resize → switch mode */
  let rt = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (!R.open) return;
      const mode = isMobile() ? 'page' : 'spread';
      if (mode === R.mode) return;
      const firstIdx = R.mode === 'spread' ? R.pos * 2 : R.pos;
      R.mode = mode;
      renderAt(mode === 'spread' ? Math.floor(firstIdx / 2) : firstIdx);
    }, 180);
  });

  /* ── boot ─────────────────────────────────────────────── */
  fetch('assets/data/archive.json')
    .then(r => r.json())
    .then(data => {
      DATA = data;
      renderShelf();
      const s = data.site;
      $$('[data-stat-books]').forEach(el => el.textContent = s.books);
      $$('[data-stat-chapters]').forEach(el => el.textContent = s.chapters);
      $$('[data-stat-frames]').forEach(el => el.textContent = s.frames);
    })
    .catch(() => {
      shelfGrid.innerHTML = '<p style="padding:24px 0;font-size:13px;color:#5A4A52">책자를 불러오지 못했습니다. 새로고침해 주세요.</p>';
    });
})();
