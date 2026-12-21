// Меню, поиск, фильтры, выбор количества и переходы к запросу. Данные и расчёты демонстрационные.
document.documentElement.classList.add("js");

// Открытие и закрытие мобильного меню.
const menuButton = document.querySelector(".menu-toggle");
const menu = document.querySelector("#main-menu");

function setMenuOpen(open) {
  menu.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.querySelector(".menu-toggle__label").textContent = "Меню";
  menuButton.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}

if (menuButton && menu) {
  menuButton.addEventListener("click", () => {
    setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });

  document.addEventListener("pointerdown", event => {
    if (menuButton.getAttribute("aria-expanded") === "true" && !menu.contains(event.target) && !menuButton.contains(event.target)) setMenuOpen(false);
  });
  document.addEventListener("focusin", event => {
    if (menuButton.getAttribute("aria-expanded") === "true" && !menu.contains(event.target) && !menuButton.contains(event.target)) setMenuOpen(false);
  });
  window.addEventListener("scroll", () => {
    if (menuButton.getAttribute("aria-expanded") === "true") setMenuOpen(false);
  }, { passive: true });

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

// Нормализация написания марки или названия для поиска.
function normalizeSearch(value) {
  return value.toLocaleLowerCase("ru").replace(/\s/g, "").replace(/c/g, "с").replace(/[xх×]/g, "×");
}

// Демонстрационный поиск: точное совпадение, часть слова и небольшие опечатки.
// Приблизительный поиск допускает некоторые опечатки.
function approximateCatalogSearch(query, description, data) {
  const normalized = normalizeSearch(query);
  if (!normalized || description.includes(normalized)) return true;
  const tokenize = value => value.toLocaleLowerCase('ru').replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/i).filter(Boolean).map(normalizeSearch);
  const words = tokenize(query);
  const candidates = tokenize(data.mark + ' ' + data.name + ' ' + (data.dimensions || ''));
  function close(a,b) {
    if (a.length < 3) return b === a;
    if (b.includes(a) || a.includes(b) && b.length >= 4) return true;
    if (a.length >= 5 && b.length >= 5 && a.slice(0,5) === b.slice(0,5)) return true;
    if (Math.abs(a.length-b.length)>1) return false;
    const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
    for(let i=0;i<=a.length;i++) d[i][0]=i;
    for(let j=0;j<=b.length;j++) d[0][j]=j;
    for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) {
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
    return d[a.length][b.length]<=1;
  }
  return words.length>0 && words.every(word=>candidates.some(candidate=>close(word,candidate)));
}

// Фильтрация, сортировка и синхронизация видов каталога.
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
  const categoryToggle = document.querySelector(".catalog-section-toggle");
  const filterToggle = document.querySelector(".catalog-filter-toggle");
  const categories = document.querySelector("#catalog-categories");
  const filters = document.querySelector("#catalog-filters");
  const activeCategory = categoryLinks.find(link => link.dataset.categoryChoice === category);
  categoryToggle.firstChild.textContent = "Раздел: " + activeCategory.textContent.trim() + " ";
  [[categoryToggle, categories], [filterToggle, filters]].forEach(([button, panel]) => {
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      panel.classList.toggle("is-open", open);
    });
  });
  [search, length, section, stock, sort].forEach(control => {
    const highlight = () => control.classList.toggle("is-active", Boolean(control.value && control.value !== "default"));
    control.addEventListener("input", highlight);
    control.addEventListener("change", highlight);
  });

  let selectedView = "cards";

  function matches(product) {
    const data = product.dataset;
    const sizes = data.category === "piles" ? `${data.length} ${data.section}×${data.section} ${data.length}×${data.section}×${data.section} ${Number(data.length) / 1000} м` : data.dimensions;
    const exactMark = rows.some(row => normalizeSearch(row.dataset.mark) === normalizeSearch(search.value));
    const description = normalizeSearch(`${data.mark} ${data.name} ${sizes}`);
    return (category === "all" || data.category === category) && (exactMark ? normalizeSearch(data.mark) === normalizeSearch(search.value) : approximateCatalogSearch(search.value, description, data)) &&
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
    [search, length, section, stock, sort].forEach(control => control.classList.remove("is-active"));
    renderCatalog();
    search.focus();
  });
  renderCatalog();
}

const quantityPanel = document.querySelector("[data-quantity-panel]");
const formatRubles = new Intl.NumberFormat("ru-RU");

// Проверка количества, условная стоимость и ссылка запроса.
if (quantityPanel) {
  const input = quantityPanel.querySelector("input");
  const total = quantityPanel.querySelector("output");
  const request = document.querySelector("[data-product-request]");
  const requestUrl = new URL(request.href);
  const requestedVariant = new URLSearchParams(location.search).get("variant");
  const productId = requestUrl.searchParams.get("product");
  const productPrices = window.catalogPrices && window.catalogPrices[productId];
  let variant = requestedVariant === "tu" ? "tu" : "gost";
  let unitPrice = productPrices ? productPrices[variant] : Number(quantityPanel.dataset.unitPrice);
  if (productPrices) {
    const choice = document.createElement("div");
    choice.className = "preview-choice detail-variant";
    choice.setAttribute("role", "group");
    choice.setAttribute("aria-label", "Вариант изделия");
    ["gost", "tu"].forEach(value => {
      const button = document.createElement("button");
      button.type = "button"; button.dataset.variant = value; button.textContent = value === "gost" ? "ГОСТ" : "ТУ";
      button.setAttribute("aria-pressed", String(value === variant));
      button.addEventListener("click", () => {
        variant = value; unitPrice = productPrices[value];
        choice.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed", String(item.dataset.variant === variant)));
        document.querySelector(".detail__price").innerHTML = formatRubles.format(unitPrice) + " ₽ <small>/ шт.</small>";
        requestUrl.searchParams.set("variant", variant);
        updateQuantity();
      });
      choice.append(button);
    });
    document.querySelector(".detail__price").before(choice);
    document.querySelector(".detail__price").innerHTML = formatRubles.format(unitPrice) + " ₽ <small>/ шт.</small>";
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

// Выпадающие карточки разделов: наведение мыши, нажатие и клавиатура.
// Раскрывающиеся категории на главной странице.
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
