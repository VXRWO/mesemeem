(async function () {
  const dataUrl = new URL('reviews.json', document.currentScript.src);
  const region = document.getElementById('reviews');
  const track = region.querySelector('.track');
  const dialog = document.createElement('dialog');
  dialog.className = 'review-dialog';
  dialog.setAttribute('aria-labelledby', 'review-heading');
  dialog.innerHTML = `
    <form>
      <h2 id="review-heading">Оставить отзыв</h2>
      <label>Ваше имя или псевдоним
        <input name="author" maxlength="60" autocomplete="nickname" required>
      </label>
      <label>Впечатления от посещения
        <textarea name="text" rows="5" minlength="5" maxlength="1500" required></textarea>
      </label>
      <p class="review-status" role="status"></p>
      <div class="review-actions">
        <button type="button" class="review-close">Закрыть</button>
        <button type="submit">Отправить отзыв</button>
      </div>
    </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const status = form.querySelector('.review-status');
  const submit = form.querySelector('[type=submit]');
  const offline = location.protocol === 'file:';
  region.querySelector('.review-open').addEventListener('click', () => {
    status.textContent = offline
      ? 'Файл открыт без сервера. Отзыв сохранится только в этом браузере.'
      : 'Отзыв поступит на проверку перед публикацией. Не указывайте контактные данные.';
    submit.textContent = offline ? 'Сохранить в браузере' : 'Отправить отзыв';
    submit.hidden = false;
    dialog.showModal();
  });
  form.querySelector('.review-close').onclick = () => dialog.close();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const author = form.elements.author.value.trim();
    const text = form.elements.text.value.trim();
    if (!/[\p{L}\p{N}]/u.test(author) || text.length < 5 || !/\p{L}/u.test(text)) {
      status.textContent = 'Укажите имя и напишите отзыв длиной от 5 символов с буквами.';
      return;
    }
    submit.disabled = true;
    try {
      if (offline) {
        const saved = JSON.parse(localStorage.getItem('museumReviews') || '[]');
        saved.push({author, text, createdAt: new Date().toISOString()});
        localStorage.setItem('museumReviews', JSON.stringify(saved));
        appendCard({author, text}, true);
      } else {
        const response = await fetch('/api/reviews', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({author, text})
        });
        if (response.status !== 201) throw Error();
      }
      form.reset();
      submit.hidden = true;
      status.textContent = offline ? 'Сохранено в этом браузере.' : 'Спасибо! Отзыв отправлен на проверку.';
    } catch {
      status.textContent = 'Не удалось сохранить отзыв. Текст остался в форме. Попробуйте позже.';
    } finally {
      submit.disabled = false;
    }
  });

  function appendCard(item, local = false) {
    const card = document.createElement('figure');
    card.className = 'review';
    const quote = document.createElement('q');
    quote.textContent = item.text;
    const caption = document.createElement('figcaption');
    const author = document.createElement('b');
    author.textContent = item.author;
    caption.append(author);
    if (local) caption.append(' · только в этом браузере');
    else if (item.demo) caption.append(' · пример');
    card.append(quote, caption);
    if (local) track.prepend(card);
    else track.append(card);
  }
  try {
    const data = offline ? window.museumReviewExamples : await (await fetch(dataUrl)).json();
    for (const review of data) appendCard(review);
    region.querySelector('.reviews-note').hidden = data.length > 0;
  } catch {
    for (const review of window.museumReviewExamples) appendCard(review);
  }
  if (offline) {
    try {
      for (const review of JSON.parse(localStorage.getItem('museumReviews') || '[]')) appendCard(review, true);
    } catch { /* Хранилище браузера отключено. */ }
  }
  if (!track.children.length) return;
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
