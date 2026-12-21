// Единые демонстрационные контактные данные для шапки и страницы контактов.
// Временные контакты; измените значения здесь — шапка и страница контактов обновятся вместе.
window.companyContacts = { email: "info@garantsvai.example", phone: "+7 (812) 000-00-00", note: " (пример)" };
document.querySelectorAll("[data-company-email]").forEach(el => { el.textContent = window.companyContacts.email + window.companyContacts.note; });
document.querySelectorAll("[data-company-phone]").forEach(el => { el.textContent = window.companyContacts.phone + window.companyContacts.note; });
