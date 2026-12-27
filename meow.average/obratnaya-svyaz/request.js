(() => {
  const form = document.querySelector('#request-form');
  const {kind,email,text,consent} = form.elements;
  const status = form.querySelector('[role=status]');
  const button = form.querySelector('button');
  function configure() {
    const subscription = kind.value === 'subscribe';
    consent.checked = false;
    text.disabled = subscription;
    document.querySelector('#request-message').hidden = subscription;
    document.querySelector('#request-help').textContent = kind.value === 'tour'
      ? 'Укажите дату, площадку и число участников. Дождитесь подтверждения музея.'
      : 'От 5 до 1500 символов. Не указывайте данные документов.';
    document.querySelector('#request-consent').textContent = subscription
      ? 'Согласен на обработку адреса электронной почты для получения рассылки музея.'
      : 'Согласен на обработку адреса электронной почты и сообщения для ответа на заявку.';
    status.textContent = '';
  }
  kind.onchange = configure;
  configure();
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    if (!text.disabled && text.value.trim().length < 5) {
      status.textContent='Напишите не менее пяти символов без пробелов по краям.';
      text.focus();
      return;
    }
    const body = JSON.stringify({kind:kind.value,email:email.value.trim(),consent:consent.checked,
      text:text.disabled ? undefined : text.value.trim()});
    const fields = [...form.elements].filter(el=>!el.disabled);
    fields.forEach(el=>el.disabled=true);
    status.textContent='Сохраняем заявку…';
    try {
      const response=await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body});
      if(response.status!==201)throw Error();
      form.reset();
      configure();
      status.textContent='Заявка сохранена и ожидает обработки.';
    } catch {
      status.textContent='Не удалось сохранить заявку. Проверьте адрес и подключение или напишите на почту музея.';
    } finally { fields.forEach(el=>el.disabled=false); }
  };
})();
