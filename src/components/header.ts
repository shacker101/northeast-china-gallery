import { AUTHOR_INFO, CHAPTERS, type ChapterId } from '../data/catalog';

export type ViewMode = 'editorial' | 'contact';
export type ThemeMode = 'dark' | 'light';

export interface HeaderController {
  setViewMode: (mode: ViewMode) => void;
  setTheme: (theme: ThemeMode) => void;
  observeChapters: (root: HTMLElement) => void;
}

export function renderHeader(
  container: HTMLElement,
  callbacks: {
    onChangeView: (mode: ViewMode) => void;
    onToggleTheme: () => void;
    onOpenAbout: () => void;
    onNavigateChapter: (chapterId: ChapterId) => void;
  }
): HeaderController {
  container.innerHTML = `
    <div class="container header-inner">
      <a class="brand-link" href="#top" aria-label="${AUTHOR_INFO.exhibitionZh} 回到顶部">
        <span class="brand-zh">${AUTHOR_INFO.exhibitionZh}</span>
        <span class="brand-en">${AUTHOR_INFO.exhibitionEn}</span>
      </a>

      <nav class="chapter-nav" aria-label="展览章节导航">
        ${CHAPTERS.map(
          (ch) => `
          <a class="chapter-nav-link" href="#chapter-${ch.id}" data-chapter-link="${ch.id}">
            <span class="chapter-nav-roman">${ch.roman}</span>
            <span>${ch.titleZh}</span>
          </a>
        `
        ).join('')}
      </nav>

      <div class="header-actions">
        <div class="segmented-toggle" role="group" aria-label="视图模式切换">
          <button type="button" class="seg-btn" data-view-btn="editorial" aria-pressed="true">策展画册</button>
          <button type="button" class="seg-btn" data-view-btn="contact" aria-pressed="false">印样全览</button>
        </div>
        <button type="button" class="icon-btn" id="theme-toggle-btn" aria-label="切换暗房或宣纸主题">
          <span data-theme-label>宣纸</span>
        </button>
        <button type="button" class="icon-btn" id="about-open-btn">展览志</button>
      </div>
    </div>
  `;

  const viewBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-view-btn]'));
  const chapterLinks = Array.from(container.querySelectorAll<HTMLAnchorElement>('[data-chapter-link]'));
  const themeBtn = container.querySelector<HTMLButtonElement>('#theme-toggle-btn')!;
  const themeLabel = themeBtn.querySelector<HTMLElement>('[data-theme-label]')!;
  const aboutBtn = container.querySelector<HTMLButtonElement>('#about-open-btn')!;

  for (const btn of viewBtns) {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.viewBtn as ViewMode;
      callbacks.onChangeView(mode);
    });
  }

  for (const link of chapterLinks) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const id = link.dataset.chapterLink as ChapterId;
      callbacks.onNavigateChapter(id);
    });
  }

  themeBtn.addEventListener('click', callbacks.onToggleTheme);
  aboutBtn.addEventListener('click', callbacks.onOpenAbout);

  let currentSections: HTMLElement[] = [];
  let currentMode: ViewMode = 'editorial';
  let rafPending = false;

  function updateActiveChapter() {
    rafPending = false;
    if (currentMode !== 'editorial' || currentSections.length === 0) {
      for (const link of chapterLinks) link.removeAttribute('aria-current');
      return;
    }

    const triggerY = Math.max(120, window.innerHeight * 0.32);
    let activeId: string | null = null;
    for (const sec of currentSections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= triggerY) {
        activeId = sec.dataset.chapterSection ?? null;
      }
    }

    for (const link of chapterLinks) {
      if (activeId && link.dataset.chapterLink === activeId) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function scheduleChapterUpdate() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(updateActiveChapter);
  }

  window.addEventListener('scroll', scheduleChapterUpdate, { passive: true });
  window.addEventListener('resize', scheduleChapterUpdate, { passive: true });

  return {
    setViewMode(mode: ViewMode) {
      currentMode = mode;
      for (const btn of viewBtns) {
        btn.setAttribute('aria-pressed', String(btn.dataset.viewBtn === mode));
      }
      const nav = container.querySelector<HTMLElement>('.chapter-nav');
      if (nav) {
        nav.style.visibility = mode === 'editorial' ? 'visible' : 'hidden';
      }
      scheduleChapterUpdate();
    },
    setTheme(theme: ThemeMode) {
      themeLabel.textContent = theme === 'dark' ? '宣纸' : '暗房';
      themeBtn.setAttribute(
        'aria-label',
        theme === 'dark' ? '切换至宣纸浅色主题' : '切换至暗房深色主题'
      );
    },
    observeChapters(root: HTMLElement) {
      currentSections = Array.from(root.querySelectorAll<HTMLElement>('[data-chapter-section]'));
      updateActiveChapter();
    },
  };
}
