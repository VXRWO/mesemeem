const fs=require('fs'),path=require('path');
const labels=new Map(Object.entries({
 'Shared theme for every museum page, including archived layouts.':'Общая тема',
 'Common typography also covers the older content-page templates.':'Типографика страниц',
 'Seven primary sections and a menu button fixed to the viewport.':'Навбар и закреплённое меню',
 'Isolate the shared shell from the imported museum themes.':'Общая шапка и подвал',
 'Page-specific layout; colours and typography come from the main theme.':'Сетка Пушкинской карты',
 'Блок вкладок занимает всю свободную ширину справа':'Область вкладок',
 'Единая ширина и минимальная высота для всех вкладок':'Размеры вкладок',
 'Мобильная версия: сайдбар сверху, вкладки снизу':'Мобильные вкладки',
 'Сайдбар растягивается на всю ширину своей колонки':'Ширина сайдбара',
 'Рамка и размеры самой карточки':'Размеры карточки',
 'Внутренние отступы для текста':'Отступы текста',
 'Картинка в шапке карточки':'Изображение карточки',
 'Раскрывающиеся списки для документов и отчетов':'Списки документов',
 'Сетка кнопок сверху':'Кнопки вкладок',
 'Кнопка «Купить билеты» закреплена при прокрутке':'Закреплённая кнопка билетов',
 'Время работы под афишей':'Время работы',
 'Галерея: 6 фото одинакового размера':'Галерея',
 'галерея: 6 фото одинакового размера':'Галерея',
 'обьявления':'Объявления','новость':'Новости','карта пушкина':'Пушкинская карта',
 'БОКОВОЕ МЕНЮ (САЙДБАР)':'Боковое меню','КАРТОЧКИ МУЗЕЕВ':'Карточки музеев',
 'РАЗМЕТКА ПО ВСЕМ 12 ПУНКТАМ ТЗ':'Разделы по ТЗ','МИНИ-СКРИПТ ПЕРЕКЛЮЧЕНИЯ':'Переключение вкладок',
 'СТРАНИЦА about.html':'О музее','СТРАНИЦА pushkinskaya-carta.html':'Пушкинская карта',
 'САЙДБАР':'Сайдбар','полосы логотипа, мелкий текст, hover':'Логотип и наведение',
 'главный акцент: кнопки, фокус':'Кнопки и фокус','второстепенные кнопки, разделители':'Кнопки и разделители',
 'Если меню длинное - добавляем скролл':'Прокрутка меню',
 'Класс, который добавляется через JS при открытии':'Открытое меню',
 'Кнопка Меню (например, в шапке сайта)':'Кнопка меню',
 'Скрываем меню за левым краем экрана':'Скрытое меню',
 'Скрываем текст, пока меню узкое':'Текст свёрнутого меню',
 'Стили пунктов меню (упрощенные)':'Пункты меню',
 'Чтобы текст не "ломался" при сужении':'Перенос текста',
 'Эффект размытия (современный тренд)':'Размытие фона',
 'Плавная анимация пружинкой':'Анимация панели',
 'Кнопка для открытия меню':'Кнопка меню','Затемнение фона (оверлей)':'Затемнение фона',
 'Сама выезжающая панель':'Боковая панель','При наведении расширяем':'Расширение при наведении',
 'Центрируем по вертикали':'Вертикальное выравнивание','Выезжает обратно на экран':'Открытая панель',
 'Тень для объема':'Тень панели','Оверлей (затемнение)':'Затемнение фона'
}));
function clean(text){
 const key=text.trim().replace(/^--\s*|\s*--$/g,'').replace(/^\d+\.\s*/,'').replace(/\s+/g,' ');
 if(labels.has(key))return labels.get(key);
 if(/[<>]|license|copyright|CDATA|^!|sourceMappingURL|не удалять/i.test(key))return null;
 if(/^[а-яё]/.test(key))return key[0].toUpperCase()+key.slice(1);
 return null;
}
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>['.git','site-before-restructure','node_modules'].includes(e.name)?[]:e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
let files=0,comments=0;
for(const file of walk(process.cwd()).filter(f=>/\.(html|css|js|cjs|ps1|py)$/.test(f)&&!f.includes(path.sep+'top'+path.sep)&&path.basename(f)!=='tidy-comments.cjs')){
 const old=fs.readFileSync(file,'utf8');
 const next=old.replace(/<!--([\s\S]*?)-->|\/\*([\s\S]*?)\*\//g,(match,html,css)=>{
  const label=clean(html??css);if(label===null)return match;
  const result=html!==undefined?`<!-- ${label} -->`:`/* ${label} */`;
  if(result!==match)comments++;return result;
 });
 if(next!==old){fs.writeFileSync(file,next);files++;}
}
console.log(`Updated ${comments} comments in ${files} files.`);
