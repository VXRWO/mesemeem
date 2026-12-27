(() => {
  const track = document.getElementById('news-track');
  const cards = [...track.children];
  if (cards.length < 2) return;

  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  const index = () => Math.round(track.scrollLeft / step());
  const last = () => Math.round((track.scrollWidth - track.clientWidth) / step());

  function move(direction) {
    const positions = last() + 1;
    const target = (index() + direction + positions) % positions;
    track.scrollTo({left: target * step()});
  }

  let startX;
  track.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a')) return;
    startX = event.clientX;
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener('pointerup', event => {
    if (!track.hasPointerCapture(event.pointerId) || event.pointerType !== 'mouse') return;
    const distance = startX - event.clientX;
    if (Math.abs(distance) > 40) move(Math.sign(distance));
  });
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
})();
