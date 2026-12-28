(() => {
  'use strict';

  const section = document.querySelector('.ledger-scroll');
  const frame = section?.querySelector('iframe');
  const mobileStyles = document.getElementById('mobile-styles');
  if (!frame || !mobileStyles) return;

  const mobileLayout = matchMedia(mobileStyles.media);
  const spreadSource = frame.getAttribute('src');
  let stopSpreadReading;

  function updateLayout() {
    const mobile = mobileLayout.matches;
    section.classList.toggle('ledger-mobile', mobile);
    if (mobile) {
      stopSpreadReading?.();
      stopSpreadReading = undefined;
      delete section.dataset.ledgerPage;
      delete frame.dataset.ready;
      frame.style.removeProperty('height');
      frame.removeAttribute('tabindex');
      frame.src = 'charts/ledger-updated.html?view=mobile';
      return;
    }

    if (frame.getAttribute('src') !== spreadSource) {
      delete frame.dataset.ready;
      frame.style.removeProperty('height');
      frame.setAttribute('tabindex', '-1');
      frame.src = spreadSource;
    }
    stopSpreadReading = startSpreadReading();
  }

  function startSpreadReading() {
    const listeners = new AbortController();
    const {signal} = listeners;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const pagePositions = [0, 1, 2, 3, 4].map(value => value / 6.45);
    const closingPosition = .78;
    let pending = 0, summaryFrame = 0, lastProgress, lastActive;
    let engaged = false, completed = false, closing = false;
    let page = 0, settledPage = null, opened = false, ready = false, readyAfter = 0;
    let internalMove = false, previousY = scrollY;
    let wheelInGesture = false, wheelTimer = 0, touch = null;

    const sectionTop = () => scrollY + section.getBoundingClientRect().top;
    const positionAt = fraction => sectionTop() + Math.max(1, section.offsetHeight - innerHeight) * fraction;

    function moveToSummary(destination) {
      if (reduced.matches) {
        scrollTo({top: destination, behavior: 'instant'});
        return;
      }
      const start = scrollY;
      const duration = 550;
      const begin = performance.now();
      const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
      function cleanup() {
        events.forEach(type => removeEventListener(type, interrupt, true));
      }
      function interrupt() {
        cancelAnimationFrame(summaryFrame);
        cleanup();
      }
      events.forEach(type => addEventListener(type, interrupt, {capture: true, passive: true, signal}));
      function step(now) {
        const t = Math.min(1, (now - begin) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        scrollTo({top: start + (destination - start) * eased, behavior: 'instant'});
        if (t < 1) summaryFrame = requestAnimationFrame(step);
        else cleanup();
      }
      summaryFrame = requestAnimationFrame(step);
    }

    function report() {
      pending = 0;
      const bounds = section.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height - innerHeight)));
      const book = frame.getBoundingClientRect();
      const visible = Math.max(0, Math.min(book.bottom, innerHeight) - Math.max(book.top, 0));
      const active = visible >= Math.min(book.height * .65, innerHeight * .60) && book.height > 0;
      if (progress === lastProgress && active === lastActive) return;
      lastProgress = progress;
      lastActive = active;
      frame.contentWindow?.postMessage({type: 'museum-ledger-progress', progress, active}, '*');
    }

    function schedule() {
      if (!pending) pending = requestAnimationFrame(report);
    }

    function resize() {
      const width = section.clientWidth;
      const height = innerHeight * .9;
      section.classList.toggle('ledger-compact', width <= 1040 || height <= 680 || width / height <= 1.3 || reduced.matches);
      if (engaged) place(closing ? closingPosition : pagePositions[page]);
      schedule();
    }

    // 账本在同一画面中翻页；正文滚动位置只移动到当前页的锚点。
    function place(fraction) {
      internalMove = true;
      scrollTo({top: positionAt(fraction), behavior: 'instant'});
      previousY = scrollY;
      schedule();
      requestAnimationFrame(() => {internalMove = false;});
    }

    function engage() {
      if (engaged || completed) return;
      engaged = true;
      closing = false;
      page = 0;
      ready = opened && settledPage === 0;
      readyAfter = performance.now() + (ready ? 250 : 0);
      section.dataset.ledgerPage = ready ? '1' : 'opening';
      place(pagePositions[0]);
    }

    function releaseUpwards() {
      engaged = false;
      closing = false;
      ready = false;
      previousY = scrollY;
    }

    function turn(direction) {
      if (!engaged) return;
      if (closing) {
        if (direction < 0) {
          closing = false;
          ready = false;
          section.dataset.ledgerPage = '5';
          place(pagePositions[4]);
        }
        return;
      }
      if (!ready || performance.now() < readyAfter) return;
      if (direction > 0 && page === 4) {
        closing = true;
        ready = false;
        section.dataset.ledgerPage = 'closing';
        place(closingPosition);
        return;
      }
      const next = Math.max(0, Math.min(4, page + direction));
      if (next === page) return;
      page = next;
      ready = false;
      section.dataset.ledgerPage = String(page + 1);
      place(pagePositions[page]);
    }

    // 触控板连续事件属于同一次手势，必须停下来后才能翻下一页。
    function rememberWheel() {
      wheelInGesture = true;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {wheelInGesture = false;}, 260);
    }

    addEventListener('wheel', event => {
      if (event.ctrlKey || event.metaKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      if (!engaged && !completed && delta > 0) {
        const top = sectionTop();
        if (scrollY <= top && scrollY + delta >= top) {
          if (event.cancelable) event.preventDefault();
          rememberWheel();
          engage();
          return;
        }
      }
      if (!engaged) return;
      const first = !wheelInGesture;
      rememberWheel();
      if (delta < 0 && page === 0 && !closing && first) {
        releaseUpwards();
        return;
      }
      if (event.cancelable) event.preventDefault();
      if (first) turn(delta > 0 ? 1 : -1);
    }, {passive: false, capture: true, signal});

    addEventListener('touchstart', event => {
      if (event.touches.length !== 1) {touch = null; return;}
      touch = {startY: event.touches[0].clientY, lastY: event.touches[0].clientY, consumed: false};
    }, {passive: true, capture: true, signal});

    addEventListener('touchmove', event => {
      if (!touch || event.touches.length !== 1) return;
      const y = event.touches[0].clientY;
      const total = touch.startY - y, delta = touch.lastY - y;
      touch.lastY = y;
      if (!engaged && !completed && delta > 0) {
        const top = sectionTop();
        if (scrollY <= top && scrollY + delta >= top) {
          if (event.cancelable) event.preventDefault();
          touch.consumed = true;
          engage();
          return;
        }
      }
      if (!engaged) return;
      if (!touch.consumed && total < -25 && page === 0 && !closing) {
        touch.consumed = true;
        releaseUpwards();
        return;
      }
      if (event.cancelable) event.preventDefault();
      if (!touch.consumed && Math.abs(total) >= 28) {
        touch.consumed = true;
        turn(total > 0 ? 1 : -1);
      }
    }, {passive: false, capture: true, signal});
    addEventListener('touchend', () => {touch = null;}, {passive: true, capture: true, signal});
    addEventListener('touchcancel', () => {touch = null;}, {passive: true, capture: true, signal});

    addEventListener('keydown', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input,textarea,select,button,[contenteditable="true"]')) return;
      const down = ['ArrowDown', 'PageDown', 'End'].includes(event.key) || (event.key === ' ' && !event.shiftKey);
      const up = ['ArrowUp', 'PageUp', 'Home'].includes(event.key) || (event.key === ' ' && event.shiftKey);
      if (!down && !up) return;
      if (!engaged && !completed && down) {
        const top = sectionTop();
        const distance = event.key === 'End' ? Infinity : event.key === 'ArrowDown' ? 60 : innerHeight * .9;
        if (scrollY <= top && scrollY + distance >= top) {
          event.preventDefault();
          if (!event.repeat) engage();
          return;
        }
      }
      if (!engaged) return;
      if (up && page === 0 && !closing && !event.repeat) {releaseUpwards(); return;}
      event.preventDefault();
      if (!event.repeat) turn(down ? 1 : -1);
    }, {capture: true, signal});

    addEventListener('message', event => {
      if (event.source !== frame.contentWindow) return;
      if (event.data?.type === 'museum-ledger-opened') {
        opened = true;
        return;
      }
      if (event.data?.type === 'museum-ledger-settled') {
        settledPage = Number(event.data.page);
        if (engaged && !closing && settledPage === page) {
          ready = true;
          readyAfter = performance.now() + 250;
          section.dataset.ledgerPage = String(page + 1);
        }
        return;
      }
      if (event.data?.type !== 'museum-ledger-finished' || !engaged || !closing) return;
      const bounds = section.getBoundingClientRect();
      const summary = document.querySelector('.ledger-summary');
      if (!summary || bounds.bottom < -60 || bounds.top > innerHeight) return;
      completed = true;
      engaged = false;
      closing = false;
      section.dataset.ledgerPage = 'complete';
      const destination = summary.getBoundingClientRect().top + scrollY - 28;
      if (destination > scrollY + 32) moveToSummary(destination);
    }, {signal});

    frame.addEventListener('load', () => {
      lastProgress = undefined;
      schedule();
    }, {signal});
    addEventListener('scroll', () => {
      const y = scrollY;
      const top = sectionTop();
      // 滚动条拖动、惯性或辅助技术产生的超大位移也不能跨过未读完的账本。
      if (!internalMove && !completed && !engaged && y > previousY && previousY < top && y >= top) {
        engage();
      } else if (!internalMove && engaged) {
        const target = positionAt(closing ? closingPosition : pagePositions[page]);
        if (Math.abs(y - target) > 3) place(closing ? closingPosition : pagePositions[page]);
      }
      previousY = scrollY;
      schedule();
    }, {passive: true, signal});
    addEventListener('resize', resize, {passive: true, signal});
    reduced.addEventListener('change', resize, {signal});
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(schedule, {threshold: [0, .35, .65, 1]})
      : null;
    observer?.observe(frame);
    resize();

    return () => {
      listeners.abort();
      observer?.disconnect();
      cancelAnimationFrame(pending);
      cancelAnimationFrame(summaryFrame);
      clearTimeout(wheelTimer);
    };
  }

  mobileLayout.addEventListener('change', updateLayout);
  updateLayout();
})();
