import { AUTHOR_INFO, CHAPTER_GROUPS, TELEMETRY, type PhotoRecord } from '../data/catalog';
import { observeRevealFallback } from '../utils/scroll-fallback';

function plateClass(photo: PhotoRecord): string {
  return `plate-card plate-card--span-${photo.span} reveal-plate`;
}

function plateSizes(photo: PhotoRecord): string {
  if (photo.span === 12) return '(max-width: 680px) 100vw, 1340px';
  if (photo.span === 8) return '(max-width: 680px) 100vw, 900px';
  if (photo.span === 4) return '(max-width: 680px) 100vw, 440px';
  return '(max-width: 680px) 100vw, 660px';
}

export function renderEditorialView(
  container: HTMLElement,
  onOpenPhoto: (photoId: string, listIds: string[]) => void
): void {
  const allIds = CHAPTER_GROUPS.flatMap((g) => g.photos.map((p) => p.id));

  container.innerHTML = `
    <section class="preface-section" id="preface" aria-labelledby="preface-heading">
      <div class="container preface-grid">
        <div>
          <p class="section-kicker">CURATORIAL STATEMENT · 策展前言</p>
          <h2 class="preface-heading" id="preface-heading" tabindex="-1">在零下十度的晴空与暮色之间</h2>
          <div class="preface-body">
            ${AUTHOR_INFO.statementZh.map((p) => `<p>${p}</p>`).join('')}
          </div>
          <p class="preface-en">${AUTHOR_INFO.statementEn}</p>
          <p class="preface-signoff">—— ${AUTHOR_INFO.displayName} · 2026 年 11 月</p>
        </div>

        <aside class="telemetry-card" aria-label="四日拍摄遥测统计">
          <div class="telemetry-header">
            <h3 class="telemetry-title">四日影像遥测 · Field Telemetry</h3>
            <span class="telemetry-gear">NIKON Z 7 · 24–70/2.8S</span>
          </div>

          <div class="telemetry-kpis">
            <div class="kpi-box">
              <div class="kpi-value">${TELEMETRY.total}</div>
              <div class="kpi-label">总收录图版</div>
            </div>
            <div class="kpi-box">
              <div class="kpi-value">${TELEMETRY.landscapeCount} / ${TELEMETRY.portraitCount}</div>
              <div class="kpi-label">横幅 / 竖幅</div>
            </div>
            <div class="kpi-box">
              <div class="kpi-value">${TELEMETRY.panoramaCount}</div>
              <div class="kpi-label">21:9 宽银幕</div>
            </div>
          </div>

          <div class="telemetry-group">
            <h4 class="telemetry-group-title">四日拍摄分布 · Daily Cadence</h4>
            <div class="bar-list">
              ${TELEMETRY.dayBuckets
                .map(
                  (d) => `
                <div class="bar-row">
                  <span class="bar-label">${d.dayLabel}</span>
                  <div class="bar-track" aria-hidden="true">
                    <div class="bar-fill" style="width: ${Math.max(4, d.pct)}%"></div>
                  </div>
                  <span class="bar-count">${d.count}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="telemetry-group">
            <h4 class="telemetry-group-title">焦段分布 · Focal Distribution</h4>
            <div class="bar-list">
              ${TELEMETRY.focalBuckets
                .map(
                  (f) => `
                <div class="bar-row">
                  <span class="bar-label">${f.label}</span>
                  <div class="bar-track" aria-hidden="true">
                    <div class="bar-fill" style="width: ${Math.max(6, f.pct)}%"></div>
                  </div>
                  <span class="bar-count">${f.count}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="telemetry-foot">
            <span>${TELEMETRY.apertureRange}</span>
            <span>${TELEMETRY.isoRange}</span>
          </div>
        </aside>
      </div>
    </section>

    <div class="container">
      ${CHAPTER_GROUPS.map(
        ({ chapter, photos }) => `
        <section
          class="chapter-section"
          id="chapter-${chapter.id}"
          data-chapter-section="${chapter.id}"
          aria-labelledby="chapter-heading-${chapter.id}"
        >
          <header class="chapter-header">
            <div class="chapter-roman" aria-hidden="true">${chapter.roman}</div>
            <div>
              <div class="chapter-meta-line">
                <span>${chapter.plateRange}</span>
                <span>${chapter.period}</span>
                <span>${chapter.location}</span>
                <span>${photos.length} PLATES</span>
              </div>
              <h2 class="chapter-title" id="chapter-heading-${chapter.id}">
                ${chapter.titleZh}
                <span class="chapter-title-en">${chapter.titleEn}</span>
              </h2>
              <p class="chapter-intro">${chapter.introZh}</p>
            </div>
          </header>

          <div class="editorial-grid">
            ${photos
              .map(
                (photo) => `
              <figure class="${plateClass(photo)}" data-photo-id="${photo.id}">
                <button
                  type="button"
                  class="plate-trigger"
                  data-open-photo="${photo.id}"
                  aria-label="查看大图 ${photo.plateCode} ${photo.titleZh}"
                >
                  <div
                    class="plate-frame"
                    style="aspect-ratio: ${photo.width} / ${photo.height}; background-image: url('${photo.lqip}');"
                  >
                    <picture>
                      <source
                        srcset="${photo.srcThumbWebp} 640w, ${photo.srcMedWebp} 1280w"
                        sizes="${plateSizes(photo)}"
                        type="image/webp"
                      />
                      <img
                        class="plate-img"
                        src="${photo.srcMedJpg}"
                        alt="${photo.titleZh} — ${photo.caption}"
                        width="${photo.width}"
                        height="${photo.height}"
                        loading="lazy"
                        decoding="async"
                      />
                    </picture>
                    ${
                      photo.orientation === 'panorama'
                        ? '<span class="plate-badge">CINEMA 2.33:1</span>'
                        : ''
                    }
                  </div>
                </button>
                <figcaption class="plate-caption">
                  <div class="plate-caption-main">
                    <span class="plate-num">${photo.plateCode}</span>
                    <span class="plate-title">${photo.titleZh}</span>
                  </div>
                  <span class="plate-exif">${photo.focalLengthLabel} · ${photo.apertureLabel}</span>
                </figcaption>
              </figure>
            `
              )
              .join('')}
          </div>
        </section>
      `
      ).join('')}
    </div>
  `;

  container.addEventListener('click', (event) => {
    const trigger = (event.target as HTMLElement).closest<HTMLElement>('[data-open-photo]');
    if (!trigger) return;
    const photoId = trigger.dataset.openPhoto;
    if (photoId) {
      onOpenPhoto(photoId, allIds);
    }
  });

  observeRevealFallback(container);
}
