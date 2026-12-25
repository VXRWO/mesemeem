(() => {
  const tools = document.querySelector('.exhibit-tools');
  const search = tools.querySelector('input');
  const format = tools.querySelector('select');
  const more = document.querySelector('#more');
  const results = document.querySelector('#results');
  const cards = [...document.querySelectorAll('.exhibits article')];
  const normalize = value => value.toLowerCase().replaceAll('ё', 'е').trim();
  const batch = 12;
  let limit = batch;

  function render(expand = false) {
    const words = normalize(search.value).split(/\s+/);
    limit = expand ? limit + batch : batch;
    const matches = cards.filter(card => {
      const text = normalize(card.textContent);
      return (!format.value || card.dataset.format === format.value) &&
        words.every(word => text.includes(word));
    });
    const visible = new Set(matches.slice(0, limit));
    cards.forEach(card => { card.hidden = !visible.has(card); });
    results.textContent = matches.length
      ? 'Показано ' + visible.size + ' из ' + matches.length
      : 'Ничего не найдено. Измените запрос или выберите другой формат.';
    more.hidden = limit >= matches.length;
    if (expand) matches[limit - batch]?.querySelector('a').focus();
  }

  tools.hidden = false;
  tools.addEventListener('input', () => render());
  tools.querySelector('button').onclick = () => {
    search.value = format.value = '';
    render();
    search.focus();
  };
  more.onclick = () => render(true);
  render();

  const viewer = document.querySelector('#gallery');
  const view = viewer.querySelector('.gallery-view');
  const image = viewer.querySelector('img');
  const original = viewer.querySelector('a');
  const heading = viewer.querySelector('strong');
  const previous = viewer.querySelector('#previous');
  const next = viewer.querySelector('#next');
  let slides = [];
  let index = 0;
  const minus = viewer.querySelector('#gallery-minus');
  const plus = viewer.querySelector('#gallery-plus');
  const fit = viewer.querySelector('#gallery-fit');
  const levels = [50, 75, 100, 125, 150, 200, 250, 300, 400];
  const initial = levels.indexOf(100);
  let zoom = initial;

  function resize(level = zoom) {
    if (!viewer.open || !image.complete || !image.naturalWidth) return;
    const centerX = (view.scrollLeft + view.clientWidth / 2) / view.scrollWidth;
    const centerY = (view.scrollTop + view.clientHeight / 2) / view.scrollHeight;
    zoom = Math.max(0, Math.min(level, levels.length - 1));
    const scale = Math.min(view.clientWidth / image.naturalWidth, view.clientHeight / image.naturalHeight);
    image.style.width = Math.floor(image.naturalWidth * scale * levels[zoom] / 100) + 'px';
    view.scrollLeft = centerX * view.scrollWidth - view.clientWidth / 2;
    view.scrollTop = centerY * view.scrollHeight - view.clientHeight / 2;
    fit.textContent = levels[zoom] + '%';
    minus.disabled = zoom === 0;
    plus.disabled = zoom === levels.length - 1;
  }
  image.onload = () => resize(initial);
  new ResizeObserver(() => resize()).observe(view);
  minus.onclick = () => resize(zoom - 1);
  plus.onclick = () => resize(zoom + 1);
  fit.onclick = () => resize(initial);

  let background;
  viewer.addEventListener('pointerdown', event => {
    background = event.target === viewer || event.target === view ? event.target : null;
  });
  viewer.addEventListener('click', event => {
    if (background === event.target) viewer.close();
    background = null;
  });
  function show(i) {
    if (i < 0 || i >= slides.length) return;
    index = i;
    zoom = initial;
    image.style.width = '0px';
    original.href = image.src = slides[i];
    image.alt = heading.textContent + ', слайд ' + (i + 1) + '. Открыть в полном размере';
    viewer.querySelector('span').textContent = (i + 1) + ' из ' + slides.length;
    previous.disabled = i === 0;
    next.disabled = i === slides.length - 1;
  }
  for (const card of cards.filter(item => item.dataset.format === 'gallery')) {
    const cover = card.querySelector('a');
    cover.addEventListener('click', event => {
      if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const others = card.querySelector('template').content.querySelectorAll('a');
      slides = [cover.href, ...Array.from(others, a => new URL(a.getAttribute('href'), document.baseURI).href)];
      heading.textContent = card.querySelector('h2').textContent;
      show(0);
      viewer.showModal();
    });
  }
  previous.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  viewer.querySelector('#close-gallery').onclick = () => viewer.close();
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
    if (event.ctrlKey || event.metaKey) return;
    if (event.key === '+' || event.key === '=') resize(zoom + 1);
    if (event.key === '-') resize(zoom - 1);
    if (event.key === '0') resize(initial);
  });
})();
