window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    document.body.classList.remove("page-leave");
  }
});

document.addEventListener("click", function (event) {
  var link = event.target.closest("a");
  if (!link) return;

  var href = link.getAttribute("href");
  if (!href) return;

  // пропускаем новые вкладки, якоря, модификаторы клавиш и внешние сайты
  if (link.target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (href.charAt(0) === "#") return;
  if (/^(https?:)?\/\//.test(href) && link.host !== location.host) return;

  // плавное исчезновение и переход
  event.preventDefault();
  document.body.classList.add("page-leave");
  setTimeout(function () {
    location.href = href;
  }, 250);
});

// Афиша: листание событий по датам
(function () {
  var groups = [].slice.call(document.querySelectorAll('.afisha-group'));
  if (!groups.length) return;

  var view = document.getElementById('afishaView');
  var dotsBox = document.querySelector('.afisha-dots');
  var prevBtn = document.getElementById('afishaPrev');
  var nextBtn = document.getElementById('afishaNext');
  var i = 0;

  groups.forEach(function (group, n) {
    var label = group.querySelector('time').textContent.split(',')[0].trim();
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-label', 'Показать события: ' + group.querySelector('time').textContent);
    b.onclick = function () { go(n); };
    dotsBox.appendChild(b);
  });

  // Центрируем стрелки по ряду карточек активной группы,
  // а не по всему блоку с датой сверху.
  function placeArrows() {
    var group = view.querySelector('.afisha-group.on');
    if (!group) return;
    var row = group.querySelector('.row');
    if (!row) return;

    // на мобильных позицию задаёт CSS (top: 44px)
    if (window.matchMedia('(max-width: 860px)').matches) {
      prevBtn.style.top = '';
      nextBtn.style.top = '';
      return;
    }

    var center = row.offsetTop + row.offsetHeight / 2;
    prevBtn.style.top = center + 'px';
    nextBtn.style.top = center + 'px';
  }

  function go(n) {
    i = (n + groups.length) % groups.length;
    groups.forEach(function (group, k) {
      group.classList.toggle('on', k === i);
    });
    [].forEach.call(dotsBox.children, function (b, k) {
      b.setAttribute('aria-current', k === i);
    });
    placeArrows();
  }

  prevBtn.onclick = function () { go(i - 1); };
  nextBtn.onclick = function () { go(i + 1); };

  window.addEventListener('resize', placeArrows);
  window.addEventListener('load', placeArrows);
  go(0);
})();
