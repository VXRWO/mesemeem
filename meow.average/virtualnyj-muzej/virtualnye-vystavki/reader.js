import { enableGestures, zoomAnchor } from './gestures.js';
﻿// PDF.js 4.10.38, Apache 2.0. The local preview server serves ES modules as .js.
const dialog = document.querySelector('#pdf-reader');
const panel = dialog.querySelector('.pdf-panel');
const view = panel.querySelector('.pdf-view');
const status = panel.querySelector('[role="status"]');
const control = name => panel.querySelector('#pdf-' + name);
const input = control('page');
const steps = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
let current, revision = 0, renderTask, resizeTimer;

function updateControls() {
  const count = current.pdf?.numPages || 0;
  input.value = current.page;
  input.max = count;
  input.disabled = !count;
  control('count').textContent = count || '…';
  control('prev').disabled = current.page <= 1;
  control('next').disabled = current.page >= count;
  control('minus').disabled = !count || current.zoom === 0;
  control('plus').disabled = !count || current.zoom === steps.length - 1;
  control('fit').disabled = !count;
  control('fit').textContent = Math.round(steps[current.zoom] * 100) + '%';
}

async function draw(restore) {
  if (!current?.pdf) return;
  const token = ++revision;
  renderTask?.cancel();
  updateControls();
  const { pdf, page, zoom } = current;
  status.textContent = 'Загрузка страницы…';
  try {
    const sheet = await pdf.getPage(page);
    if (revision !== token) return;
    const base = sheet.getViewport({ scale: 1 });
    const fit = Math.min(view.clientWidth / base.width, view.clientHeight / base.height);
    const viewport = sheet.getViewport({ scale: fit * steps[zoom] });
    // Limit canvas memory on mobile and high-density displays.
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(10000000 / (viewport.width * viewport.height)));
    const canvas = view.querySelector('canvas');
    canvas.width = Math.ceil(viewport.width * ratio);
    canvas.height = Math.ceil(viewport.height * ratio);
    canvas.style.width = Math.floor(viewport.width) + 'px';
    canvas.style.height = Math.floor(viewport.height) + 'px';
    canvas.setAttribute('aria-label', 'Страница ' + page + ' из ' + pdf.numPages);
    if (restore) restore();
    else view.scrollTo(0, 0);
    renderTask = sheet.render({ canvasContext: canvas.getContext('2d'), viewport,
      transform: [ratio, 0, 0, ratio, 0, 0] });
    await renderTask.promise;
    if (revision === token) status.textContent = 'Страница ' + page + ' из ' + pdf.numPages;
  } catch {
    if (revision === token) status.textContent = 'Не удалось показать страницу. Откройте оригинал.';
  }
}

async function openPdf(link) {
  const session = current = { page: 1, zoom: 2 };
  control('title').textContent = link.closest('article').querySelector('h2').textContent;
  control('download').href = control('open').href = link.href;
  status.textContent = 'Загрузка выставки…';
  updateControls();
  dialog.showModal();
  try {
    const pdfjs = await import('./pdfjs/pdf.min.js');
    if (current !== session) return;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.js', import.meta.url).href;
    session.task = pdfjs.getDocument({ url: link.href, isEvalSupported: false });
    session.pdf = await session.task.promise;
    if (current === session) draw();
  } catch {
    if (current === session) status.textContent = 'Не удалось загрузить PDF. Откройте оригинал.';
  }
}

if (dialog.showModal) {
  document.querySelectorAll('[data-format="pdf"] a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPdf(link);
    });
  });
}

function go(page) {
  if (!current?.pdf) return;
  const value = Math.min(current.pdf.numPages, Math.max(1, Math.trunc(page)));
  if (!Number.isFinite(value) || value === current.page) return updateControls();
  current.page = value;
  draw();
}
function zoomTo(index, pointer) {
  if (!current?.pdf || index < 0 || index >= steps.length) return;
  current.zoom = index;
  draw(zoomAnchor(view, view.querySelector('canvas'), pointer));
}
control('prev').onclick = () => go(current.page - 1);
control('next').onclick = () => go(current.page + 1);
input.onchange = () => go(input.valueAsNumber);
input.onkeydown = event => { if (event.key === 'Enter') input.blur(); };
control('minus').onclick = () => zoomTo(current.zoom - 1);
control('plus').onclick = () => zoomTo(current.zoom + 1);
control('fit').onclick = () => zoomTo(2);
dialog.addEventListener('keydown', event => {
  if (event.target === input || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'ArrowLeft') go(current.page - 1);
  else if (event.key === 'ArrowRight') go(current.page + 1);
  else if (event.key === '+') zoomTo(current.zoom + 1);
  else if (event.key === '-') zoomTo(current.zoom - 1);
  else return;
  event.preventDefault();
});

const full = control('full');
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement === panel) await document.exitFullscreen();
    else await panel.requestFullscreen();
  } catch {
    status.textContent = 'Браузер не разрешил полноэкранный режим.';
  }
};
panel.onfullscreenchange = () => {
  full.textContent = document.fullscreenElement === panel ? 'Свернуть' : 'На весь экран';
};
new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  if (dialog.open) resizeTimer = setTimeout(() => {
    draw(zoomAnchor(view, view.querySelector('canvas')));
  }, 150);
}).observe(view, { box: 'border-box' });
control('close').onclick = () => dialog.close();
enableGestures(view, view.querySelector('canvas'),
  (step, pointer) => { if (current) zoomTo(current.zoom + step, pointer); },
  step => { if (current) go(current.page + step); });
dialog.onclose = () => {
  if (document.fullscreenElement === panel) document.exitFullscreen();
  revision++;
  renderTask?.cancel();
  renderTask = null;
  current?.task?.destroy();
  current = null;
  view.querySelector('canvas').width = 0;
};
