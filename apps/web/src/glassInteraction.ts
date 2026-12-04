const glassTargets = [
  '.tool-button',
  '.floating-add',
  '.timeline-week-nav > button',
  '.timeline-sync',
  '.week-nav > button',
  '.settings-feature-row > .settings-switch',
  '.settings-info-button',
  '.settings-feature-actions > button',
  '.palette-disclosure',
  '.palette-choice',
  '.calendar-screen button:not(.calendar-date)',
  '.weather-location-picker button',
  '.memory-actions > button',
  '.media-actions > button',
  '.move-memory-controls button',
  '.context-restore',
  '.weekly-memory-open',
  '.anniversary-hide',
  '.journal-page button.primary',
].join(',');

export function installGlassInteraction(root: HTMLElement) {
  let active: {element: HTMLElement; pointerID: number; resetTimer?: number} | undefined;

  function move(element: HTMLElement, clientX: number, clientY: number) {
    const bounds = element.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height));
    element.style.setProperty('--glass-x', `${x * 100}%`);
    element.style.setProperty('--glass-y', `${y * 100}%`);
    element.style.setProperty('--glass-tilt-x', `${(0.5 - y) * 2.2}deg`);
    element.style.setProperty('--glass-tilt-y', `${(x - 0.5) * 2.2}deg`);
  }

  function clear() {
    if (!active) return;
    if (active.resetTimer) window.clearTimeout(active.resetTimer);
    const element = active.element;
    active = undefined;
    element.removeAttribute('data-glass-active');
    element.style.removeProperty('--glass-x');
    element.style.removeProperty('--glass-y');
    element.style.removeProperty('--glass-tilt-x');
    element.style.removeProperty('--glass-tilt-y');
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    const element = event.target.closest<HTMLElement>(glassTargets);
    if (!element || !root.contains(element) || (element instanceof HTMLButtonElement && element.disabled)) return;
    clear();
    active = {element, pointerID: event.pointerId};
    element.setAttribute('data-glass-active', 'true');
    move(element, event.clientX, event.clientY);
  }

  function onPointerMove(event: PointerEvent) {
    if (active?.pointerID === event.pointerId) move(active.element, event.clientX, event.clientY);
  }

  function onPointerEnd(event: PointerEvent) {
    if (active?.pointerID !== event.pointerId) return;
    const element = active.element;
    active.resetTimer = window.setTimeout(clear, 170);
    element.removeAttribute('data-glass-active');
  }

  root.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, {passive: true});
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  return () => {
    root.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerEnd);
    clear();
  };
}
