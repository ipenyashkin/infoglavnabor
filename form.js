const form = document.getElementById('feedback');
const preview = document.getElementById('preview');
const frame = document.getElementById('letter-frame');
const submit = document.getElementById('preview-button');
const nameField = form.elements.full_name;
const phone = form.elements.phone;
const messenger = form.elements.messenger;

function validate() {
  nameField.setCustomValidity(nameField.value.trim() ? '' : 'Введите ФИО.');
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
  if (!letter?.querySelector('[data-field="full_name"]')) return;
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
  for (const cell of letter.querySelectorAll('[data-field]')) {
    const value = form.elements.namedItem(cell.dataset.field).value.trim();
    cell.textContent = value;
    cell.closest('tr').hidden = !value;
  }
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
