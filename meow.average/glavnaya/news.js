(async () => {
  const track = document.getElementById('news-track');
  if(location.protocol!=='file:'){
    try {
      const response=await fetch('/api/news');
      if(response.ok){
        const items=await response.json();
        const fragment=document.createDocumentFragment();
        for(const item of items){
          const href=new URL(item.href,location.href);
          if(href.origin!==location.origin && href.origin!=='https://yakutmuseum.ru') continue;
          const card=document.createElement('article');
          card.className='item';
          if(item.image && /^[\w.-]+\.(jpg|jpeg|png)$/i.test(item.image)){
            const photo=document.createElement('img');
            photo.src='../announcements/'+item.image;
            photo.alt=item.alt||'';
            photo.loading='lazy';
            card.append(photo);
          }
          const date=document.createElement('time');
          date.dateTime=item.publishAt;
          date.textContent=new Date(item.publishAt).toLocaleDateString('ru-RU',{timeZone:'Asia/Yakutsk',dateStyle:'long'});
          const title=document.createElement('h3');
          const link=document.createElement('a');
          link.href=href.href;
          link.textContent=item.title;
          title.append(link);
          const summary=document.createElement('p');
          summary.textContent=item.summary;
          card.append(date,title,summary);
          fragment.append(card);
        }
        track.prepend(fragment);
      }
    } catch { /* При недоступности сервера остаются статические новости. */ }
  }
  const cards = [...track.children];
  if (cards.length < 2) return;

  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  const index = () => Math.round(track.scrollLeft / step());
  const last = () => Math.round((track.scrollWidth - track.clientWidth) / step());

  function move(direction) {
    const positions = last() + 1;
    const target = (index() + direction + positions) % positions;
    track.scrollTo({left: target * step()});
  }

  let startX;
  track.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a')) return;
    startX = event.clientX;
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener('pointerup', event => {
    if (!track.hasPointerCapture(event.pointerId) || event.pointerType !== 'mouse') return;
    const distance = startX - event.clientX;
    if (Math.abs(distance) > 40) move(Math.sign(distance));
  });
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
})();
