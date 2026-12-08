// Плавные переходы между страницами:
// при клике по внутренней ссылке страница плавно исчезает,
// при загрузке — плавно появляется (см. @keyframes pageIn в stylemeow.css
// и inline-стили на простых страницах).

// Если страница показана из кэша (кнопка «назад») — убираем затемнение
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
