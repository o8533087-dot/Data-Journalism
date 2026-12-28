(() => {
  'use strict';

  const story = document.querySelector('.memory-inline .memory-story');
  if (!story) return;

  const run = story.querySelector('.memory-run');
  const cards = run.querySelectorAll('.memory-card');
  const lastCard = cards[cards.length - 1];
  const play = window.createMemoryPlayback(story);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function smooth(start, end, value) {
    const progress = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
  }

  function draw() {
    frame = 0;
    const bounds = run.getBoundingClientRect();
    const height = innerHeight;
    if (bounds.bottom < 0 || bounds.top > height) return;

    const entryProgress = 1 - bounds.top / height;
    const arrival = smooth(.08, .9, entryProgress);
    const departure = smooth(.05, .65, lastCard.getBoundingClientRect().bottom / height);
    const paperOpacity = reduced.matches ? 0 : 1 - arrival * departure;
    run.style.setProperty('--paper-veil', paperOpacity.toFixed(3));
    run.style.setProperty('--entry-edge', smooth(.58, .98, entryProgress).toFixed(3));
    run.style.setProperty('--exit-edge', smooth(.62, 1, bounds.bottom / height).toFixed(3));
    play(0, height, reduced.matches);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule, {passive: true});
  reduced.addEventListener?.('change', schedule);
  document.fonts?.ready.then(schedule);
  schedule();
})();
