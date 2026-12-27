const homeNav = document.querySelector('.home-nav');
const pageContent = document.querySelector('main, body > .container-fluid');
if (pageContent && !pageContent.id) pageContent.id = 'museum-content';
for (const link of homeNav.querySelectorAll('.home-panel a[href]')) {
  if (!link.hash && link.origin === location.origin && link.pathname.endsWith('.html')) {
    link.hash = 'museum-content';
  }
}

const pageMenu = document.querySelector('main.wrapper .page-menu');
if (pageMenu) {
  const desktop = matchMedia('(min-width: 992px)');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'page-menu-toggle';
  toggle.textContent = pageMenu.querySelector('#menu-fondy') ? 'Коллекции' : 'Меню раздела';
  pageMenu.id ||= 'page-menu';
  toggle.setAttribute('aria-controls', pageMenu.id);
  pageMenu.before(toggle);

  function expandMenu(open) {
    pageMenu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  function adaptMenu() {
    toggle.hidden = desktop.matches;
    expandMenu(desktop.matches || pageMenu.contains(document.activeElement));
  }
  toggle.addEventListener('click', () => expandMenu(pageMenu.hidden));
  pageMenu.parentElement.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !desktop.matches && !pageMenu.hidden) {
      expandMenu(false);
      toggle.focus();
    }
  });
  desktop.addEventListener('change', adaptMenu);
  adaptMenu();
}

const backToTop = document.createElement('button');
backToTop.type = 'button';
backToTop.className = 'museum-back-top';
backToTop.textContent = '↑ Наверх';
document.body.append(backToTop);
const museumHeader = document.querySelector('.sticky-head');
function updateBackToTop() {
  backToTop.hidden = window.scrollY < Math.min(300, window.innerHeight / 2);
  if (!backToTop.hidden && museumHeader) {
    const bottom = Math.max(0, museumHeader.getBoundingClientRect().bottom);
    backToTop.style.setProperty('--header-bottom', bottom + 'px');
  }
}
if (museumHeader && 'ResizeObserver' in window) {
  new ResizeObserver(updateBackToTop).observe(museumHeader);
}
window.addEventListener('resize', updateBackToTop);
backToTop.addEventListener('click', () => {
  document.querySelector('.site-header .brand')?.focus({preventScroll: true});
  window.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
});
window.addEventListener('scroll', updateBackToTop, {passive: true});
updateBackToTop();
const sections = [...homeNav.querySelectorAll('details')];
const currentSection = homeNav.querySelector('.current-section');


const wide = matchMedia('(min-width: 1080px)');
const visionButton = document.getElementById('vision-toggle');
function setVisionMode(enabled) {
  document.documentElement.classList.toggle('high-visibility', enabled);
  visionButton.setAttribute('aria-pressed', String(enabled));
}
try {
  setVisionMode(localStorage.getItem('museum-vision') === 'on');
} catch { /* Хранилище может быть отключено. */ }
visionButton.addEventListener('click', () => {
  const enabled = visionButton.getAttribute('aria-pressed') !== 'true';
  setVisionMode(enabled);
  try { localStorage.setItem('museum-vision', enabled ? 'on' : 'off'); } catch {}
});
let closeTimer;

function closeSections(except) {
  clearTimeout(closeTimer);
  for (const section of sections) {
    if (section !== except) section.open = false;
  }
}

for (const section of sections) {
  const summary = section.querySelector('summary');
  summary.addEventListener('pointerenter', event => {
    if (!wide.matches || event.pointerType !== 'mouse') return;
    closeSections(section);
    section.open = true;
  });
  section.addEventListener('toggle', () => {
    if (section.open) closeSections(section);
  });
  section.addEventListener('keydown', event => {
    if (event.key === 'Escape' && section.open) {
      event.stopPropagation();
      section.open = false;
      summary.focus();
    }
  });
}
homeNav.querySelector('.nav-tickets').addEventListener('pointerenter', event => {
  if (wide.matches && event.pointerType === 'mouse') closeSections();
});
homeNav.addEventListener('pointerenter', () => clearTimeout(closeTimer));
homeNav.addEventListener('pointerleave', event => {
  if (wide.matches && event.pointerType === 'mouse') {
    closeTimer = setTimeout(closeSections, 180);
  }
});
homeNav.addEventListener('focusout', event => {
  if (event.relatedTarget && !homeNav.contains(event.relatedTarget)) closeSections();
});
document.addEventListener('click', event => {
  if (!homeNav.contains(event.target)) closeSections();
});

const toolsBar = document.querySelector('.header-tools');
const language = toolsBar.querySelector('.language-picker');
const options = toolsBar.querySelector('#language-options');
const searchToggle = toolsBar.querySelector('#search-toggle');
const searchForm = toolsBar.querySelector('form');

let languageTimer;
function showLanguages(open) {
  clearTimeout(languageTimer);
  if (open) showSearch(false);
  options.hidden = !open;
  language.setAttribute('aria-expanded', String(open));
}
language.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') showLanguages(true);
});
options.addEventListener('pointerenter', () => clearTimeout(languageTimer));
for (const element of [language, options]) {
  element.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(languageTimer);
    languageTimer = setTimeout(() => showLanguages(false), 180);
  });
}
language.addEventListener('click', event => {
  showLanguages(event.pointerType === 'mouse' || options.hidden);
});
for (const option of options.children) {
  option.addEventListener('click', () => {
    translateInterface(option);
    showLanguages(false);
    language.focus();
  });
}
toolsBar.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !options.hidden) {
    showLanguages(false);
    language.focus();
  }
});

const sectionsToggle = homeNav.querySelector('.sections-toggle');
function expandNav(open) {
  homeNav.classList.toggle('expanded', open);
  sectionsToggle.setAttribute('aria-expanded', String(open));
  if (!open) closeSections();
}
sectionsToggle.addEventListener('click', () => expandNav(!homeNav.classList.contains('expanded')));
{
  homeNav.addEventListener('click', event => {
    const link = event.target.closest('.home-panel a');
    if (!link || !link.hash || link.origin !== location.origin ||
        link.pathname !== location.pathname || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    expandNav(false);
    target.tabIndex = -1;
    target.focus({preventScroll: true});
  });
}
function resetNav() {
  expandNav(false);
}
if (wide.addEventListener) wide.addEventListener('change', resetNav);
else wide.addListener(resetNav);
resetNav();
homeNav.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !wide.matches && !event.target.closest('details[open]')) {
    expandNav(false);
    sectionsToggle.focus();
  }
});
function dismissPanels(event) {
  if (!options.contains(event.target) && !language.contains(event.target)) showLanguages(false);
  if (!homeNav.contains(event.target) && homeNav.classList.contains('expanded')) expandNav(false);
}
document.addEventListener('click', dismissPanels);
document.addEventListener('focusin', dismissPanels);
function showSearch(open) {
  if (open) showLanguages(false);
  searchForm.hidden = !open;
  searchToggle.setAttribute('aria-expanded', String(open));
  if (open) searchForm.querySelector('input').focus();
}
searchToggle.addEventListener('click', () => showSearch(searchForm.hidden));
toolsBar.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !searchForm.hidden) {
    showSearch(false);
    searchToggle.focus();
  }
});
function dismissSearch(event) {
  if (!searchForm.hidden && !searchForm.contains(event.target) && !searchToggle.contains(event.target)) {
    showSearch(false);
  }
}
document.addEventListener('click', dismissSearch);
document.addEventListener('focusin', dismissSearch);

if (currentSection) {
  const tabs = document.querySelector('.museum-tabs-nav button.museum-tab-btn');
  if (tabs && document.getElementById('tab-history')) {
    function showCurrentTab() {
      const active = document.querySelector('.museum-tab-panel.active');
      const button = document.querySelector('.museum-tabs-nav button.active');
      if (!active || !button) return;
      currentSection.querySelector('.extra-tab')?.remove();
      currentSection.querySelector('[aria-current]')?.removeAttribute('aria-current');
      let link = currentSection.querySelector('a[href$="#' + active.id + '"]');
      if (!link) {
        link = document.createElement('a');
        link.className = 'extra-tab';
        link.href = '#' + active.id;
        link.textContent = button.textContent.trim();
        currentSection.querySelector('.home-panel').prepend(link);
      }
      link.setAttribute('aria-current', 'page');
    }
    tabs.parentElement.addEventListener('click', showCurrentTab);
    window.addEventListener('hashchange', showCurrentTab);
    showCurrentTab();
  }
}

// Панель чтения доступна с любой страницы с общей шапкой.
const reading = document.createElement('section');
reading.className = 'reading-tools';
reading.id = 'reading-tools';
reading.setAttribute('aria-label','Настройки чтения');
reading.innerHTML = `
  <label>Шрифт <select name="size"><option value="20">20 px</option><option value="24">24 px</option><option value="28">28 px</option></select></label>
  <label>Цвет <select name="palette"><option value="normal">Контрастный</option><option value="light">Чёрный на белом</option><option value="dark">Белый на чёрном</option></select></label>
  <label><input type="checkbox" name="space"> Интервалы</label>
  <label><input type="checkbox" name="serif"> С засечками</label>
  <label><input type="checkbox" name="mono"> Монохром</label>
  <label><input type="checkbox" name="noImages"> Без фото</label>
  <button type="button">Обычная версия</button>`;
museumHeader.after(reading);
visionButton.setAttribute('aria-controls',reading.id);
function applyReading() {
  reading.hidden = visionButton.getAttribute('aria-pressed') !== 'true';
  const root = document.documentElement;
  for (const field of reading.querySelectorAll('select,input')) {
    if(field.name==='size') root.style.setProperty('--reading-size',field.value+'px');
    else if(field.name==='palette') root.dataset.palette=field.value;
    else root.classList.toggle('read-'+field.name,field.checked);
  }
}
for(const field of reading.querySelectorAll('select,input')){
  const key='museum-reading-'+field.name;
  try {
    const saved=localStorage.getItem(key);
    if(field.type==='checkbox') field.checked=saved==='true';
    else if([...field.options].some(o=>o.value===saved)) field.value=saved;
  } catch {}
  field.onchange=()=>{
    try {localStorage.setItem(key,field.type==='checkbox'?field.checked:field.value)} catch {}
    applyReading();
  };
}
visionButton.addEventListener('click',()=>{
  applyReading();
  if(!reading.hidden)reading.querySelector('select').focus();
});
reading.querySelector('button').onclick=()=>{visionButton.click();visionButton.focus()};
applyReading();

const translations = new Map([
  ['Главная','Home','Сүрүн сирэй'],
  ['О музее','About','Муһуай туһунан'],
  ['Выставки и события','What’s on','Быыстапкалар уонна тэрээһиннэр'],
  ['Посетителям','Visit','Кэлээччилэргэ'],
  ['Виртуальный музей','Virtual museum','Виртуальнай муһуай'],
  ['Музейное собрание','Collections','Муһуай хомуура'],
  ['Разделы музея','Menu','Салаалар'],
  ['Купить билеты','Buy tickets','Билиэт атыылаһыы'],
  ['Главные объявления','Highlights','Сүрүн биллэриилэр'],
  ['Новости','News','Сонуннар'],
  ['Все новости','All news','Бары сонуннар'],
  ['Полезные ссылки','Useful links','Туһалаах сигэлэр'],
  ['Афиша','Events','Афиша'],
  ['Отзывы','Reviews','Санаалар'],
  ['Подробнее','Learn more','Сиһилии'],
  ['Выставки','Exhibitions','Быыстапкалар'],
  ['Туры','Tours','Туурдар'],
  ['Экскурсии','Guided tours','Экскурсиялар'],
  ['Лекции','Lectures','Лекциялар'],
  ['Мастер-классы','Workshops','Маастар-кылаастар'],
  ['Музей детям','Children','Оҕолорго'],
  ['Детям','Children','Оҕолорго'],
  ['НАМ 140 ЛЕТ','140 years','Биһиэхэ 140 саас'],
  ['Руководство и структура','Management and structure','Салалта уонна тутул'],
  ['Филиалы','Branches','Филиаллар'],
  ['Партнёры и спонсоры','Partners and sponsors','Партнёрдар уонна спонсордар'],
  ['Документы','Documents','Докумуоннар'],
  ['Пресс-центр','Press centre','Пресс-киин'],
  ['Правила посещения музея','Visitor rules','Муһуайга сырыы быраабылалара'],
  ['Адреса и график работы','Locations and hours','Аадырыстар уонна үлэ бириэмэтэ'],
  ['Билеты, льготы и услуги','Tickets, concessions and services','Билиэттэр, чэпчэтиилэр уонна өҥөлөр'],
  ['Время работы','Opening hours','Үлэ бириэмэтэ'],
  ['Контакты','Contacts','Сибээс'],
  ['Карта сайта','Site map','Сайт каартата'],
  ['Обратная связь','Contact us','Төннөрү сибээс'],
  ['Часто задаваемые вопросы','Frequently asked questions','Элбэхтик бэриллэр ыйытыылар'],
  ['Издания','Publications','Кинигэлэр'],
  ['В календарь','Add to calendar','Календарга эбии'],
  ['Сбросить','Reset','Төннөрүү'],
  ['Найти','Search','Көрдөө'],
  ['Понятно','OK','Өйдөнөр'],
  ['Принять все','Accept all','Барытын ылыныы'],
  ['Не принимать','Decline','Ылымыахха']
].map(([ru,en,sah])=>[ru,{ru,en,sah}]));
const localized = [];
function translateInterface(option) {
  const lang = ({'САХ':'sah','EN':'en'})[option.dataset.code] || 'ru';
  for(const [element,entry] of localized){
    element.textContent=entry[lang];
    element.lang=lang;
  }
  language.querySelector('span').textContent=option.dataset.code;
  language.setAttribute('aria-label','Язык: '+option.textContent);
  for(const item of options.children)item.setAttribute('aria-pressed',String(item===option));
  try {localStorage.setItem('museum-language',option.dataset.code)} catch {}
}
window.addEventListener('DOMContentLoaded',()=>{
  for(const el of document.querySelectorAll('summary, a, button, h1, h2, .home-panel span')){
    if(el.childElementCount || el.closest('#language-options'))continue;
    const entry=translations.get(el.textContent.trim());
    if(entry)localized.push([el,entry]);
  }
  let code;
  try {code=localStorage.getItem('museum-language')}catch{}
  const initial=[...options.children].find(el=>el.dataset.code===code);
  if(initial)translateInterface(initial);
});
