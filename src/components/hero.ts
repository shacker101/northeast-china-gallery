import { AUTHOR_INFO, HERO_PHOTOS, PHOTOS, type PhotoRecord } from '../data/catalog';
import { runViewTransition } from '../utils/view-transition';

export function renderHero(
  container: HTMLElement,
  callbacks: {
    onEnterGallery: () => void;
    onInspectPhoto: (photoId: string) => void;
  }
): void {
  let activePhoto: PhotoRecord = HERO_PHOTOS[0];

  container.innerHTML = `
    <div class="hero-backdrop">
      <picture id="hero-picture">
        <source id="hero-source-webp" srcset="${activePhoto.srcLargeWebp} 2200w, ${activePhoto.srcMedWebp} 1280w" sizes="100vw" type="image/webp" />
        <img
          id="hero-img"
          class="hero-image"
          src="${activePhoto.srcMedJpg}"
          alt="${activePhoto.titleZh} — ${activePhoto.titleEn}"
          width="${activePhoto.width}"
          height="${activePhoto.height}"
          fetchpriority="high"
          decoding="async"
        />
      </picture>
      <div class="hero-scrim" aria-hidden="true"></div>
    </div>

    <div class="container hero-content">
      <div>
        <div class="hero-eyebrow">
          <span class="hero-dot" aria-hidden="true"></span>
          <span>MONOGRAPH · ${PHOTOS.length} PLATES</span>
        </div>
        <h1 class="hero-title">
          ${AUTHOR_INFO.exhibitionZh}
          <span class="hero-title-en">${AUTHOR_INFO.exhibitionEn}</span>
        </h1>
        <p class="hero-subtitle">${AUTHOR_INFO.subtitleZh}</p>
        <div class="hero-meta-row">
          <button type="button" class="hero-cta" id="hero-enter-btn">进入画册观展 ↓</button>
          <span class="hero-author-badge">摄影 · ${AUTHOR_INFO.displayName}</span>
        </div>
      </div>

      <div class="hero-switcher">
        <button type="button" class="hero-caption-card" id="hero-inspect-btn" style="background:none;border:0;padding:0;" aria-label="在灯箱中查看当前封面作品">
          <div class="hero-caption-title" id="hero-caption-title">${activePhoto.plateCode} · ${activePhoto.titleZh}</div>
          <div id="hero-caption-exif">${activePhoto.focalLengthLabel} · ${activePhoto.apertureLabel} · ${activePhoto.shutter}s · ISO ${activePhoto.iso}</div>
        </button>
        <div class="hero-pills" role="group" aria-label="封面代表作切换">
          ${HERO_PHOTOS.map(
            (p, idx) => `
            <button
              type="button"
              class="hero-pill"
              data-hero-id="${p.id}"
              aria-pressed="${idx === 0 ? 'true' : 'false'}"
            >0${idx + 1} ${p.titleZh}</button>
          `
          ).join('')}
        </div>
      </div>
    </div>
  `;

  const sourceWebp = container.querySelector<HTMLSourceElement>('#hero-source-webp')!;
  const heroImg = container.querySelector<HTMLImageElement>('#hero-img')!;
  const captionTitle = container.querySelector<HTMLElement>('#hero-caption-title')!;
  const captionExif = container.querySelector<HTMLElement>('#hero-caption-exif')!;
  const pills = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-hero-id]'));

  container.querySelector('#hero-enter-btn')?.addEventListener('click', callbacks.onEnterGallery);
  container.querySelector('#hero-inspect-btn')?.addEventListener('click', () => {
    callbacks.onInspectPhoto(activePhoto.id);
  });

  for (const pill of pills) {
    pill.addEventListener('click', () => {
      const target = HERO_PHOTOS.find((p) => p.id === pill.dataset.heroId);
      if (!target || target.id === activePhoto.id) return;

      runViewTransition(() => {
        activePhoto = target;
        sourceWebp.srcset = `${target.srcLargeWebp} 2200w, ${target.srcMedWebp} 1280w`;
        heroImg.src = target.srcMedJpg;
        heroImg.alt = `${target.titleZh} — ${target.titleEn}`;
        heroImg.width = target.width;
        heroImg.height = target.height;
        captionTitle.textContent = `${target.plateCode} · ${target.titleZh}`;
        captionExif.textContent = `${target.focalLengthLabel} · ${target.apertureLabel} · ${target.shutter}s · ISO ${target.iso}`;
        for (const btn of pills) {
          btn.setAttribute('aria-pressed', String(btn.dataset.heroId === target.id));
        }
      });
    });
  }
}
