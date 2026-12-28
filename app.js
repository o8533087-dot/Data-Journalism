(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    root.classList.add('js-ready');
  }
  const frames = [...document.querySelectorAll('iframe')];
  const memory = document.querySelector('[data-figure="12"] iframe');
  const heat = document.querySelector('[data-figure="8"] iframe');
  if (heat) {
    let entered = false, loaded = false, started = false;
    const playOnEntry = () => {
      if (!entered || !loaded || started) return;
      started = true;
      heat.contentWindow?.postMessage({type:'museum-heat-enter'}, '*');
    };
    heat.addEventListener('load', () => {loaded = true; playOnEntry();});
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .2)) {
          entered = true; observer.disconnect(); playOnEntry();
        }
      }, {threshold: [.2]});
      observer.observe(heat);
    } else {entered = true; playOnEntry();}
  }
  const ranking = document.querySelector('[data-figure="19"] iframe');
  const mobileStyles = document.getElementById('mobile-styles');
  if (ranking && mobileStyles) {
    const mobileLayout = matchMedia(mobileStyles.media);
    const syncNoteLayout = () => ranking.contentWindow?.postMessage({type:'museum-note-layout', mobile:mobileLayout.matches}, '*');
    ranking.addEventListener('load', syncNoteLayout);
    mobileLayout.addEventListener('change', syncNoteLayout);
  }
  let memoryOverflow = null;

  const inform = frame => {
    if (frame.contentWindow) frame.contentWindow.postMessage({ type:'museum-motion', enabled:!reduced.matches }, '*');
  };
  frames.forEach(frame => frame.addEventListener('load', () => inform(frame)));
  reduced.addEventListener('change', () => frames.forEach(inform));
  window.addEventListener('message', event => {
    if (!event.data) return;
    const frame = frames.find(item => item.contentWindow === event.source);
    if (event.data.type === 'museum-memory-lock' && frame === memory) {
      if (event.data.locked && memoryOverflow === null) { memoryOverflow = root.style.overflow; root.style.overflow = 'hidden'; }
      else if (!event.data.locked && memoryOverflow !== null) { root.style.overflow = memoryOverflow; memoryOverflow = null; }
      return;
    }
    if (event.data.type === 'museum-chart-reveal') {
      if (frame) window.scrollTo({top: Math.max(0, frame.getBoundingClientRect().top + window.scrollY - 12), behavior: reduced.matches ? 'instant' : 'smooth'});
      return;
    }
    if (event.data.type !== 'museum-chart-height') return;
    const height = Number(event.data.height);
    if (frame?.closest('.ledger-scroll:not(.ledger-mobile)')) return;
    if (frame && Number.isFinite(height) && height > 0 && height < 50000) {
      frame.style.height = Math.ceil(height) + 'px';
      frame.dataset.ready = 'true';
    }
  });
})();
