export function initScrollProgressFallback(progressEl: HTMLElement): void {
  if (
    CSS.supports('animation-timeline', 'scroll()') ||
    !window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  ) {
    return;
  }

  const update = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progressEl.style.transform = `scaleX(${ratio})`;
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

export function observeRevealFallback(container: ParentNode): void {
  if (
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)') ||
    !window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  ) {
    return;
  }

  const targets = Array.from(container.querySelectorAll<HTMLElement>('.reveal-plate'));
  if (targets.length === 0) return;

  for (const el of targets) {
    el.style.opacity = '0.2';
    el.style.transform = 'translateY(16px)';
    el.style.transition = 'opacity 0.45s ease-out, transform 0.45s ease-out';
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const el = entry.target as HTMLElement;
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';
          observer.unobserve(el);
        }
      }
    },
    { threshold: 0.08 }
  );

  for (const el of targets) {
    observer.observe(el);
  }
}
