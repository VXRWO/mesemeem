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
      <label><input type="checkbox" name="consent" required>
        Согласен на обработку имени или псевдонима и текста отзыва для проверки и публикации на сайте музея.</label>
      <a href="https://yakutmuseum.ru/politika-zashhity-i-obrabotki-personalnyh-dannyh-2/" target="_blank" rel="noopener">Политика обработки персональных данных</a>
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
  const storageKey = offline ? 'museumReviews' : 'museumPendingReviews';
  function savedReviews() {
    try {
      const items = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(items)) return items.filter(item =>
        typeof item?.author === 'string' && typeof item.text === 'string');
    } catch { /* Хранилище браузера отключено. */ }
    return [];
  }
  region.querySelector('.review-open').addEventListener('click', () => {
    status.textContent = offline
      ? 'Файл открыт без сервера. Отзыв сохранится только в этом браузере.'
      : 'Отзыв поступит на проверку перед публикацией. Не указывайте контактные данные.';
    submit.textContent = offline ? 'Сохранить в браузере' : 'Отправить отзыв';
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
      if (!offline) {
        const response = await fetch('/api/reviews', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({author, text, consent:form.elements.consent.checked})
        });
        if (response.status !== 201) throw Error();
      }
      const item = {author, text, createdAt: new Date().toISOString()};
      try {
        localStorage.setItem(storageKey, JSON.stringify([...savedReviews(), item]));
      } catch (error) {
        if (offline) throw error;
      }
      appendCard(item, true, true);
      track.scrollTo({left: 0, behavior: 'instant'});
      form.reset();
      dialog.close();
    } catch {
      status.textContent = 'Не удалось сохранить отзыв. Текст остался в форме. Попробуйте позже.';
    } finally {
      submit.disabled = false;
    }
  });

  function appendCard(item, local = false, first = false) {
    const card = document.createElement('figure');
    card.className = 'review';
    const quote = document.createElement('q');
    quote.textContent = item.text;
    const caption = document.createElement('figcaption');
    const author = document.createElement('b');
    author.textContent = item.author;
    caption.append(author);
    if (local) caption.append(offline ? ' · только в этом браузере' : ' · на проверке');
    else if (item.demo) caption.append(' · пример');
    card.append(quote, caption);
    if (first) track.prepend(card);
    else track.append(card);
  }
  const saved = savedReviews();
  let data = window.museumReviewExamples || [];
  if (!offline) {
    try {
      const published = await (await fetch(dataUrl, {cache: 'no-store'})).json();
      if (Array.isArray(published)) data = published;
    } catch { /* Показываем встроенные примеры. */ }
  }
  for (const review of saved.reverse()) {
    if (!data.some(item => !item.demo && item.author === review.author && item.text === review.text)) {
      appendCard(review, true);
    }
  }
  for (const review of data) appendCard(review);
  region.querySelector('.reviews-note').hidden = track.children.length > 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;

  function step(direction) {
    const card = track.querySelector('.review');
    if (!card) return;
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
