const homeNav = document.querySelector('.home-nav');
const sections = [...homeNav.querySelectorAll('details')];
const wide = matchMedia('(min-width: 1080px)');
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
  if (!homeNav.contains(event.relatedTarget)) closeSections();
});
document.addEventListener('click', event => {
  if (!homeNav.contains(event.target)) closeSections();
});
wide.addEventListener('change', () => closeSections());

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
}
sectionsToggle.addEventListener('click', () => expandNav(!homeNav.classList.contains('expanded')));
wide.addEventListener('change', () => expandNav(false));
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

const breadcrumbs = document.querySelector('.breadcrumbs');
if (breadcrumbs) {
  const tabs = document.querySelector('.museum-tabs-nav button.museum-tab-btn');
  if (tabs && document.getElementById('tab-history')) {
    function showCurrentTab() {
      const active = document.querySelector('.museum-tab-panel.active');
      const button = document.querySelector('.museum-tabs-nav button.active');
      if (!active || !button) return;
      breadcrumbs.lastElementChild.textContent = button.textContent.trim();
      for (const link of homeNav.querySelectorAll('.current-section a[href*="#tab-"]')) {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    }
    tabs.parentElement.addEventListener('click', showCurrentTab);
    window.addEventListener('hashchange', showCurrentTab);
    showCurrentTab();
  }
}
