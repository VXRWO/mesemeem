document.querySelectorAll('.museum-menu').forEach(function (nav) {
  var button = nav.querySelector('.museum-nav-toggle');
  var links = nav.querySelector('.museum-nav-links');
  if (!button || !links) return;
  button.hidden = false;
  nav.classList.add('is-interactive');
  function close() {
    button.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
    links.hidden = true;
  }
  button.addEventListener('click', function () {
    var open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    links.hidden = !open;
  });
  nav.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') { close(); button.focus(); }
  });
  document.addEventListener('click', function (event) {
    if (!nav.contains(event.target)) close();
  });
  window.addEventListener('pageshow', close);
});
