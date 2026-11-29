/* ============================================================
   YOUNEUNBI STUDIO — portfolio
   magenta paper · six books · vertical ring-binder reader
   ============================================================ */
(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = n => String(n).padStart(2, '0');
  const view  = id => `assets/images/view/${id}.webp`;
  const thumb = id => `assets/images/thumb/${id}.webp`;

  const shelfGrid   = $('#shelfGrid');
  const reader      = $('#reader');
  const readerBook  = $('#readerBook');
  const readerNow   = $('#readerNow');
  const readerScroll= $('#readerScroll');
  const btnClose    = $('#readerClose');
  const btnContents = $('#readerContents');

  const lb      = $('#lb');
  const lbImg   = $('#lbImg');
  const lbCap   = $('#lbCap');
  const lbNow   = $('#lbNow');
  const lbTotal = $('#lbTotal');

  let DATA = null;
  let lastFocus = null;
  let currentBook = null;

  /* ── data helpers ─────────────────────────────────────── */
  const chapterById  = id => DATA.chapters.find(c => c.id === id);
  const bookChapters = book => book.sections.flatMap(s => s.chapters.map(chapterById)).filter(Boolean);
  const bookFrames   = book => bookChapters(book).reduce((n, c) => n + c.images.length, 0);
  const coverOf      = book => (bookChapters(book)[0] && bookChapters(book)[0].cover) || book.cover;
  /* book.cover / chapter.cover hold an IMAGE id, not a chapter id */
  function coverImage(book) {
    const imgId = coverOf(book);
    for (const c of bookChapters(book)) {
      const found = c.images.find(i => i.id === imgId);
      if (found) return found;
    }
    const first = bookChapters(book)[0];
    return (first && first.images[0]) || { id: imgId, w: 2, h: 3 };
  }

  /* ── shelf : six covers, two/three columns, never distorted ── */
  function renderShelf() {
    shelfGrid.innerHTML = DATA.books.map(book => {
      const img = coverImage(book);
      return `
      <button class="tome" type="button" data-book="${book.id}" aria-label="${book.title} 책자 열기">
        <span class="tome__cover${img.w > img.h ? ' is-land' : ''}">
          <span class="tome__no">${book.index}</span>
          <span class="tome__plate">
            <span class="tome__print" style="--ar:${(img.w / img.h).toFixed(4)}">
              <img src="${thumb(img.id)}" alt="" width="${img.w}" height="${img.h}" loading="lazy" decoding="async">
              <i class="tape tape--tr" aria-hidden="true"></i>
            </span>
          </span>
          <span class="tome__name">${book.title}</span>
        </span>
      </button>`;
    }).join('');
  }

  /* ── layout : photo blocks, portrait and landscape never mixed ── */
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

  function blocksForChapter(chapter) {
    const blocks = [];
    const imgs = chapter.images;
    let i = 0;
    while (i < imgs.length) {
      const land = imgs[i].w > imgs[i].h;
      let j = i;
      while (j < imgs.length && (imgs[j].w > imgs[j].h) === land) j++;
      const run = imgs.slice(i, j);
      if (land) {
        chunk(run, [1, 2, 1, 2]).forEach(g => {
          blocks.push({ type: g.length === 1 ? 'wide' : 'wide2', images: g });
        });
      } else {
        chunk(run, [1, 2, 1, 3, 2, 2]).forEach(g => {
          blocks.push({
            type: g.length === 1 ? 'single' : g.length === 2 ? 'duo' : g.length === 3 ? 'trio' : 'quad',
            images: g
          });
        });
      }
      i = j;
    }
    return blocks;
  }

  const ROT = [-1.2, 1.0, -0.8, 1.3, -0.5, 0.7];
  const DY  = [-4, 5, -3, 4, -6, 3];

  const CLIP = `<svg class="clip" viewBox="0 0 64 84" aria-hidden="true" focusable="false">
      <defs><linearGradient id="clipBody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#3a3a3c"/><stop offset=".55" stop-color="#191919"/><stop offset="1" stop-color="#2c2c2e"/>
      </linearGradient></defs>
      <path d="M14 4h36a7 7 0 0 1 7 7v26a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7V11a7 7 0 0 1 7-7z" fill="url(#clipBody)"/>
      <path d="M14 4h36a7 7 0 0 1 7 7v3H7v-3a7 7 0 0 1 7-7z" fill="#4a4a4d" opacity=".55"/>
      <path d="M20 44 8 66l-4 12" fill="none" stroke="#b9bcc2" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M44 44 56 66l4 12" fill="none" stroke="#d3d6db" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;

  function pola(img, chapter, idx, opts) {
    const n = idx;
    const rot = ROT[n % ROT.length];
    const dy  = DY[n % DY.length] * (opts && opts.flat ? 0.4 : 1);
    return `<figure class="pola" data-ch="${chapter.id}" data-idx="${n}"
        style="--rot:${rot}deg;--dy:${dy}px">
      <span class="pola__frame">
        <img src="${thumb(img.id)}" alt="${chapter.title} 사진" width="${img.w}" height="${img.h}"
             loading="${opts && opts.eager ? 'eager' : 'lazy'}" decoding="async">
        <span class="pola__no">${pad(n + 1)}</span>
        ${opts && opts.tape ? '<i class="tape tape--top" aria-hidden="true"></i>' : ''}
      </span>
      ${opts && opts.clip ? CLIP : ''}
    </figure>`;
  }

  function blockHTML(block, chapter, blockIndex, eagerAll) {
    const cells = block.images.map((img, k) => {
      const idx = chapter.images.findIndex(x => x.id === img.id);
      const tape = (blockIndex + k) % 3 === 0;
      const clip = !tape && (block.type === 'duo' || block.type === 'single') && (blockIndex + k) % 4 === 2;
      return pola(img, chapter, idx, { tape, clip, eager: eagerAll && blockIndex < 2 });
    }).join('');
    return `<div class="block block--${block.type}"><div class="block__grid">${cells}</div></div>`;
  }

  /* ── sheets ───────────────────────────────────────────── */
  const RING_SVG = `<svg class="ring" viewBox="0 0 44 58" aria-hidden="true" focusable="false"><use href="#ringShape"/></svg>`;
  const ringsHTML = () => `<div class="rings" aria-hidden="true">${RING_SVG.repeat(4)}</div>`;

  function coverSheet(book) {
    const chs = bookChapters(book);
    const strip = chs.slice(0, 8).map(c => {
      const im = c.images[0] || { w: 2, h: 3 };
      return `<span class="cover__thumb"><img src="${thumb(c.cover)}" alt="" width="${im.w}" height="${im.h}" loading="eager" decoding="async"></span>`;
    }).join('');
    return `<section class="book-cover" aria-label="${book.title}">
      <div class="book-cover__top"><span>YOUNEUNBI STUDIO</span><span>${book.index}</span></div>
      <h2 class="book-cover__title">${book.title}</h2>
      <div class="book-cover__strip">${strip}</div>
    </section>`;
  }

  function contentsSheet(book) {
    const chs = bookChapters(book);
    let n = 0;
    const body = book.sections.map(sec => {
      const rows = sec.chapters.map(id => {
        const ch = chapterById(id);
        if (!ch) return '';
        n++;
        return `<button class="crow" type="button" data-jump="${ch.id}">
            <i>${pad(n)}</i><span>${ch.title}</span>
          </button>`;
      }).join('');
      const label = book.sections.length > 1 ? `<p class="contents__sec">${sec.title}</p>` : '';
      return `<div class="contents__group">${label}${rows}</div>`;
    }).join('');

    return `<section class="sheet sheet--contents" id="contentsSheet">
      <h2 class="contents__title">CONTENTS</h2>
      <div class="contents__body${chs.length > 10 ? ' is-two' : ''}">${body}</div>
    </section>`;
  }

  function chapterSheet(book, chapter, chIdx, sectionMark, eagerAll) {
    const blocks = blocksForChapter(chapter);
    const body = blocks.map((b, i) => blockHTML(b, chapter, i, eagerAll)).join('');
    const mark = sectionMark ? `<p class="chap__sec">${sectionMark}</p>` : '';
    return `<article class="sheet sheet--chapter" id="ch-${chapter.id}" data-chapter="${chapter.id}">
      ${mark}
      <header class="chap__head">
        <h3 class="chap__name">${chapter.title}</h3>
        <span class="chap__no">${pad(chIdx)}</span>
      </header>
      ${body}
    </article>`;
  }

  function buildBook(book) {
    const chs = bookChapters(book);
    const out = [];
    out.push(coverSheet(book));
    out.push(ringsHTML());
    out.push(contentsSheet(book));
    out.push(ringsHTML());
    let idx = 0;
    book.sections.forEach(sec => {
      sec.chapters.forEach((id, si) => {
        const ch = chapterById(id);
        if (!ch) return;
        idx++;
        out.push(chapterSheet(book, ch, idx, si === 0 && book.sections.length > 1 ? sec.title : '', idx <= 2));
        out.push(ringsHTML());
      });
    });
    return out.join('');
  }

  /* ── reader ───────────────────────────────────────────── */
  let io = null;

  function openBook(bookId, trigger) {
    const book = DATA.books.find(b => b.id === bookId);
    if (!book) return;
    lastFocus = trigger || document.activeElement;
    currentBook = book;

    readerBook.innerHTML = buildBook(book);
    readerNow.textContent = book.title;

    reader.hidden = false;
    reader.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    readerScroll.scrollTop = 0;

    if (io) io.disconnect();
    io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const id = e.target.dataset.chapter;
          const ch = chapterById(id);
          if (ch) readerNow.textContent = ch.title;
        }
      });
    }, { root: readerScroll, rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    $$('.sheet--chapter', readerBook).forEach(el => io.observe(el));

    btnClose.focus({ preventScroll: true });
  }

  function closeBook() {
    if (reader.hidden) return;
    if (io) { io.disconnect(); io = null; }
    reader.hidden = true;
    reader.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    readerBook.innerHTML = '';
    currentBook = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function scrollToEl(el) {
    if (!el) return;
    const top = el.getBoundingClientRect().top - readerScroll.getBoundingClientRect().top + readerScroll.scrollTop - 12;
    readerScroll.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  /* ── lightbox ─────────────────────────────────────────── */
  const LB = { list: [], i: 0, title: '' };

  function openLb(chapterId, index) {
    const ch = chapterById(chapterId);
    if (!ch) return;
    LB.list = ch.images.map(i => i.id);
    LB.title = ch.title;
    LB.i = Math.max(0, Math.min(index, LB.list.length - 1));
    lb.hidden = false;
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    showLb();
  }

  function showLb() {
    const id = LB.list[LB.i];
    lbImg.src = view(id);
    lbImg.alt = LB.title + ' ' + (LB.i + 1);
    lbCap.textContent = LB.title;
    lbNow.textContent = pad(LB.i + 1);
    lbTotal.textContent = pad(LB.list.length);
    const many = LB.list.length > 1;
    $('#lbPrev').style.visibility = many ? 'visible' : 'hidden';
    $('#lbNext').style.visibility = many ? 'visible' : 'hidden';
  }

  const lbStep = d => { LB.i = (LB.i + d + LB.list.length) % LB.list.length; showLb(); };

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
  btnContents.addEventListener('click', () => scrollToEl($('#contentsSheet')));

  readerBook.addEventListener('click', e => {
    const plate = e.target.closest('.pola');
    if (plate) { openLb(plate.dataset.ch, Number(plate.dataset.idx || 0)); return; }
    const row = e.target.closest('[data-jump]');
    if (row) scrollToEl($('#ch-' + row.dataset.jump));
  });

  document.addEventListener('keydown', e => {
    if (!lb.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); lbStep(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); lbStep(-1); }
      return;
    }
    if (reader.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeBook(); }
    if (e.key === 'Home') { e.preventDefault(); readerScroll.scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  /* lightbox events */
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => lbStep(-1));
  $('#lbNext').addEventListener('click', () => lbStep(1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__stage')) closeLb(); });

  /* swipe on lightbox */
  let lx = 0, ly = 0;
  lb.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    lx = e.touches[0].clientX; ly = e.touches[0].clientY;
  }, { passive: true });
  lb.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - lx;
    const dy = e.changedTouches[0].clientY - ly;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) lbStep(dx < 0 ? 1 : -1);
  }, { passive: true });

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
