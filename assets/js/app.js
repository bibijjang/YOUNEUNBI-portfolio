/* ============================================================
   YOUNEUNBI STUDIO — archive · folders · editorial plates
   ============================================================ */
(() => {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const pad = n => String(n).padStart(2, '0');
  const view  = id => `assets/images/view/${id}.webp`;
  const thumb = id => `assets/images/thumb/${id}.webp`;

  const stage     = $('#stage');
  const stageBody = $('#stageBody');
  const crumb     = $('#stageCrumb');
  const backBtn   = $('#stageBack');
  const backLabel = $('#backLabel');
  const closeBtn  = $('#stageClose');

  const lb      = $('#lb');
  const lbImg   = $('#lbImg');
  const lbCap   = $('#lbCap');
  const lbNow   = $('#lbNow');
  const lbTotal = $('#lbTotal');

  let data = null;
  let current = { cat: null, album: null, next: null };
  let lbList = [];
  let lbIndex = 0;
  let lastFocus = null;

  /* ── helpers ─────────────────────────────────────────── */
  const catById   = id => data?.categories.find(c => c.id === id) || null;
  const albumById = id => data?.albums.find(a => a.id === id) || null;
  const catAlbums = cat => cat ? cat.albums.map(albumById).filter(Boolean) : [];
  const frames    = albums => albums.reduce((n, a) => n + a.images.length, 0);

  const ratioClass = img => {
    const r = img.w / img.h;
    return r > 1.12 ? 'land' : r < 0.82 ? 'port' : 'square';
  };

  function imgTag(img, src, alt, cls = '') {
    return `<img src="${src(img.id)}" alt="${alt}" width="${img.w}" height="${img.h}" loading="lazy" decoding="async"${cls ? ` class="${cls}"` : ''}>`;
  }

  /* ── folders on the desktop ──────────────────────────── */
  function folderMarkup({ cat, index, album = null, fileIndex = 0 }) {
    const coverAlbum = album || catAlbums(cat)[0];
    const pool = coverAlbum?.images || [];
    const cover = pool.find(i => i.id === coverAlbum.cover) || pool[0];
    const name  = album ? album.title : cat.title;
    const meta  = album
      ? `${pad(album.images.length)} FRAMES`
      : `${pad(catAlbums(cat).length)} FILES · ${catAlbums(cat).reduce((n, a) => n + a.images.length, 0)} FRAMES`;
    const dataAttr = album ? `data-album="${album.id}"` : `data-cat="${cat.id}"`;
    return `
      <button class="folder" type="button" ${dataAttr} aria-label="${name} 열기">
        <span class="folder__ico" aria-hidden="true">
          <span class="folder__tab"></span>
          <span class="folder__print folder__print--front">${cover ? imgTag(cover, thumb, '') : ''}</span>
          <span class="folder__body"></span>
          <span class="folder__idx">${pad(album ? fileIndex + 1 : index + 1)}</span>
          <span class="folder__star">✦</span>
        </span>
        <span class="folder__name">${name}</span>
        <span class="folder__meta">${meta}</span>
      </button>`;
  }

  function renderFolders() {
    const wrap = $('#folders');
    if (!wrap) return;
    wrap.innerHTML = data.categories.map((cat, index) =>
      folderMarkup({ cat, index })
    ).join('');
  }

  function updateStats() {
    const albums = data.albums;
    const n = { folders: data.categories.length, files: albums.length, frames: frames(albums) };
    const set = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
    set('[data-stat-folders]', n.folders);
    set('[data-stat-files]', n.files);
    set('[data-stat-frames]', n.frames);
    set('[data-desk-meta]', `${n.folders} FOLDERS — ${n.files} FILES — ${n.frames} FRAMES`);
    document.title = 'YOUNEUNBI STUDIO — Photographer 윤은비';
  }

  /* ── album plates : editorial rhythm ─────────────────── */
  function soloPlate(album, img, i, magenta) {
    const n = album.images.length;
    return `
      <section class="plate plate--solo${magenta ? ' is-magenta' : ''}">
        <div class="solo">
          <figure class="solo__print">
            <span class="solo__tape" aria-hidden="true"></span>
            <button class="ph__btn" type="button" data-frame="${i}" aria-label="${album.title} 프레임 ${pad(i + 1)} 확대">
              ${imgTag(img, view, `${album.title} — frame ${pad(i + 1)}`)}
            </button>
          </figure>
          <div class="solo__note">
            <b>FRAME ${pad(i + 1)} / ${n}</b>
            ${album.title}
            <span>${album.subtitle || ''}</span>
          </div>
        </div>
        <span class="solo__page" aria-hidden="true">${pad(i + 1)}</span>
      </section>`;
  }

  function trioPlate(album, imgs, start) {
    const poses = [
      { w: 21, r: -1.9, y: 26 },
      { w: 27, r: 1.2, y: -12 },
      { w: 23, r: -0.8, y: 44 }
    ];
    const items = imgs.map((img, k) => {
      const pose = poses[k % 3];
      const w = ratioClass(img) === 'land' ? pose.w + 7 : ratioClass(img) === 'square' ? pose.w + 3 : pose.w;
      return `
        <figure class="polar" style="--w:${w}%;--r:${pose.r}deg;--y:${pose.y}px">
          <button class="ph__btn" type="button" data-frame="${start + k}" aria-label="${album.title} 프레임 ${pad(start + k + 1)} 확대">
            ${imgTag(img, view, `${album.title} — frame ${pad(start + k + 1)}`)}
          </button>
          <figcaption><span>${album.title}</span><span>${pad(start + k + 1)}</span></figcaption>
        </figure>`;
    }).join('');
    return `<section class="plate plate--trio"><div class="trio">${items}</div></section>`;
  }

  function spreadPlate(album, imgs, start) {
    const big = imgs[0];
    const rest = imgs.slice(1);
    const n = album.images.length;
    const rightItems = rest.map((img, k) => {
      const idx = start + 1 + k;
      const wide = rest.length === 3 && k === 0 ? ' ph--wide' : '';
      return `<figure class="ph${wide}">
        <button class="ph__btn" type="button" data-frame="${idx}" aria-label="${album.title} 프레임 ${pad(idx + 1)} 확대">
          ${imgTag(img, view, `${album.title} — frame ${pad(idx + 1)}`)}
        </button>
      </figure>`;
    }).join('');

    return `
      <section class="plate plate--spread">
        <div class="spread">
          <span class="spread__num spread__num--l" aria-hidden="true">${pad(start + 1)}</span>
          <span class="spread__num spread__num--r" aria-hidden="true">${pad(start + 2)}</span>

          <div class="spread__page spread__page--l">
            <figure class="spread__big">
              <button class="ph__btn" type="button" data-frame="${start}" aria-label="${album.title} 프레임 ${pad(start + 1)} 확대">
                ${imgTag(big, view, `${album.title} — frame ${pad(start + 1)}`)}
              </button>
            </figure>
            <p class="spread__cap"><span>${album.title}</span><span>FRAME ${pad(start + 1)}</span></p>
          </div>

          <div class="spread__page spread__page--r">
            <div class="spread__grid">${rightItems}</div>
            <p class="spread__cap"><span>${album.subtitle || album.title}</span><span>${pad(start + 1)} — ${n}</span></p>
          </div>
        </div>
      </section>`;
  }

  function platesFor(album, albumIndex) {
    const imgs = album.images;
    const out = [];
    let i = 0;
    let k = 0;
    let soloCount = 0;
    const cycle = ['solo', 'spread', 'trio', 'spread'];

    while (i < imgs.length) {
      let type = cycle[k % cycle.length];
      const left = imgs.length - i;
      if (type === 'spread' && left < 2) type = 'solo';

      if (type === 'solo') {
        out.push(soloPlate(album, imgs[i], i, soloCount % 2 === 1));
        soloCount++;
        i += 1;
      } else if (type === 'trio') {
        const n = Math.min(3, left);
        out.push(trioPlate(album, imgs.slice(i, i + n), i));
        i += n;
      } else {
        const n = Math.min(5, left);
        out.push(spreadPlate(album, imgs.slice(i, i + n), i));
        i += n;
      }
      k++;
    }
    return out.join('');
  }

  /* ── views ───────────────────────────────────────────── */
  function renderCategory(cat) {
    const albums = catAlbums(cat);
    const total = frames(albums);
    crumb.innerHTML = `DESKTOP <span aria-hidden="true">/</span> <b>${cat.title}</b>`;
    backLabel.textContent = 'DESKTOP';
    stageBody.innerHTML = `
      <div class="cat">
        <header class="cat__head">
          <h2 class="cat__title">${cat.title}</h2>
          <p class="cat__meta">${pad(albums.length)} FILES<br>${pad(total)} FRAMES</p>
        </header>
        <div class="files">${albums.map((a, idx) => folderMarkup({ cat, index: idx, album: a, fileIndex: idx })).join('')}</div>
      </div>`;
    stageBody.scrollTop = 0;
  }

  function renderAlbum(cat, album) {
    const albums = catAlbums(cat);
    const idx = albums.findIndex(a => a.id === album.id);
    const next = albums[(idx + 1) % albums.length];
    current.next = next;
    crumb.innerHTML = `${cat.title} <span aria-hidden="true">/</span> <b>${album.title}</b>`;
    backLabel.textContent = cat.title;
    stageBody.innerHTML = `
      <article class="book">
        <header class="book__cover">
          <svg class="book__clip" viewBox="0 0 40 64" aria-hidden="true" fill="none">
            <rect x="7.5" y="1.5" width="25" height="31" rx="3.5" fill="currentColor"/>
            <path d="M13 30c-4.2 8.4-4.2 18.6 0 27M27 30c4.2 8.4 4.2 18.6 0 27" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
          </svg>
          <p class="book__kicker">${cat.title} &nbsp;/&nbsp; FILE ${pad(idx + 1)} OF ${pad(albums.length)}</p>
          <h2 class="book__title">${album.title}</h2>
          <p class="book__meta"><strong>${album.subtitle || ''}</strong>${pad(album.images.length)} FRAMES<br>SEOUL / GYEONGGI</p>
          <span class="book__no">(${pad(idx + 1)})</span>
        </header>
        ${platesFor(album, idx)}
        <footer class="book__end">
          <p>END <i>✦</i></p>
          <button class="sbtn" type="button" data-back>← BACK TO ${cat.title}</button>
          ${next && next.id !== album.id ? `<button class="sbtn" type="button" data-next>NEXT FILE — ${next.title} →</button>` : ''}
        </footer>
      </article>`;
    stageBody.scrollTop = 0;
  }

  /* ── stage open/close ────────────────────────────────── */
  function openStage() {
    if (stage.hidden) {
      stage.hidden = false;
      stage.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');
    }
  }

  function closeStage() {
    stage.hidden = true;
    stage.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    current = { cat: null, album: null, next: null };
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  function route() {
    if (!data) return;
    const raw = location.hash.replace(/^#\/?/, '');
    const [catId, albumId] = raw.split('/').filter(Boolean);
    const cat = catById(catId);

    if (!cat) { closeStage(); return; }

    if (albumId) {
      const album = albumById(albumId);
      if (album && cat.albums.includes(album.id)) {
        current.cat = cat; current.album = album;
        openStage(); renderAlbum(cat, album); return;
      }
    }
    current.cat = cat; current.album = null;
    openStage(); renderCategory(cat);
  }

  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  /* ── lightbox ────────────────────────────────────────── */
  function openLb(album, index) {
    lbList = album.images;
    lbIndex = index;
    lb.hidden = false;
    lb.setAttribute('aria-hidden', 'false');
    paintLb();
    $('#lbClose').focus({ preventScroll: true });
  }

  function paintLb() {
    const img = lbList[lbIndex];
    const album = current.album;
    if (!img || !album) return;
    lbImg.src = view(img.id);
    lbImg.alt = `${album.title} — frame ${pad(lbIndex + 1)}`;
    lbImg.width = img.w;
    lbImg.height = img.h;
    lbCap.textContent = `${album.title} — FRAME ${pad(lbIndex + 1)}`;
    lbNow.textContent = pad(lbIndex + 1);
    lbTotal.textContent = pad(lbList.length);
  }

  function stepLb(dir) {
    if (!lbList.length) return;
    lbIndex = (lbIndex + dir + lbList.length) % lbList.length;
    paintLb();
  }

  function closeLb() {
    lb.hidden = true;
    lb.setAttribute('aria-hidden', 'true');
    lbImg.removeAttribute('src');
  }

  /* ── events ──────────────────────────────────────────── */
  document.addEventListener('click', e => {
    const folder = e.target.closest('.folder');
    if (folder) {
      lastFocus = folder;
      const catId = folder.dataset.cat;
      const albumId = folder.dataset.album;
      if (albumId && current.cat) go(`#/${current.cat.id}/${albumId}`);
      else if (catId) go(`#/${catId}`);
      return;
    }

    const ph = e.target.closest('.ph__btn');
    if (ph && current.album) { openLb(current.album, Number(ph.dataset.frame)); return; }

    if (e.target.closest('[data-back]')) {
      go(`#/${current.cat.id}`); return;
    }
    if (e.target.closest('[data-next]') && current.next) {
      go(`#/${current.cat.id}/${current.next.id}`); return;
    }
  });

  backBtn.addEventListener('click', () => {
    if (current.album) go(`#/${current.cat.id}`);
    else go('#/');
  });
  closeBtn.addEventListener('click', () => go('#/'));

  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => stepLb(-1));
  $('#lbNext').addEventListener('click', () => stepLb(1));

  document.addEventListener('keydown', e => {
    if (!lb.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLb(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepLb(1); }
      return;
    }
    if (e.key === 'Escape' && !stage.hidden) {
      if (current.album) go(`#/${current.cat.id}`); else go('#/');
    }
  });

  /* swipe */
  let touchX = null;
  lb.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 44) stepLb(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  window.addEventListener('hashchange', route);

  /* ── boot ────────────────────────────────────────────── */
  fetch('assets/data/archive.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(json => {
      data = json;
      updateStats();
      renderFolders();
      route();
    })
    .catch(err => {
      console.error('archive load failed', err);
      const wrap = $('#folders');
      if (wrap) wrap.innerHTML = '<p style="font-family:ui-monospace,monospace;font-size:11px;letter-spacing:.12em;color:#C8106E">ARCHIVE UNAVAILABLE — youneunbi@gmail.com</p>';
    });
})();
