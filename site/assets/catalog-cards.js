
// Демонстрационные варианты и цены заданы в catalog-prices.js.
const drawings = {
  all:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  piles:'<path d="M3 8l15-4 3 3-15 4zM6 11v8l15-4V7M3 8v8l3 3"/>',
  blocks:'<path d="M3 8l9-4 9 4-9 4zM3 8v8l9 4 9-4V8M12 12v8"/>',
  slabs:'<path d="M3 8l12-4 6 3-12 4zM3 8v4l6 3 12-4V7M3 14l6 3 12-4M3 17l6 3 12-4"/>',
  rings:'<ellipse cx="12" cy="7" rx="8" ry="3"/><path d="M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  beds:'<path d="M3 12l9-4 9 4-9 4zM3 12v5l9 4 9-4v-5M12 16v5M12 8V3M12 7c-3 0-4-2-4-3M12 6c2 0 3-1 4-3"/>',
  trays:'<path d="M3 6v10l5 3 13-5V4l-5 2v5l-8 3V9z"/>'
};
document.querySelectorAll('[data-category-choice]').forEach(link => {
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
 icon.setAttribute('viewBox','0 0 24 24'); icon.setAttribute('aria-hidden','true'); icon.setAttribute('class','catalog-icon'); icon.innerHTML=drawings[link.dataset.categoryChoice]; link.prepend(icon);
});
document.querySelectorAll('.catalog-cards .product-card').forEach(card => {
  const price=card.querySelector('.product-card__price');
  const action=card.querySelector('.product-card__link');
  const priceBox=document.createElement('div'); priceBox.className='preview-price';
  const choice=document.createElement('div'); choice.className='preview-choice'; choice.setAttribute('role','group'); choice.setAttribute('aria-label',`Вариант изделия ${card.dataset.mark}`);
  const prices=window.catalogPrices[card.dataset.catalogProduct];
  if (!prices) return;
  const format=new Intl.NumberFormat('ru-RU');
  ['ГОСТ','ТУ'].forEach((label,i) => {
    const button=document.createElement('button'); button.type='button'; button.textContent=label; button.setAttribute('aria-pressed',String(i===0));
    button.addEventListener('click',() => {
      choice.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      const variant = i ? 'tu' : 'gost';
      const selectedPrice = prices[variant];
      price.innerHTML=`${format.format(selectedPrice)} ₽ <small>/ шт.</small>`;
      card.dataset.price = String(selectedPrice);
      const row=document.querySelector(`.catalog-table [data-catalog-product="${card.dataset.catalogProduct}"]`);
      if (row) { row.dataset.price=String(selectedPrice); row.querySelector('.catalog-price').textContent=`${format.format(selectedPrice)} ₽`; }
      const details=new URL(action.href); details.searchParams.set('variant',variant); action.href=details.href;
      const picture=new URL(card.querySelector('.product-card__visual').href); picture.searchParams.set('variant',variant); card.querySelector('.product-card__visual').href=picture.href;
      const title=new URL(card.querySelector('.product-card__title a').href); title.searchParams.set('variant',variant); card.querySelector('.product-card__title a').href=title.href;
      if (row) row.querySelectorAll('a').forEach(link => { const url=new URL(link.href); url.searchParams.set('variant',variant); link.href=url.href; });
      document.querySelector('#catalog-sort').dispatchEvent(new Event('change'));
    }); choice.append(button);
  });
  priceBox.append(choice,price,action); card.querySelector('.product-card__body').append(priceBox);
});


// Добавляем в крупные карточки массу из соответствующей строки таблицы.
document.querySelectorAll('.catalog-cards .product-card').forEach(card=>{
  const specs=card.querySelector('.product-card__specs');
  if ([...specs.querySelectorAll('dt')].some(el=>el.textContent.trim()==='Масса')) return;
  const row=[...document.querySelectorAll('.catalog-table [data-catalog-product]')].find(item=>item.dataset.catalogProduct===card.dataset.catalogProduct);
  if (!row) return;
  const item=document.createElement('div'), title=document.createElement('dt'), value=document.createElement('dd');
  title.textContent='Масса'; value.textContent=row.children[3].textContent.trim();
  item.append(title,value); specs.append(item);
});
