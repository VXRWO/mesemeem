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
