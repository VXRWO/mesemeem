// Keep the point under the cursor in place while the page changes size.
export function zoomAnchor(view, media, pointer) {
  const box = media.getBoundingClientRect();
  const area = view.getBoundingClientRect();
  const x = pointer?.clientX ?? area.left + view.clientWidth / 2;
  const y = pointer?.clientY ?? area.top + view.clientHeight / 2;
  const fraction = (offset, size) => size ? Math.max(0, Math.min(1, offset / size)) : 0.5;
  const u = fraction(x - box.left, box.width);
  const v = fraction(y - box.top, box.height);
  return () => {
    const next = media.getBoundingClientRect();
    view.scrollLeft += next.left + u * next.width - x;
    view.scrollTop += next.top + v * next.height - y;
  };
}

export function enableGestures(view, media, zoom, turn) {
  const dialog = view.closest('dialog');
  let start, moved = false, wheel = 0, lastWheel = 0;

  function update() {
    const wide = view.scrollWidth > view.clientWidth;
    view.classList.toggle('can-pan', wide || view.scrollHeight > view.clientHeight);
    // Let the browser pan a wide page before enabling horizontal swipes.
    view.style.touchAction = wide ? 'auto' : 'pan-y pinch-zoom';
  }
  const observer = new ResizeObserver(update);
  observer.observe(media);
  observer.observe(view);

  view.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 0 ? 1 : 40);
    if (event.timeStamp - lastWheel > 180 || wheel * delta < 0) wheel = 0;
    lastWheel = event.timeStamp;
    wheel += delta;
    if (Math.abs(wheel) < 60) return;
    zoom(-Math.sign(wheel), event);
    wheel = 0;
  }, { passive: false });

  view.addEventListener('dragstart', event => event.preventDefault());
  function stop() {
    start = null;
    view.classList.remove('dragging');
  }
  dialog.addEventListener('pointerdown', event => {
    stop();
    moved = false;
    if (!event.isPrimary || event.button !== 0) return;
    start = { id: event.pointerId, target: event.target, x: event.clientX, y: event.clientY,
      left: view.scrollLeft, top: view.scrollTop };
  });
  view.addEventListener('pointermove', event => {
    if (event.pointerId !== start?.id || !view.contains(start.target)) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.hypot(dx, dy) < 6 && !moved) return;
    moved = true;
    if (event.pointerType !== 'mouse' || !view.classList.contains('can-pan')) return;
    view.setPointerCapture(event.pointerId);
    view.classList.add('dragging');
    view.scrollTo(start.left - dx, start.top - dy);
  });
  dialog.addEventListener('pointerup', event => {
    if (event.pointerId !== start?.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (event.pointerType === 'touch' && view.contains(start.target) &&
        view.scrollWidth <= view.clientWidth && Math.abs(dx) >= 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      moved = true;
      turn(dx < 0 ? 1 : -1);
    }
    start.background = start.target === dialog || start.target === view;
    view.classList.remove('dragging');
  });
  dialog.addEventListener('click', event => {
    if (moved && event.detail) {
      event.preventDefault();
      event.stopPropagation();
    } else if (start?.background && start.target === event.target) {
      dialog.close();
    }
    stop();
  }, true);
  dialog.addEventListener('pointercancel', stop);
  dialog.addEventListener('close', stop);
}
