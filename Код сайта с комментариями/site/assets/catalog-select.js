// Создаёт доступные зелёные списки фильтров и сохраняет значение в исходном select.
// Улучшенные списки каталога; исходные select продолжают хранить выбранные значения.
document.querySelectorAll('.catalog-filters select').forEach(select => {
  const label = select.closest('label');
  const caption = label.firstChild.textContent.trim();
  const wrapper = document.createElement('div');
  wrapper.className = 'catalog-select';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'catalog-select__trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.className = 'catalog-select__list';
  list.id = select.id + '-options';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', caption);
  list.hidden = true;
  trigger.setAttribute('aria-controls', list.id);
  const choices = [...select.options].map(option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-select__option';
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.tabIndex = -1;
    button.textContent = option.textContent;
    button.addEventListener('click', () => {
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      close(true);
    });
    list.append(button);
    return button;
  });
// Отображаем текущее значение исходного select.
  function sync() {
    const index = Math.max(0, select.selectedIndex);
    trigger.textContent = select.options[index].textContent;
    trigger.setAttribute('aria-label', caption + ': ' + select.options[index].textContent);
    trigger.classList.toggle('is-active', Boolean(select.value && select.value !== 'default'));
    choices.forEach((button, i) => button.setAttribute('aria-selected', String(i === index)));
  }
  function close(restoreFocus = false) {
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  }
// Открываем список и переводим фокус на выбранный пункт.
  function open() {
    document.querySelectorAll('.catalog-select__trigger[aria-expanded="true"]').forEach(other => {
      if (other !== trigger) other.click();
    });
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    choices[Math.max(0, select.selectedIndex)].focus();
  }
  trigger.addEventListener('click', () => list.hidden ? open() : close());
  trigger.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); open();
    }
  });
  list.addEventListener('keydown', event => {
    const current = choices.indexOf(document.activeElement);
    if (event.key === 'Escape') { event.preventDefault(); close(true); }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 :
        (current + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
      choices[next].focus();
    }
  });
  wrapper.addEventListener('focusout', () => {
    setTimeout(() => { if (!wrapper.contains(document.activeElement)) close(); }, 0);
  });
  document.addEventListener('pointerdown', event => {
    if (!wrapper.contains(event.target)) close();
  });
  select.addEventListener('change', sync);
  document.querySelector('#catalog-reset').addEventListener('click', sync);
  wrapper.append(trigger, list);
  select.after(wrapper);
  select.hidden = true;
  sync();
});
