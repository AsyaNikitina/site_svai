// Локальный предпросмотр обратного звонка без отправки и хранения.
// Форма обратного звонка в демонстрационной версии.
const callbackButton=document.querySelector('[data-callback-preview]');
if (callbackButton) {
 const dialog=document.createElement('dialog');
 dialog.className='callback-dialog';
 dialog.innerHTML='<form><h2>Заказать звонок</h2><p>Демонстрация. Используйте тестовые данные: заявка не отправляется.</p><label>Имя<input name="name" placeholder="Ваше имя"></label><label>Телефон<input type="tel" name="phone" placeholder="Ваш телефон"></label><div class="actions"><button class="button button--primary" type="submit">Посмотреть заявку</button><button class="button button--outline" type="button" data-close>Закрыть</button></div><p class="callback-result" hidden>Демонстрация: заявка не отправлена и не сохранена.</p></form>';
 document.body.append(dialog);
 callbackButton.addEventListener('click',()=>dialog.showModal());
 dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
 dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();dialog.querySelector('.callback-result').hidden=false;});
}
