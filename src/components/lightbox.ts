import { PHOTO_BY_ID, PHOTOS, type PhotoRecord } from '../data/catalog';
import { closeTopLayerDialog, wireDialogBehavior } from '../utils/top-layer';

export interface LightboxController {
  open: (photoId: string, listIds?: string[]) => void;
  close: () => Promise<void>;
  isOpen: () => boolean;
}

export function createLightbox(
  dialog: HTMLDialogElement,
  callbacks: {
    onSelectTag: (tag: string) => void;
  }
): LightboxController {
  dialog.innerHTML = `
    <div class="lightbox-topbar">
      <div class="lightbox-pos" id="lb-pos"></div>
      <div class="lightbox-controls">
        <button type="button" class="lb-btn" id="lb-zoom-btn" aria-pressed="false" title="缩放 (Z)">1× / 2× (Z)</button>
        <button type="button" class="lb-btn" id="lb-info-btn" aria-pressed="true" title="切换信息栏 (I)">信息栏 (I)</button>
        <button type="button" class="lb-btn" id="lb-close-btn" autofocus aria-label="关闭灯箱">关闭 (Esc)</button>
      </div>
    </div>

    <div class="lightbox-body" id="lb-body" data-info="visible">
      <div class="lightbox-stage" id="lb-stage" data-zoomed="false">
        <button type="button" class="lb-nav-btn lb-nav-prev" id="lb-prev-btn" aria-label="上一幅">‹</button>
        <figure class="lightbox-figure" style="margin:0;">
          <img class="lightbox-img" id="lb-img" src="" alt="" decoding="async" />
        </figure>
        <button type="button" class="lb-nav-btn lb-nav-next" id="lb-next-btn" aria-label="下一幅">›</button>
      </div>

      <aside class="lightbox-aside" aria-label="作品档案与拍摄参数">
        <div>
          <div class="lb-plate-code" id="lb-plate-code"></div>
          <h1 class="lb-title" id="lb-title"></h1>
          <p class="lb-title-en" id="lb-title-en"></p>
        </div>

        <p class="lb-caption" id="lb-caption"></p>

        <div class="lb-tags" id="lb-tags"></div>

        <div>
          <div class="lb-section-label">主色调色板 · Dominant Palette</div>
          <div class="lb-palette" id="lb-palette"></div>
        </div>

        <div>
          <div class="lb-section-label">EXIF 拍摄档案</div>
          <dl class="lb-exif-grid" id="lb-exif"></dl>
        </div>
      </aside>
    </div>

    <div class="lightbox-filmstrip" id="lb-filmstrip" aria-label="胶片缩略图导航"></div>
  `;

  const posEl = dialog.querySelector<HTMLElement>('#lb-pos')!;
  const bodyEl = dialog.querySelector<HTMLElement>('#lb-body')!;
  const stageEl = dialog.querySelector<HTMLElement>('#lb-stage')!;
  const imgEl = dialog.querySelector<HTMLImageElement>('#lb-img')!;
  const prevBtn = dialog.querySelector<HTMLButtonElement>('#lb-prev-btn')!;
  const nextBtn = dialog.querySelector<HTMLButtonElement>('#lb-next-btn')!;
  const zoomBtn = dialog.querySelector<HTMLButtonElement>('#lb-zoom-btn')!;
  const infoBtn = dialog.querySelector<HTMLButtonElement>('#lb-info-btn')!;
  const closeBtn = dialog.querySelector<HTMLButtonElement>('#lb-close-btn')!;

  const plateCodeEl = dialog.querySelector<HTMLElement>('#lb-plate-code')!;
  const titleEl = dialog.querySelector<HTMLElement>('#lb-title')!;
  const titleEnEl = dialog.querySelector<HTMLElement>('#lb-title-en')!;
  const captionEl = dialog.querySelector<HTMLElement>('#lb-caption')!;
  const tagsEl = dialog.querySelector<HTMLElement>('#lb-tags')!;
  const paletteEl = dialog.querySelector<HTMLElement>('#lb-palette')!;
  const exifEl = dialog.querySelector<HTMLElement>('#lb-exif')!;
  const filmstripEl = dialog.querySelector<HTMLElement>('#lb-filmstrip')!;

  let activeList: PhotoRecord[] = PHOTOS;
  let currentIndex = 0;
  let zoomed = false;
  let infoVisible = true;

  function setZoom(nextZoom: boolean) {
    zoomed = nextZoom;
    stageEl.dataset.zoomed = String(zoomed);
    zoomBtn.setAttribute('aria-pressed', String(zoomed));
    if (!zoomed) {
      imgEl.style.transformOrigin = 'center center';
    }
  }

  function setInfoVisible(visible: boolean) {
    infoVisible = visible;
    bodyEl.dataset.info = visible ? 'visible' : 'hidden';
    infoBtn.setAttribute('aria-pressed', String(visible));
  }

  function preloadNeighbor(index: number) {
    const neighbor = activeList[index];
    if (!neighbor) return;
    const pre = new Image();
    pre.src = neighbor.srcLargeWebp;
  }

  function renderFilmstrip() {
    filmstripEl.innerHTML = activeList
      .map(
        (p, idx) => `
      <button
        type="button"
        class="film-thumb-btn"
        data-film-index="${idx}"
        aria-current="${idx === currentIndex ? 'true' : 'false'}"
        aria-label="${p.plateCode} ${p.titleZh}"
      >
        <img class="film-thumb-img" src="${p.srcThumbWebp}" alt="" loading="lazy" decoding="async" />
      </button>
    `
      )
      .join('');
  }

  function syncFilmstripHighlight() {
    const btns = filmstripEl.querySelectorAll<HTMLButtonElement>('[data-film-index]');
    btns.forEach((b, idx) => {
      const active = idx === currentIndex;
      b.setAttribute('aria-current', String(active));
      if (active) {
        b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      }
    });
  }

  function renderCurrent() {
    const p = activeList[currentIndex];
    if (!p) return;

    setZoom(false);
    posEl.textContent = `${currentIndex + 1} / ${activeList.length} · 第${p.chapter.roman}章 ${p.chapter.titleZh}`;
    imgEl.src = p.srcLargeWebp;
    imgEl.alt = `${p.titleZh} — ${p.caption}`;
    imgEl.width = p.width;
    imgEl.height = p.height;

    plateCodeEl.textContent = `${p.plateCode} · ${p.fileName}`;
    titleEl.textContent = p.titleZh;
    titleEnEl.textContent = p.titleEn;
    captionEl.textContent = p.caption;

    tagsEl.innerHTML = p.tags
      .map(
        (tag) => `
      <button type="button" class="lb-tag-btn" data-lb-tag="${tag}"># ${tag}</button>
    `
      )
      .join('');

    paletteEl.innerHTML = p.palette
      .map(
        (hex) => `
      <div class="lb-swatch">
        <div class="lb-swatch-chip" style="background-color: ${hex};" title="${hex}"></div>
        <span class="lb-swatch-hex">${hex}</span>
      </div>
    `
      )
      .join('');

    exifEl.innerHTML = `
      <div class="lb-exif-item"><dt>相机</dt><dd>${p.camera}</dd></div>
      <div class="lb-exif-item"><dt>镜头</dt><dd>${p.lens}</dd></div>
      <div class="lb-exif-item"><dt>焦距 / 光圈</dt><dd>${p.focalLengthLabel} · ${p.apertureLabel}</dd></div>
      <div class="lb-exif-item"><dt>快门 / ISO</dt><dd>${p.shutter}s · ISO ${p.iso}</dd></div>
      <div class="lb-exif-item"><dt>原始像素</dt><dd>${p.width} × ${p.height}</dd></div>
      <div class="lb-exif-item"><dt>拍摄时间</dt><dd>${p.dateTaken}</dd></div>
      <div class="lb-exif-item"><dt>色彩空间</dt><dd>${p.colorSpace}</dd></div>
      <div class="lb-exif-item"><dt>原图体积</dt><dd>${p.fileSizeMB} MB</dd></div>
    `;

    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex === activeList.length - 1;

    syncFilmstripHighlight();
    preloadNeighbor(currentIndex + 1);
    preloadNeighbor(currentIndex - 1);

    const targetHash = `#photo=${p.id}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash);
    }
  }

  function step(delta: number) {
    const next = currentIndex + delta;
    if (next < 0 || next >= activeList.length) return;
    currentIndex = next;
    renderCurrent();
  }

  wireDialogBehavior(dialog, () => {
    setZoom(false);
    if (window.location.hash.startsWith('#photo=')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  });

  closeBtn.addEventListener('click', () => {
    void closeTopLayerDialog(dialog);
  });
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  zoomBtn.addEventListener('click', () => setZoom(!zoomed));
  infoBtn.addEventListener('click', () => setInfoVisible(!infoVisible));

  imgEl.addEventListener('click', (e) => {
    if (!zoomed) {
      const rect = imgEl.getBoundingClientRect();
      const ox = ((e.clientX - rect.left) / rect.width) * 100;
      const oy = ((e.clientY - rect.top) / rect.height) * 100;
      imgEl.style.transformOrigin = `${ox.toFixed(1)}% ${oy.toFixed(1)}%`;
    }
    setZoom(!zoomed);
  });

  stageEl.addEventListener('mousemove', (e) => {
    if (!zoomed) return;
    const rect = stageEl.getBoundingClientRect();
    const ox = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const oy = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    imgEl.style.transformOrigin = `${ox.toFixed(1)}% ${oy.toFixed(1)}%`;
  });

  tagsEl.addEventListener('click', async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-lb-tag]');
    if (!btn?.dataset.lbTag) return;
    const tag = btn.dataset.lbTag;
    await closeTopLayerDialog(dialog);
    callbacks.onSelectTag(tag);
  });

  filmstripEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-film-index]');
    if (!btn) return;
    const idx = Number(btn.dataset.filmIndex);
    if (!Number.isNaN(idx) && idx !== currentIndex) {
      currentIndex = idx;
      renderCurrent();
    }
  });

  // Touch swipe navigation on stage
  let touchStartX = 0;
  stageEl.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? 0;
    },
    { passive: true }
  );
  stageEl.addEventListener(
    'touchend',
    (e) => {
      if (zoomed) return;
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
      if (Math.abs(dx) > 48) {
        step(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  // Keyboard shortcuts when lightbox is open
  document.addEventListener('keydown', (e) => {
    if (!dialog.open) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'z' || e.key === 'Z') {
      e.preventDefault();
      setZoom(!zoomed);
    } else if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      setInfoVisible(!infoVisible);
    }
  });

  return {
    open(photoId: string, listIds?: string[]) {
      const list =
        listIds && listIds.length > 0
          ? listIds.map((id) => PHOTO_BY_ID.get(id)).filter((p): p is PhotoRecord => Boolean(p))
          : PHOTOS;
      activeList = list.length > 0 ? list : PHOTOS;
      const found = activeList.findIndex((p) => p.id === photoId);
      currentIndex = found >= 0 ? found : 0;

      renderFilmstrip();
      renderCurrent();
      if (!dialog.open) {
        dialog.showModal();
      }
    },
    close() {
      return closeTopLayerDialog(dialog);
    },
    isOpen() {
      return dialog.open;
    },
  };
}
