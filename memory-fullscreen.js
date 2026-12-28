(() => {
  'use strict';
  const frame = document.querySelector('[data-figure="12"] iframe');
  if (!frame) return;
  const figure = frame.closest('figure');
  let saved = null;
  const rules = document.createElement('style');
  rules.textContent = 'iframe.memory-fullscreen{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;z-index:2147483640!important;background:#f2eadb!important}';
  document.head.appendChild(rules);
  const syncViewport = () => requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || event.data?.type !== 'museum-memory-lock') return;
    if (event.data.locked && !saved) {
      saved = {height:frame.style.height, figureMinHeight:figure.style.minHeight};
      figure.style.minHeight = `${frame.getBoundingClientRect().height}px`;
      frame.classList.add('memory-fullscreen');
      syncViewport();
    } else if (!event.data.locked && saved) {
      frame.classList.remove('memory-fullscreen');
      frame.style.height = saved.height;
      figure.style.minHeight = saved.figureMinHeight;
      saved = null;
      syncViewport();
    }
  });
})();
