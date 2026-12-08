const openBtn = document.getElementById('openMenuBtn');
const closeBtn = document.getElementById('closeMenuBtn');
const drawer = document.getElementById('sidebarDrawer');
const overlay = document.getElementById('menuOverlay');

function openMenu() {
  drawer.classList.add('active');
  overlay.classList.add('active');
  document.body.style.overflow = 'hidden'; // Блокируем прокрутку сайта
}

function closeMenu() {
  drawer.classList.remove('active');
  overlay.classList.remove('active');
  document.body.style.overflow = ''; // Возвращаем прокрутку
}

openBtn.addEventListener('click', openMenu);
closeBtn.addEventListener('click', closeMenu);
overlay.addEventListener('click', closeMenu); // Закрытие по клику на фон

// Бонус: закрытие по нажатию клавиши Esc
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawer.classList.contains('active')) closeMenu();
});