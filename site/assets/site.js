document.documentElement.classList.add("js");

const menuButton = document.querySelector(".menu-toggle");
const menu = document.querySelector("#main-menu");

function setMenuOpen(open) {
  menu.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.querySelector(".menu-toggle__label").textContent = open ? "Закрыть" : "Меню";
}

if (menuButton && menu) {
  menuButton.addEventListener("click", () => {
    setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      menuButton.focus();
    }
  });

  const desktopLayout = window.matchMedia("(min-width: 1021px)");
  desktopLayout.addEventListener("change", () => setMenuOpen(false));
}

const catalogTools = document.querySelector("[data-catalog-tools]");

function normalizeSearch(value) {
  return value.toLocaleLowerCase("ru").replace(/\s/g, "").replace(/c/g, "с").replace(/[xх×]/g, "×");
}

if (catalogTools) {
  const search = document.querySelector("#catalog-search");
  const length = document.querySelector("#catalog-length");
  const section = document.querySelector("#catalog-section");
  const stock = document.querySelector("#catalog-stock");
  const sort = document.querySelector("#catalog-sort");
  const count = document.querySelector("#catalog-count");
  const empty = document.querySelector("#catalog-empty");
  const table = document.querySelector('[data-catalog-view="table"]');
  const cards = document.querySelector('[data-catalog-view="cards"]');
  const viewButtons = document.querySelectorAll("[data-view-choice]");
  const rows = Array.from(table.querySelectorAll("[data-catalog-product]"));
  const cardItems = Array.from(cards.querySelectorAll("[data-catalog-product]"));
  const categoryLinks = Array.from(document.querySelectorAll("[data-category-choice]"));
  const categoryQuery = new URLSearchParams(location.search).get("category");
  const category = categoryLinks.some(link => link.dataset.categoryChoice === categoryQuery) ? categoryQuery : "all";
  let selectedView = "cards";

  function matches(product) {
    const data = product.dataset;
    const sizes = data.category === "piles" ? `${data.length} ${data.section}×${data.section} ${data.length}×${data.section}×${data.section} ${Number(data.length) / 1000} м` : data.dimensions;
    const description = normalizeSearch(`${data.mark} ${data.name} ${sizes}`);
    return (category === "all" || data.category === category) && description.includes(normalizeSearch(search.value)) &&
      (!length.value || data.length === length.value) &&
      (!section.value || data.section === section.value) &&
      (!stock.value || (stock.value === "available" ? Number(data.stock) > 0 : Number(data.stock) === 0));
  }

  function ordered(items) {
    if (sort.value === "price-asc") return [...items].sort((a, b) => Number(a.dataset.price) - Number(b.dataset.price));
    if (sort.value === "price-desc") return [...items].sort((a, b) => Number(b.dataset.price) - Number(a.dataset.price));
    if (sort.value === "length") return [...items].sort((a, b) => Number(a.dataset.length || Number.MAX_SAFE_INTEGER) - Number(b.dataset.length || Number.MAX_SAFE_INTEGER));
    return items;
  }

  function renderCatalog() {
    for (const item of ordered(rows)) {
      item.hidden = !matches(item);
      table.querySelector("tbody").append(item);
    }
    for (const item of ordered(cardItems)) {
      item.hidden = !matches(item);
      cards.append(item);
    }

    const visibleCount = rows.filter(item => !item.hidden).length;
    count.textContent = `Найдено: ${visibleCount}`;
    table.hidden = selectedView !== "table" || visibleCount === 0;
    cards.hidden = selectedView !== "cards" || visibleCount === 0;
    empty.hidden = visibleCount !== 0;
    viewButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.viewChoice === selectedView)));
  }

  search.value = new URLSearchParams(location.search).get("q") || "";
  categoryLinks.forEach(link => {
    if (link.dataset.categoryChoice === category) link.setAttribute("aria-current", "page");
  });
  document.querySelectorAll("[data-pile-filter]").forEach(filter => {
    filter.hidden = !["all", "piles"].includes(category);
  });
  search.addEventListener("input", renderCatalog);
  [length, section, stock, sort].forEach(control => control.addEventListener("change", renderCatalog));
  viewButtons.forEach(button => button.addEventListener("click", () => {
    selectedView = button.dataset.viewChoice;
    renderCatalog();
  }));
  document.querySelector("#catalog-reset").addEventListener("click", () => {
    [search, length, section, stock].forEach(control => { control.value = ""; });
    sort.value = "default";
    renderCatalog();
    search.focus();
  });
  renderCatalog();
}

const quantityPanel = document.querySelector("[data-quantity-panel]");
const formatRubles = new Intl.NumberFormat("ru-RU");

if (quantityPanel) {
  const input = quantityPanel.querySelector("input");
  const total = quantityPanel.querySelector("output");
  const request = document.querySelector("[data-product-request]");
  const requestUrl = new URL(request.href);
  const requestedVariant = new URLSearchParams(location.search).get("variant");
  const productId = requestUrl.searchParams.get("product");
  const productPrices = window.catalogPrices && window.catalogPrices[productId];
  const variant = requestedVariant === "tu" ? "tu" : "gost";
  const unitPrice = productPrices ? productPrices[variant] : Number(quantityPanel.dataset.unitPrice);
  if (productPrices && requestedVariant) {
    document.querySelector(".detail__price").innerHTML = `${formatRubles.format(unitPrice)} ₽ <small>/ шт.</small>`;
    const note = document.createElement("p");
    note.className = "subdued-note";
    note.textContent = `Условный вариант: ${variant === "tu" ? "ТУ" : "ГОСТ"}.`;
    quantityPanel.before(note);
    requestUrl.searchParams.set("variant", variant);
  }

  function updateQuantity() {
    const quantity = input.valueAsNumber;
    const valid = Number.isSafeInteger(quantity) && quantity > 0 && Number.isSafeInteger(quantity * unitPrice);
    total.textContent = valid ? `${formatRubles.format(quantity * unitPrice)} ₽` : "Введите целое количество";
    if (valid) {
      requestUrl.searchParams.set("quantity", String(quantity));
      request.href = requestUrl.href;
      request.removeAttribute("aria-disabled");
    } else {
      request.removeAttribute("href");
      request.setAttribute("aria-disabled", "true");
    }
    quantityPanel.querySelector('[data-quantity-step="-1"]').disabled = valid && quantity === 1;
  }

  quantityPanel.querySelectorAll("[data-quantity-step]").forEach(button => {
    button.addEventListener("click", () => {
      const current = Number.isSafeInteger(input.valueAsNumber) && input.valueAsNumber > 0 ? input.valueAsNumber : 1;
      input.value = String(Math.max(1, current + Number(button.dataset.quantityStep)));
      updateQuantity();
    });
  });
  input.addEventListener("input", updateQuantity);
  updateQuantity();
}

const requestPreview = document.querySelector("#request-preview");
if (requestPreview) {
  const product = document.querySelector("#request-product");
  const quantity = document.querySelector("#request-quantity");
  const service = document.querySelector("#request-service");
  const comment = document.querySelector("#request-comment");
  const result = document.querySelector("#request-result");
  const params = new URLSearchParams(location.search);
  const requestedProduct = params.get("product");
  const requestedQuantity = Number(params.get("quantity"));
  const requestedService = params.get("service");
  const calculation = params.get("calculation");

  if (Array.from(product.options).some(option => option.value === requestedProduct)) product.value = requestedProduct;
  if (Number.isSafeInteger(requestedQuantity) && requestedQuantity > 0) quantity.value = String(requestedQuantity);
  if (service && Array.from(service.options).some(option => option.value === requestedService)) service.value = requestedService;
  if (comment && calculation) comment.value = calculation;

  requestPreview.addEventListener("submit", event => {
    event.preventDefault();
    if (!Number.isSafeInteger(quantity.valueAsNumber)) {
      quantity.setCustomValidity("Введите целое количество изделий.");
    }
    if (!requestPreview.reportValidity()) return;
    const productVariant = params.get("variant");
    const mark = product.value ? product.selectedOptions[0].textContent + (productVariant === "tu" ? " (ТУ)" : productVariant === "gost" ? " (ГОСТ)" : "") : "индивидуальная партия";
    const delivery = requestPreview.elements.delivery.value;
    const serviceText = service.value ? ` Услуга — ${service.selectedOptions[0].textContent.toLowerCase()}.` : "";
    const estimatedQuantity = calculation && Number.isSafeInteger(requestedQuantity) && requestedQuantity > 0;
    const orderText = product.value || !service.value || estimatedQuantity ? `${mark}, ${quantity.valueAsNumber} шт. Способ получения — ${delivery.toLowerCase()}.` : "Запрос на услугу.";
    result.textContent = `Предпросмотр заявки: ${orderText}${serviceText} Это демонстрация, заявка не отправлена.`;
    result.hidden = false;
    result.scrollIntoView({ block: "nearest" });
  });
  requestPreview.addEventListener("input", () => {
    quantity.setCustomValidity("");
    result.hidden = true;
  });
}

// Выпадающие карточки разделов: наведение мыши, нажатие и клавиатура.
const categoryShowcase = document.querySelector("[data-category-showcase]");
if (categoryShowcase) {
  const triggers = [...categoryShowcase.querySelectorAll("[data-category-trigger]")];
  let active = null;
  let closeTimer;
  function closeCategory(restoreFocus = false) {
    clearTimeout(closeTimer);
    if (!active) return;
    const previous = active;
    document.getElementById(previous.getAttribute("aria-controls")).hidden = true;
    previous.setAttribute("aria-expanded", "false");
    active = null;
    if (restoreFocus) previous.focus();
  }
  function openCategory(trigger) {
    clearTimeout(closeTimer);
    if (active === trigger) return;
    closeCategory();
    active = trigger;
    trigger.setAttribute("aria-expanded", "true");
    document.getElementById(trigger.getAttribute("aria-controls")).hidden = false;
  }
  triggers.forEach(trigger => {
    trigger.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") openCategory(trigger); });
    trigger.addEventListener("click", event => { event.preventDefault(); active === trigger ? closeCategory() : openCategory(trigger); });
  });
  categoryShowcase.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse") closeTimer = setTimeout(() => { if (!categoryShowcase.contains(document.activeElement)) closeCategory(); }, 200);
  });
  categoryShowcase.addEventListener("pointerenter", () => clearTimeout(closeTimer));
  categoryShowcase.querySelectorAll(".catalogue-dropdown__close").forEach(button => button.addEventListener("click", () => closeCategory(true)));
  document.addEventListener("keydown", event => { if (event.key === "Escape" && active) closeCategory(true); });
  document.addEventListener("click", event => { if (!categoryShowcase.contains(event.target)) closeCategory(); });
  categoryShowcase.addEventListener("focusout", () => setTimeout(() => { if (!categoryShowcase.contains(document.activeElement) && !categoryShowcase.matches(":hover")) closeCategory(); }, 0));
}
