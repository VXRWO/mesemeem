const homeNav = document.querySelector('.home-nav');
const pageContent = document.querySelector('main, body > .container-fluid');
if (pageContent && !pageContent.id) pageContent.id = 'museum-content';
for (const link of homeNav.querySelectorAll('.home-panel a[href]')) {
  if (!link.hash && link.origin === location.origin && link.pathname.endsWith('.html')) {
    link.hash = 'museum-content';
  }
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
if (currentSection && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  location.replace(new URL('glavnaya.html', document.currentScript.src));
}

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
    if (currentSection || !wide.matches || event.pointerType !== 'mouse') return;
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
  if (!currentSection && wide.matches && event.pointerType === 'mouse') closeSections();
});
homeNav.addEventListener('pointerenter', () => clearTimeout(closeTimer));
homeNav.addEventListener('pointerleave', event => {
  if (!currentSection && wide.matches && event.pointerType === 'mouse') {
    closeTimer = setTimeout(closeSections, 180);
  }
});
homeNav.addEventListener('focusout', event => {
  if (!currentSection && event.relatedTarget && !homeNav.contains(event.relatedTarget)) closeSections();
});
document.addEventListener('click', event => {
  if (!currentSection && !homeNav.contains(event.target)) closeSections();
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
    language.querySelector('span').textContent = option.dataset.code;
    language.setAttribute('aria-label', 'Язык: ' + option.textContent);
    for (const item of options.children) item.setAttribute('aria-pressed', String(item === option));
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
  else if (currentSection && !homeNav.querySelector('details[open]')) currentSection.open = true;
}
sectionsToggle.addEventListener('click', () => expandNav(!homeNav.classList.contains('expanded')));
if (!currentSection) {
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
  expandNav(Boolean(currentSection) && !wide.matches);
  if (currentSection) currentSection.open = true;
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
  if (!currentSection && !homeNav.contains(event.target) && homeNav.classList.contains('expanded')) expandNav(false);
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
