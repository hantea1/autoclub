const bookingDialog = document.querySelector('#booking');
const form = document.querySelector('#booking-form');
const service = document.querySelector('#service');
const customerName = document.querySelector('#customer-name');
const customerPhone = document.querySelector('#customer-phone');
const vehicle = document.querySelector('#vehicle');
const notes = document.querySelector('#notes');
const draft = document.querySelector('#draft');
const draftText = document.querySelector('#draft-text');
const draftLink = document.querySelector('#draft-link');
const copyStatus = document.querySelector('#copy-status');
const telegramChat = draftLink.href;
let bookingTrigger;

form.hidden = false;
const phoneInput = window.intlTelInput(customerPhone, {
  initialCountry: 'ru',
  countryOrder: ['ru'],
  separateDialCode: true,
  dropdownParent: bookingDialog,
  fullscreenParent: bookingDialog,
  countryNameLocale: 'ru',
  customPlaceholder: (example, country) => country?.iso2 === 'ru'
    ? '(000) 000-00-00'
    : example.replace(/\d/g, '0'),
  uiTranslations: {
    selectedCountryAriaLabel: 'Изменить страну, сейчас выбрана ${countryName} (${dialCode})',
    noCountrySelected: 'Выбрать страну и код телефона',
    countryListAriaLabel: 'Страны и телефонные коды',
    searchPlaceholder: 'Название страны или код',
    clearSearchAriaLabel: 'Очистить поиск',
    closeCountrySelectorAriaLabel: 'Закрыть список стран',
    searchEmptyState: 'Страны не найдены',
    searchSummaryAria: (count) => `Результатов поиска: ${count}`,
  },
});

document.querySelectorAll('a[href="#booking"], [data-booking]').forEach((trigger) => {
  trigger.hidden = false;
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (trigger.dataset.service) {
      service.value = trigger.dataset.service;
      draft.hidden = true;
      form.hidden = false;
    }
    bookingTrigger = trigger;
    bookingDialog.showModal();
  });
});

const closeBooking = document.querySelector('.booking-close');
closeBooking.addEventListener('click', () => bookingDialog.close());

bookingDialog.addEventListener('click', (event) => {
  if (event.target !== bookingDialog) return;
  const {left, right, top, bottom} = bookingDialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    bookingDialog.close();
  }
});

bookingDialog.addEventListener('close', () => {
  bookingTrigger?.focus({preventScroll: true});
  bookingTrigger = undefined;
});

function openLinkedBooking() {
  if (location.hash === '#booking' && !bookingDialog.open) bookingDialog.showModal();
}

window.addEventListener('hashchange', openLinkedBooking);
openLinkedBooking();

for (const field of [customerName, customerPhone, vehicle]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}

customerPhone.addEventListener('countrychange', () => {
  customerPhone.setCustomValidity('');
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  for (const [field, message] of [[customerName, 'Укажите ваше имя.'], [vehicle, 'Укажите марку и модель автомобиля.']]) {
    if (!field.value.trim()) {
      field.setCustomValidity(message);
      field.reportValidity();
      return;
    }
  }

  if (!phoneInput.isValidNumber()) {
    customerPhone.setCustomValidity('Проверьте страну и введите полный номер телефона.');
    customerPhone.reportValidity();
    return;
  }

  const phone = phoneInput.getSelectedCountry()?.iso2 === 'ru'
    ? phoneInput.getNumber().replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, '+7 ($1) $2-$3-$4')
    : phoneInput.getNumber('INTERNATIONAL');

  const lines = [
    'Здравствуйте! Хочу записаться в «Автоклуб» на 11-й Линии, 15.',
    `Услуга: ${service.value}`,
    `Имя: ${customerName.value.trim()}`,
    `Телефон: ${phone}`,
    `Автомобиль: ${vehicle.value.trim()}`,
  ];
  if (notes.value.trim()) lines.push(`Комментарий: ${notes.value.trim()}`);

  const message = lines.join('\n');
  draftLink.href = `${telegramChat}?text=${encodeURIComponent(message)}`;
  draftText.textContent = message;
  copyStatus.textContent = '';
  form.hidden = true;
  draft.hidden = false;
  document.querySelector('#draft-title').focus();
});

document.querySelector('#edit-draft').addEventListener('click', () => {
  draft.hidden = true;
  form.hidden = false;
  service.focus();
});

document.querySelector('#copy-draft').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draftText.textContent);
    copyStatus.textContent = 'Текст скопирован.';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(draftText);
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = 'Текст выделен. Скопируйте его с помощью клавиатуры или меню.';
  }
});
