// Предпросмотр нескольких товаров и услуг: данные и файл не отправляются.

const form=document.querySelector('#request-preview');
const lines=document.querySelector('#request-products');
const template=document.querySelector('#product-template');
const params=new URLSearchParams(location.search);
// Добавляем строку изделия в демонстрационный запрос.
function addLine(product='',quantity=1) {
  const line=template.content.firstElementChild.cloneNode(true);
  const select=line.querySelector('.request-product');
  if ([...select.options].some(option=>option.value===product)) select.value=product;
  line.querySelector('.request-quantity').value=quantity;
  line.querySelector('.remove-product').addEventListener('click',()=>{ if(lines.children.length>1) line.remove(); else { select.value=''; line.querySelector('.request-quantity').value=1; } });
  lines.append(line);
  if (lines.children.length === 1) { select.id='request-product'; line.querySelector('.request-quantity').id='request-quantity'; }
}
addLine(params.get('product') || '', Math.max(1,parseInt(params.get('quantity'),10)||1));
document.querySelector('#add-product').addEventListener('click',()=>addLine());
const service=params.get('service');
form.querySelectorAll('[name="services"]').forEach(item=>{if(item.value===service)item.checked=true;});
if(params.get('calculation')) document.querySelector('#request-comment').value=params.get('calculation');
form.querySelectorAll('[name="customerType"]').forEach(radio=>radio.addEventListener('change',()=>{
 const business=form.elements.customerType.value==='business';
 document.querySelector('#customer-label').textContent=business?'Наименование юридического лица':'Имя физического лица';
 document.querySelector('#customer-name').placeholder=business?'Наименование организации':'Ваше имя';
}));
// Вместо отправки показываем локальный предпросмотр.
form.addEventListener('submit',event=>{
 event.preventDefault();
 const positions=[...lines.children].map(line=>{const choice=line.querySelector('.request-product');const variant = lines.children[0] === line && choice.value === params.get('product') && params.get('variant') === 'tu' ? ' (ТУ)' : lines.children[0] === line && choice.value === params.get('product') && params.get('variant') === 'gost' ? ' (ГОСТ)' : ''; return choice.value?`${choice.selectedOptions[0].textContent}${variant}, ${line.querySelector('.request-quantity').value} шт.`:null;}).filter(Boolean);
 const services=[...form.querySelectorAll('[name="services"]:checked')].map(item=>item.parentElement.textContent.trim());
 const file=document.querySelector('#request-file').files.length?'Файл выбран для демонстрации.':'Файл не выбран.';
 const result=document.querySelector('#request-result');
 result.textContent=`Предпросмотр: ${positions.length?positions.join('; '):'Индивидуальный запрос'}. Услуги: ${services.length?services.join(', '):'не выбраны'}. ${file} Заявка и файл не отправлены.`;
 result.hidden=false;
});
