window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    document.body.classList.remove("page-leave");
  }
});

document.addEventListener("click", function (event) {
  var link = event.target.closest("a");
  if (!link || event.defaultPrevented || link.closest(".site-footer, #search-results, .pos-banner-btn_2")) return;
  if (event.pointerType === "touch" || matchMedia("(pointer: coarse)").matches) return;

  var href = link.getAttribute("href");
  if (!href) return;

  // Сохраняем стандартные переходы и новые вкладки.
  if (link.target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.protocol !== location.protocol || link.hasAttribute("download")) return;
  if (link.hash && link.href.split("#")[0] === location.href.split("#")[0]) return;
  if (/^(https?:)?\/\//.test(href) && link.host !== location.host) return;

  // Переход с затуханием.
  event.preventDefault();
  document.body.classList.add("page-leave");
  setTimeout(function () {
    location.href = href;
  }, 250);
});

// Афиша по датам.
(function () {
  var groups = [].slice.call(document.querySelectorAll('.afisha-group'));
  if (!groups.length) return;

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

  function go(n) {
    i = (n + groups.length) % groups.length;
    groups.forEach(function (group, k) {
      group.classList.toggle('on', k === i);
    });
    [].forEach.call(dotsBox.children, function (b, k) {
      b.setAttribute('aria-current', k === i);
    });
  }

  prevBtn.onclick = function () { go(i - 1); };
  nextBtn.onclick = function () { go(i + 1); };

  go(0);
})();
