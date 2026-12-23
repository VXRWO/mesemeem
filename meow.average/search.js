(() => {
  const form = document.getElementById('museum-search');
  const input = form.querySelector('input');
  const root = new URL('.', document.currentScript.src);
  const output = document.createElement('div');
  output.id = 'search-results';
  output.hidden = true;
  form.append(output);
  input.setAttribute('aria-controls', output.id);
  const words = text => text.toLowerCase().replaceAll('ё', 'е').match(/[\p{L}\p{N}]+/gu) || [];
  const pages = window.museumPages.map(([file, title, aliases, body]) => ({
    file, title, heading: words(title), aliases: words(aliases), body: body.split(' ')
  }));
  const latin = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
  const russian = 'йцукенгшщзхъфывапролджэячсмитьбю';

  // Сравниваем с началом слова, чтобы учитывать окончания и перестановки букв.
  function near(q, word) {
    const limit = q.length >= 7 ? 2 : 1;
    if (q.length < 4 || word.length < q.length - limit || /\d/.test(q)) return false;
    const n = Math.min(word.length, q.length + limit);
    let prev = Array.from({length: n + 1}, (_, i) => i), older;
    for (let i = 1; i <= q.length; i++) {
      const row = [i];
      let best = i;
      for (let j = 1; j <= n; j++) {
        let cost = Math.min(prev[j] + 1, row[j-1] + 1, prev[j-1] + (q[i-1] !== word[j-1]));
        if (i > 1 && j > 1 && q[i-1] === word[j-2] && q[i-2] === word[j-1])
          cost = Math.min(cost, older[j-2] + 1);
        row.push(cost);
        best = Math.min(best, cost);
      }
      if (best > limit) return false;
      older = prev;
      prev = row;
    }
    return Math.min(...prev) <= limit;
  }

  function score(q, page) {
    if (page.heading.includes(q)) return 12;
    if (page.heading.some(w => w.startsWith(q))) return 10;
    if (page.aliases.some(w => w.startsWith(q))) return 9;
    if (page.heading.some(w => near(q, w))) return 8;
    if (page.aliases.some(w => near(q, w))) return 7;
    if (page.body.some(w => w.startsWith(q))) return 4;
    return page.body.some(w => near(q, w)) ? 1 : 0;
  }

  function search(text) {
    const terms = words(text).filter(w => w.length > 1 || /\d/.test(w));
    if (!terms.length) return [];
    return pages.map(page => {
      let total = 0;
      for (const q of terms) {
        const points = score(q, page);
        if (!points) return null;
        total += points;
      }
      return {page, total};
    }).filter(Boolean).sort((a,b) => b.total - a.total);
  }

  const historyKey = 'museum.search.history';
  const popular = ['Билеты', 'Афиша', 'Часы работы', 'Выставки', 'Пушкинская карта'];
  function recent() {
    try {
      const list = JSON.parse(localStorage.getItem(historyKey));
      if (Array.isArray(list)) return list.filter(q => typeof q === 'string').slice(0, 5);
    } catch { /* Хранилище недоступно. */ }
    return [];
  }
  function remember(query) {
    const list = recent().filter(q => q.toLowerCase() !== query.toLowerCase());
    try { localStorage.setItem(historyKey, JSON.stringify([query, ...list].slice(0, 5))); }
    catch { /* Поиск работает без истории. */ }
  }
  function button(label, action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.onclick = action;
    output.append(btn);
    return btn;
  }
  function suggestions() {
    const list = recent();
    for (const [label, queries] of [['Популярные запросы', popular], ['История поиска', list]]) {
      if (!queries.length) continue;
      const heading = document.createElement('p');
      heading.textContent = label;
      output.append(heading);
      for (const q of queries) button(q, () => {
        input.value = q;
        form.requestSubmit();
      });
    }
    if (list.length) button('Очистить историю', () => {
      try { localStorage.removeItem(historyKey); }
      catch { return; }
      input.focus();
      render();
    }).className = 'clear-history';
  }
  function highlight(parent, text) {
    const mark = document.createElement('mark');
    mark.textContent = text;
    parent.append(mark);
  }
  function resultTitle(link, page, terms) {
    const remaining = new Set(terms);
    for (const part of page.title.split(/([\p{L}\p{N}]+)/gu)) {
      const word = words(part)[0];
      const matches = word ? terms.filter(q => word.startsWith(q) || near(q, word)) : [];
      if (matches.length) {
        highlight(link, part);
        matches.forEach(q => remaining.delete(q));
      } else link.append(part);
    }
    if (!remaining.size) return;
    const hint = document.createElement('small');
    hint.append('Совпадение: ');
    const found = new Set();
    for (const q of remaining) {
      const prefix = w => w.startsWith(q);
      const fuzzy = w => near(q, w);
      const word = page.aliases.find(prefix) || page.body.find(prefix) ||
        page.aliases.find(fuzzy) || page.body.find(fuzzy);
      if (word && !found.has(word)) {
        if (found.size) hint.append(', ');
        highlight(hint, word);
        found.add(word);
      }
    }
    if (found.size) link.append(hint);
  }
  function render(submitted = false) {
    clearTimeout(timer);
    output.replaceChildren();
    output.hidden = false;
    output.scrollTop = 0;
    const query = input.value.trim();
    if (!query) {
      input.removeAttribute('aria-invalid');
      suggestions();
      return;
    }
    const status = document.createElement('p');
    status.setAttribute('role','status');
    output.append(status);
    const raw = query.toLowerCase();
    const corrected = raw.replace(/[a-z,.;'\[\]]/g, ch => russian[latin.indexOf(ch)]);
    const valid = words(raw).some(w => w.length >= 2) || words(corrected).some(w => w.length >= 2);
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid) {
      status.textContent = 'Введите хотя бы две буквы или цифры подряд.';
      return;
    }
    let results = search(raw);
    let used = raw;
    if (!results.length && corrected !== raw) {
      results = search(corrected);
      used = corrected;
    }
    if (submitted) remember(query);
    const terms = words(used).filter(w => w.length > 1 || /\d/.test(w));
    status.textContent = results.length ? 'Найдено страниц: ' + results.length :
      'Ничего не найдено. Попробуйте другое слово, например «выставки».';
    if (results.length && used !== raw) status.append(' · Поиск по запросу «' + used + '»');
    for (const {page} of results) {
      const link = document.createElement('a');
      link.href = new URL(page.file, root).href;
      resultTitle(link, page, terms);
      link.addEventListener('click', () => remember(query));
      output.append(link);
    }
    output.scrollTop = 0;
  }
  let timer;
  const toggle = document.getElementById('search-toggle');
  if (!toggle) input.addEventListener('focus', () => {
    if (output.hidden) render();
  });
  toggle?.addEventListener('click', () => {
    if (!form.hidden) render();
  });
  input.addEventListener('input', () => {
    clearTimeout(timer);
    if (!input.value.trim()) render();
    else timer = setTimeout(render, 150);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearTimeout(timer);
    render(true);
    if (output.querySelector('a')) output.querySelector('a').focus();
    else input.focus();
  });
  form.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key) || output.hidden) return;
    event.preventDefault();
    const items = [input, ...output.querySelectorAll('a, button')];
    const index = items.indexOf(document.activeElement);
    items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  });
})();
