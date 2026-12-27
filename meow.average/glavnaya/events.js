(() => {
  const now = Date.now();
  function startTime(day, card) {
    const date = day.querySelector('time').dateTime;
    const time = card.querySelector('.afisha-time').textContent.split(' — ')[0];
    return Date.parse(date + 'T' + time + ':00+09:00');
  }
  function decorate(card) {
    if(card.dataset.image){
      const img=document.createElement('img');
      img.src='../announcements/'+card.dataset.image;
      img.loading='lazy';
      img.alt=card.dataset.alt||'';
      card.prepend(img);
    }
    if(card.dataset.age)card.querySelector('.afisha-type').append(' · '+card.dataset.age);
  }
  const preview = document.querySelector('.upcoming');
  if (preview) {
    // The full calendar is the single source for both pages.
    const link = document.querySelector('.afisha-preview a');
    fetch(link.href).then(response => {
      if (!response.ok) throw Error(response.status);
      return response.text();
    }).then(html => {
      const template = document.createElement('template');
      template.innerHTML = html;
      const events = [...template.content.querySelectorAll('.afisha-group .afisha-card')]
        .map(card => {
          const day = card.closest('.afisha-group');
          return { card, date: day.querySelector('time'), start: startTime(day, card) };
        })
        .filter(event => event.start >= now)
        .sort((a, b) => a.start - b.start);
      if (!events.length) {
        preview.innerHTML = '<p>Новые даты пока не объявлены.</p>';
      }
      for (const {card, date} of events.slice(0, 3)) {
        decorate(card);
        card.prepend(date.cloneNode(true));
        preview.append(card);
      }
    }).catch(() => {
      preview.innerHTML = '<p>Не удалось загрузить события. Откройте полную афишу.</p>';
    });
    return;
  }
  const groups = [...document.querySelectorAll('.afisha-group')].sort((a,b) =>
    a.querySelector('time').dateTime.localeCompare(b.querySelector('time').dateTime));
  const dots = document.querySelector('.afisha-dots');
  const view = document.querySelector('.afisha-view');
  const prev = document.querySelector('#afishaPrev');
  const next = document.querySelector('#afishaNext');
  const filters = document.createElement('form');
  filters.className = 'event-filters';
  filters.setAttribute('aria-label', 'Фильтры афиши');
  const status = document.createElement('p');
  status.setAttribute('role','status');
  dots.before(filters, status);
  const items = [];
  let visible = [], current;
  function show(group) {
    current = group;
    for (const day of groups) {
      day.classList.toggle('on', day === group);
      day.inert = day !== group;
      day.dateButton.setAttribute('aria-current', String(day === group));
    }
  }
  function saveCalendar(item) {
    const escape = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
    const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g,'');
    const start = new Date(item.date + 'T' + item.time + ':00+09:00');
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Yakut Museum//Events//RU',
      'BEGIN:VEVENT','UID:'+item.date+'-'+item.time.replace(':','')+'-'+item.id+'@yakutmuseum.ru',
      'DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'SUMMARY:'+escape(item.title),
      'LOCATION:'+escape(item.place),'END:VEVENT','END:VCALENDAR'];
    const encoder = new TextEncoder();
    const folded = lines.map(line => {
      let result = '', size = 0;
      for (const char of line) {
        const bytes = encoder.encode(char).length;
        if (size+bytes>75) { result+='\r\n '; size=1; }
        result+=char;
        size+=bytes;
      }
      return result;
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([folded.join('\r\n')+'\r\n'], {type:'text/calendar;charset=utf-8'}));
    link.download = 'museum-'+item.date+'-'+item.id+'.ics';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  for(const day of groups) {
    const date = day.querySelector('time');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = date.textContent.split(', ').pop();
    button.setAttribute('aria-label', date.textContent);
    button.onclick = () => show(day);
    day.dateButton = button;
    dots.append(button);
    for(const card of day.querySelectorAll('.afisha-card')) {
      decorate(card);
      const [time,place] = card.querySelector('.afisha-time').textContent.split(' — ');
      const item = {card,day,time,place,date:date.dateTime,id:items.length,
        title:card.querySelector('h3').textContent,type:card.querySelector('.afisha-type').textContent.split(' · ')[0],
        age:card.dataset.age,branch:card.dataset.branch || place};
      items.push(item);
      const save = document.createElement('button');
      save.type='button';
      save.textContent='В календарь';
      save.setAttribute('aria-label','В календарь: '+item.title);
      save.className='save-event';
      save.onclick=()=>saveCalendar(item);
      card.append(save);
    }
  }
  current = items.find(item => startTime(item.day, item.card) >= now)?.day;
  if(!current && items.length){
    const archive=document.createElement('p');
    archive.className='archive-note';
    archive.textContent='Все события в афише уже прошли.';
    filters.before(archive);
  }
  const controls = [];
  for(const [key,title] of Object.entries({date:'Дата',type:'Событие',branch:'Филиал или зал',age:'Возраст'})) {
    const label = document.createElement('label');
    label.textContent=title;
    const field = document.createElement('select');
    field.name=key;
    field.add(new Option('Все',''));
    const values = [...new Set(items.map(item=>item[key]).filter(Boolean))];
    for(const value of values) field.add(new Option(key==='date'?value.split('-').reverse().join('.'):value,value));
    if(!values.length) {field.options[0].text='Не указан'; field.disabled=true;}
    label.append(field);
    filters.append(label);
    controls.push(field);
  }
  const reset = document.createElement('button');
  reset.type='reset';
  reset.textContent='Сбросить';
  filters.append(reset);
  function update(){
    const matches=items.filter(item=>controls.every(field=>!field.value||field.value===item[field.name]));
    for(const item of items) item.card.parentElement.hidden=!matches.includes(item);
    visible=groups.filter(day=>matches.some(item=>item.day===day));
    for(const day of groups) day.dateButton.hidden=!visible.includes(day);
    status.textContent=matches.length?'Найдено событий: '+matches.length:'Событий нет. Попробуйте изменить фильтры.';
    view.hidden=dots.hidden=!matches.length;
    prev.disabled=next.disabled=visible.length<2;
    show(visible.includes(current)?current:visible[0]);
  }
  filters.onchange=update;
  filters.onreset=()=>queueMicrotask(update);
  prev.onclick=()=>show(visible[(visible.indexOf(current)+visible.length-1)%visible.length]);
  next.onclick=()=>show(visible[(visible.indexOf(current)+1)%visible.length]);
  update();
})();
