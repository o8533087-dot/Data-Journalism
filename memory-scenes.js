(() => {
  'use strict';

  const clamp = value => Math.max(0, Math.min(1, value));

  function smooth(start, end, value) {
    const amount = clamp((value - start) / (end - start));
    return amount * amount * (3 - 2 * amount);
  }

  function readingPosition(centers, focus) {
    if (centers.length < 2) return 0;
    let index = 0;
    while (index < centers.length - 2 && focus > centers[index + 1]) index++;
    return index + (focus - centers[index]) / Math.max(1, centers[index + 1] - centers[index]);
  }

  window.createMemoryPlayback = story => {
    const cards = [...story.querySelectorAll('.memory-card')];
    const scenes = [...story.querySelectorAll('.memory-scene')].map(element => ({
      element,
      start: Number(element.dataset.start),
      end: Number(element.dataset.end),
      zoom: element.dataset.zoom,
      figures: [...element.querySelectorAll('.memory-figure')].map(element => ({
        element,
        from: Number(element.dataset.from),
        to: Number(element.dataset.to),
        anchored: element.hasAttribute('data-edge-lock')
      }))
    }));

    return (viewportTop, height, reduced) => {
      const cardBounds = cards.map(card => {
        const top = card.parentElement.getBoundingClientRect().top + card.offsetTop;
        return {top, bottom: top + card.offsetHeight};
      });
      const centers = cardBounds.map(({top, bottom}) => (top + bottom) / 2);
      const position = readingPosition(centers, viewportTop + height * .5);
      const currentCard = Math.round(position);

      cards.forEach((card, index) => {
        const {top, bottom} = cardBounds[index];
        const enter = smooth(0, .3, (viewportTop + height - top) / height);
        const exit = smooth(0, .3, (bottom - viewportTop) / height);
        const opacity = reduced ? 1 : Math.min(enter, exit);
        const offset = reduced ? 0 : 22 * (exit - enter);
        card.style.setProperty('--card-opacity', opacity.toFixed(3));
        card.style.setProperty('--card-move', `${offset.toFixed(1)}px`);
      });

      scenes.forEach(({element, start, end, zoom, figures}, index) => {
        let visible = 1;
        if (index > 0) {
          visible = reduced ? Number(currentCard >= start) : smooth(start - .82, start - .38, position);
        }
        const progress = clamp((position - start + .5) / (end - start + 1));
        let scale = 1;
        if (!reduced && zoom === 'out') scale = 1.10 - .08 * progress;
        if (!reduced && zoom === 'in') scale = 1 + .035 * progress;
        element.style.setProperty('--scene-opacity', visible.toFixed(3));
        element.style.setProperty('--zoom', scale.toFixed(4));

        figures.forEach(({element, from, to, anchored}) => {
          const enter = smooth(from - .43, from - .05, position);
          const exit = 1 - smooth(to + .10, to + .48, position);
          const opacity = reduced ? Number(currentCard >= from && currentCard <= to) : enter * exit;
          const offset = reduced ? 0 : 22 * (1 - enter) - (anchored ? 0 : 14 * (1 - exit));
          element.style.setProperty('--figure-opacity', opacity.toFixed(3));
          element.style.setProperty('--figure-move', `${offset.toFixed(1)}px`);
        });
      });
    };
  };
})();
