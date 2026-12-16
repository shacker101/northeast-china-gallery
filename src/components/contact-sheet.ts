import { ALL_TAGS, CHAPTERS, PHOTOS, type ChapterId, type Orientation, type PhotoRecord } from '../data/catalog';

export type FocalFilter = 'all' | 'wide' | 'normal' | 'tele';

export interface ContactSheetController {
  applyTagFilter: (tag: string) => void;
  resetFilters: () => void;
}

export function renderContactSheetView(
  container: HTMLElement,
  onOpenPhoto: (photoId: string, listIds: string[]) => void
): ContactSheetController {
  let chapterFilter: ChapterId | 'all' = 'all';
  let orientationFilter: Orientation | 'all' = 'all';
  let focalFilter: FocalFilter = 'all';
  let tagFilter: string | 'all' = 'all';

  container.innerHTML = `
    <section class="container contact-section" aria-labelledby="contact-heading">
      <div class="view-header-bar">
        <div>
          <p class="section-kicker">CONTACT SHEET · 印样全览</p>
          <h2 class="view-heading" id="contact-heading" tabindex="-1">全卷 51 幅底片索引</h2>
          <p class="view-subheading">按章节、画幅比例、焦段或主题标签即时检索全部摄影作品，所有缩略图均保留原始构图比例。</p>
        </div>
      </div>

      <div class="filter-toolbar" role="region" aria-label="作品筛选器">
        <div class="filter-row" data-filter-group="chapter">
          <span class="filter-group-label">章节</span>
          <button type="button" class="filter-chip" data-chapter="all" aria-pressed="true">全部 (${PHOTOS.length})</button>
          ${CHAPTERS.map(
            (c) => `
            <button type="button" class="filter-chip" data-chapter="${c.id}" aria-pressed="false">${c.roman}. ${c.titleZh}</button>
          `
          ).join('')}
        </div>

        <div class="filter-row" data-filter-group="orientation">
          <span class="filter-group-label">画幅</span>
          <button type="button" class="filter-chip" data-orientation="all" aria-pressed="true">全部</button>
          <button type="button" class="filter-chip" data-orientation="landscape" aria-pressed="false">横幅 3:2</button>
          <button type="button" class="filter-chip" data-orientation="portrait" aria-pressed="false">竖幅 2:3</button>
          <button type="button" class="filter-chip" data-orientation="panorama" aria-pressed="false">宽银幕 21:9</button>
        </div>

        <div class="filter-row" data-filter-group="focal">
          <span class="filter-group-label">焦段</span>
          <button type="button" class="filter-chip" data-focal="all" aria-pressed="true">全部</button>
          <button type="button" class="filter-chip" data-focal="wide" aria-pressed="false">广角 ≤35mm</button>
          <button type="button" class="filter-chip" data-focal="normal" aria-pressed="false">标准 36–55mm</button>
          <button type="button" class="filter-chip" data-focal="tele" aria-pressed="false">中焦 ≥56mm</button>
        </div>

        <div class="filter-row" data-filter-group="tag">
          <span class="filter-group-label">主题</span>
          <button type="button" class="filter-chip" data-tag="all" aria-pressed="true">全部</button>
          ${ALL_TAGS.slice(0, 10)
            .map(
              (t) => `
            <button type="button" class="filter-chip" data-tag="${t.tag}" aria-pressed="false">${t.tag} (${t.count})</button>
          `
            )
            .join('')}
        </div>

        <div class="filter-summary-row">
          <span id="contact-count-label">当前显示 ${PHOTOS.length} / ${PHOTOS.length} 幅作品</span>
          <button type="button" class="icon-btn" id="contact-reset-btn">重置筛选</button>
        </div>
      </div>

      <div id="contact-grid-host"></div>
    </section>
  `;

  const countLabel = container.querySelector<HTMLElement>('#contact-count-label')!;
  const gridHost = container.querySelector<HTMLElement>('#contact-grid-host')!;
  const resetBtn = container.querySelector<HTMLButtonElement>('#contact-reset-btn')!;

  function matches(p: PhotoRecord): boolean {
    if (chapterFilter !== 'all' && p.chapterId !== chapterFilter) return false;
    if (orientationFilter !== 'all' && p.orientation !== orientationFilter) return false;
    if (focalFilter === 'wide' && p.focalLengthMm > 35) return false;
    if (focalFilter === 'normal' && (p.focalLengthMm <= 35 || p.focalLengthMm > 55)) return false;
    if (focalFilter === 'tele' && p.focalLengthMm <= 55) return false;
    if (tagFilter !== 'all' && !p.tags.includes(tagFilter)) return false;
    return true;
  }

  function syncButtons() {
    container.querySelectorAll<HTMLButtonElement>('[data-chapter]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.chapter === chapterFilter));
    });
    container.querySelectorAll<HTMLButtonElement>('[data-orientation]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.orientation === orientationFilter));
    });
    container.querySelectorAll<HTMLButtonElement>('[data-focal]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.focal === focalFilter));
    });
    container.querySelectorAll<HTMLButtonElement>('[data-tag]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.tag === tagFilter));
    });
  }

  function renderGrid() {
    syncButtons();
    const filtered = PHOTOS.filter(matches);
    const filteredIds = filtered.map((p) => p.id);
    countLabel.textContent = `当前显示 ${filtered.length} / ${PHOTOS.length} 幅作品`;

    if (filtered.length === 0) {
      gridHost.innerHTML = `
        <div class="empty-state">
          <p>当前筛选条件下没有匹配的作品。</p>
          <button type="button" class="hero-cta" id="empty-reset-btn">清除全部筛选条件</button>
        </div>
      `;
      gridHost.querySelector('#empty-reset-btn')?.addEventListener('click', resetFilters);
      return;
    }

    gridHost.innerHTML = `
      <div class="contact-grid">
        ${filtered
          .map(
            (p) => `
          <button
            type="button"
            class="contact-card"
            data-contact-photo="${p.id}"
            aria-label="查看 ${p.plateCode} ${p.titleZh}"
          >
            <div class="contact-thumb-box" style="background-image: url('${p.lqip}'); background-size: cover;">
              <img
                class="contact-thumb-img"
                src="${p.srcThumbWebp}"
                alt="${p.titleZh}"
                width="${p.width}"
                height="${p.height}"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div class="contact-meta">
              <div class="contact-meta-top">
                <span>#${String(p.plateNumber).padStart(2, '0')}</span>
                <span>${p.day.slice(5)} ${p.time}</span>
              </div>
              <div class="contact-title">${p.titleZh}</div>
              <div class="contact-exif">${p.focalLengthLabel} · ${p.apertureLabel} · ISO ${p.iso}</div>
            </div>
          </button>
        `
          )
          .join('')}
      </div>
    `;

    gridHost.onclick = (e) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('[data-contact-photo]');
      if (!card) return;
      const id = card.dataset.contactPhoto;
      if (id) {
        onOpenPhoto(id, filteredIds);
      }
    };
  }

  function resetFilters() {
    chapterFilter = 'all';
    orientationFilter = 'all';
    focalFilter = 'all';
    tagFilter = 'all';
    renderGrid();
  }

  container.querySelector('[data-filter-group="chapter"]')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-chapter]');
    if (!btn) return;
    chapterFilter = btn.dataset.chapter as ChapterId | 'all';
    renderGrid();
  });

  container.querySelector('[data-filter-group="orientation"]')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-orientation]');
    if (!btn) return;
    orientationFilter = btn.dataset.orientation as Orientation | 'all';
    renderGrid();
  });

  container.querySelector('[data-filter-group="focal"]')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-focal]');
    if (!btn) return;
    focalFilter = btn.dataset.focal as FocalFilter;
    renderGrid();
  });

  container.querySelector('[data-filter-group="tag"]')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tag]');
    if (!btn) return;
    tagFilter = btn.dataset.tag ?? 'all';
    renderGrid();
  });

  resetBtn.addEventListener('click', resetFilters);
  renderGrid();

  return {
    applyTagFilter(tag: string) {
      chapterFilter = 'all';
      orientationFilter = 'all';
      focalFilter = 'all';
      tagFilter = tag;
      renderGrid();
    },
    resetFilters,
  };
}
