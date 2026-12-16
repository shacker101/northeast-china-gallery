import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource-variable/noto-serif-sc';
import '@fontsource-variable/noto-sans-sc';

import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/gallery.css';
import './styles/lightbox.css';

import { AUTHOR_INFO, PHOTO_BY_ID, PHOTOS, type ChapterId } from './data/catalog';
import { renderHeader, type ThemeMode, type ViewMode } from './components/header';
import { renderHero } from './components/hero';
import { renderEditorialView } from './components/editorial';
import { renderContactSheetView, type ContactSheetController } from './components/contact-sheet';
import { createLightbox } from './components/lightbox';
import { createAboutDialog } from './components/about-dialog';
import { initScrollProgressFallback } from './utils/scroll-fallback';
import { runViewTransition } from './utils/view-transition';

function bootstrap(): void {
  const progressEl = document.querySelector<HTMLElement>('#scroll-progress')!;
  const headerEl = document.querySelector<HTMLElement>('#site-header')!;
  const heroEl = document.querySelector<HTMLElement>('#hero-section')!;
  const editorialRoot = document.querySelector<HTMLElement>('#editorial-view')!;
  const contactRoot = document.querySelector<HTMLElement>('#contact-view')!;
  const footerEl = document.querySelector<HTMLElement>('#site-footer')!;
  const lightboxDialog = document.querySelector<HTMLDialogElement>('#lightbox-dialog')!;
  const aboutDialog = document.querySelector<HTMLDialogElement>('#about-dialog')!;

  let currentView: ViewMode = 'editorial';
  let currentTheme: ThemeMode = 'dark';
  try {
    const saved = localStorage.getItem('ncg-theme');
    if (saved === 'light' || saved === 'dark') currentTheme = saved;
  } catch {
    // ignore storage errors
  }

  function applyTheme(theme: ThemeMode) {
    currentTheme = theme;
    if (theme === 'light') {
      document.documentElement.dataset.theme = 'light';
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem('ncg-theme', theme);
    } catch {
      // ignore
    }
    headerCtrl.setTheme(theme);
  }

  let contactCtrl: ContactSheetController | null = null;

  const aboutCtrl = createAboutDialog(aboutDialog);

  const lightboxCtrl = createLightbox(lightboxDialog, {
    onSelectTag(tag) {
      switchView('contact', false);
      contactCtrl?.applyTagFilter(tag);
      contactRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  });

  function switchView(nextView: ViewMode, focusHeading = true) {
    if (nextView === currentView) return;
    currentView = nextView;

    runViewTransition(
      () => {
        if (nextView === 'editorial') {
          editorialRoot.hidden = false;
          contactRoot.hidden = true;
          heroEl.hidden = false;
        } else {
          editorialRoot.hidden = true;
          contactRoot.hidden = false;
          heroEl.hidden = true;
          if (!contactCtrl) {
            contactCtrl = renderContactSheetView(contactRoot, (id, listIds) => {
              lightboxCtrl.open(id, listIds);
            });
          }
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
        headerCtrl.setViewMode(nextView);
      },
      focusHeading
        ? () => {
            if (nextView === 'contact') {
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              return document.querySelector<HTMLElement>('#contact-heading');
            }
            return document.querySelector<HTMLElement>('#preface-heading');
          }
        : undefined
    );
  }

  const headerCtrl = renderHeader(headerEl, {
    onChangeView(mode) {
      switchView(mode, true);
    },
    onToggleTheme() {
      applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
    },
    onOpenAbout() {
      aboutCtrl.open();
    },
    onNavigateChapter(chapterId: ChapterId) {
      if (currentView !== 'editorial') {
        switchView('editorial', false);
      }
      requestAnimationFrame(() => {
        document.getElementById(`chapter-${chapterId}`)?.scrollIntoView({ behavior: 'smooth' });
      });
    },
  });

  applyTheme(currentTheme);

  renderHero(heroEl, {
    onEnterGallery() {
      document.getElementById('preface')?.scrollIntoView({ behavior: 'smooth' });
    },
    onInspectPhoto(photoId) {
      lightboxCtrl.open(
        photoId,
        PHOTOS.map((p) => p.id)
      );
    },
  });

  renderEditorialView(editorialRoot, (photoId, listIds) => {
    lightboxCtrl.open(photoId, listIds);
  });

  headerCtrl.observeChapters(editorialRoot);
  initScrollProgressFallback(progressEl);

  footerEl.innerHTML = `
    <div class="container footer-inner">
      <div>
        <div class="footer-title">${AUTHOR_INFO.exhibitionZh} · ${AUTHOR_INFO.exhibitionEn}</div>
        <div class="footer-meta">摄影作品与策展文本 © 2026 ${AUTHOR_INFO.displayName} · 共 ${PHOTOS.length} 幅作品</div>
      </div>
      <div class="footer-links">
        <button type="button" class="icon-btn" id="footer-contact-btn">印样全览 (51)</button>
        <button type="button" class="icon-btn" id="footer-about-btn">展览志</button>
        <a class="icon-btn" href="#top">回到顶部 ↑</a>
      </div>
    </div>
  `;

  footerEl.querySelector('#footer-contact-btn')?.addEventListener('click', () => {
    switchView('contact', true);
  });
  footerEl.querySelector('#footer-about-btn')?.addEventListener('click', () => {
    aboutCtrl.open();
  });

  function checkHashDeepLink() {
    const match = window.location.hash.match(/^#photo=([A-Za-z0-9_-]+)$/);
    if (match && PHOTO_BY_ID.has(match[1])) {
      lightboxCtrl.open(
        match[1],
        PHOTOS.map((p) => p.id)
      );
    }
  }

  window.addEventListener('hashchange', checkHashDeepLink);
  checkHashDeepLink();
}

bootstrap();
