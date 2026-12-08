// Карусель отзывов.
(function () {
  const region = document.querySelector('.rev');
  const track = document.getElementById('track');
  if (!region || !track || !track.querySelector('.review')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;

  function step(direction) {
    const card = track.querySelector('.review');
    const width = card.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    let left = track.scrollLeft + direction * width;
    if (direction > 0 && track.scrollLeft >= max - 2) left = 0;
    if (direction < 0 && track.scrollLeft <= 2) left = max;
    track.scrollTo({left: Math.max(0, Math.min(max, left)), behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  function schedule() {
    clearInterval(timer);
    if (!reduced.matches && !document.hidden && !region.contains(document.activeElement)) {
      timer = setInterval(() => step(1), 5000);
    }
  }
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  region.addEventListener('focusin', schedule);
  region.addEventListener('focusout', () => setTimeout(schedule, 0));
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  schedule();
})();
