const form = document.getElementById('feedback');
const preview = document.getElementById('preview');
const frame = document.getElementById('letter-frame');
const submit = document.getElementById('preview-button');
const nameField = form.elements.full_name;
const phone = form.elements.phone;
const messenger = form.elements.messenger;
const question = form.elements.question;
const emailLink = document.getElementById('email-link');
const subject = 'Вопрос о льготе или выплате';
const sendButton = document.getElementById('send-button');
const editButton = document.getElementById('edit-button');
const deliveryStatus = document.getElementById('delivery-status');
const deliveryNote = document.getElementById('delivery-note');

if (!CSS.supports('field-sizing', 'content')) {
  function fitQuestion() {
    if (!question.clientWidth) return;
    question.style.height = 'auto';
    if (!question.value) return;
    const borders = question.offsetHeight - question.clientHeight;
    question.style.height = (question.scrollHeight + borders) + 'px';
  }

  question.addEventListener('input', fitQuestion);
  form.addEventListener('reset', () => requestAnimationFrame(fitQuestion));
  editButton.addEventListener('click', () => requestAnimationFrame(fitQuestion));
  window.addEventListener('resize', fitQuestion);
  window.addEventListener('pageshow', fitQuestion);
  document.fonts.ready.then(fitQuestion);
}

function validate() {
  nameField.setCustomValidity(nameField.value.trim() ? '' : 'Введите ФИО.');
  question.setCustomValidity(question.value.trim() ? '' : 'Введите вопрос о льготе или выплате.');
  const number = phone.value.trim();
  const digits = number.replace(/\D/g, '');
  let message = '';
  if (!number && !messenger.value.trim()) {
    message = 'Укажите телефон или мессенджер.';
  } else if (number && (!/^[+\d ().-]+$/.test(number) || digits.length < 7 || digits.length > 15)) {
    message = 'Проверьте номер телефона.';
  }
  phone.setCustomValidity(message);
}

function fitLetter() {
  const body = frame.contentDocument?.body;
  if (body && !preview.hidden) frame.height = String(Math.ceil(body.getBoundingClientRect().height));
}

function preparePreview() {
  const letter = frame.contentDocument;
  if (!letter?.querySelector('[data-field="question"]')) return;
  submit.disabled = false;
  new ResizeObserver(fitLetter).observe(letter.body);
}

frame.addEventListener('load', preparePreview, { once: true });
preparePreview();
form.addEventListener('input', validate);
form.addEventListener('submit', event => {
  event.preventDefault();
  validate();
  if (!form.reportValidity() || submit.disabled) return;
  const letter = frame.contentDocument;
  const lines = [];
  for (const cell of letter.querySelectorAll('[data-field]')) {
    const value = form.elements.namedItem(cell.dataset.field).value.trim();
    cell.textContent = value;
    const row = cell.closest('tr');
    row.hidden = !value;
    if (value) lines.push(row.querySelector('th').textContent + ': ' + value);
  }
  const body = lines.join('\n\n').replace(/\r?\n/g, '\r\n');
  emailLink.href = 'mailto:info@glavnabor.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  form.hidden = true;
  preview.hidden = false;
  fitLetter();
  document.getElementById('preview-title').focus();
});
form.noValidate = true;

editButton.addEventListener('click', () => {
  preview.hidden = true;
  form.hidden = false;
  deliveryStatus.textContent = '';
  sendButton.hidden = false;
  deliveryNote.hidden = false;
  emailLink.hidden = true;
  editButton.textContent = 'Вернуться к форме';
  nameField.focus();
});

sendButton.addEventListener('click', async () => {
  if (sendButton.disabled || sendButton.hidden) return;
  sendButton.disabled = true;
  editButton.disabled = true;
  emailLink.hidden = true;
  deliveryStatus.textContent = 'Отправляем вопрос…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch('https://zayavka.glavnabor.ru/benefits-question.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      referrer: 'https://ipenyashkin.github.io/infoglavnabor/',
      referrerPolicy: 'unsafe-url',
      credentials: 'omit',
      signal: controller.signal,
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    if (response.status === 429) {
      deliveryStatus.textContent = 'Слишком много обращений. Попробуйте позже или отправьте письмо из своей почты.';
      emailLink.hidden = false;
      return;
    }
    const result = await response.json();
    if (response.status === 422 && typeof result.message === 'string') {
      deliveryStatus.textContent = result.message + ' Вернитесь к форме, чтобы исправить данные.';
      return;
    }
    if (response.status !== 202 || result.success !== true) throw new Error('Unconfirmed');
    deliveryStatus.textContent = 'Вопрос принят к отправке на info@glavnabor.ru.';
    deliveryNote.hidden = true;
    sendButton.hidden = true;
    form.reset();
    editButton.textContent = 'Задать ещё один вопрос';
  } catch {
    deliveryStatus.textContent = 'Не удалось подтвердить отправку. Ваш вопрос сохранён на экране. Можно повторить попытку или отправить письмо из своей почты.';
    emailLink.hidden = false;
  } finally {
    clearTimeout(timeout);
    sendButton.disabled = false;
    editButton.disabled = false;
  }
});
