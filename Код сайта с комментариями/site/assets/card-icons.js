// Добавляет декоративные линейные SVG-иконки в информационные карточки.
// Линейные иконки для карточек услуг и информационных разделов.
const shapes = [
  '<path d="M3 16V7h11v9M14 10h4l3 3v3h-3M3 16h2m4 0h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  '<path d="M3 18h18M5 16V8l7-4 7 4v8M8 16v-5h8v5"/>',
  '<path d="M5 20h14M8 20V8l4-4 4 4v12M8 12h8"/>',
  '<path d="M4 20l7-7M8 5l11 11M6 7l4-4 4 4-4 4zM15 14l4 4"/>',
  '<circle cx="12" cy="12" r="8"/><path d="M8 12h8M12 8v8"/>'
];
document.querySelectorAll('.service-card, .process-grid .process-card:not(.service-card)').forEach((card,index)=>{
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 24 24'); icon.setAttribute('aria-hidden','true'); icon.setAttribute('class','card-icon');
  icon.innerHTML=shapes[index % shapes.length]; card.prepend(icon);
});
