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

document.getElementById('edit-button').addEventListener('click', () => {
  preview.hidden = true;
  form.hidden = false;
  nameField.focus();
});
