export function runViewTransition(
  updateDOM: () => void,
  focusTarget?: () => HTMLElement | null
): void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (!docWithVT.startViewTransition || prefersReduced) {
    updateDOM();
    focusTarget?.()?.focus({ preventScroll: true });
    return;
  }

  const transition = docWithVT.startViewTransition(() => {
    updateDOM();
  });

  transition.finished.finally(() => {
    focusTarget?.()?.focus({ preventScroll: true });
  });
}
