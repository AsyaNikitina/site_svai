// Проверка локального сайта в Chrome через DevTools Protocol, без сторонних пакетов.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const site = fileURLToPath(new URL("../site/", import.meta.url));
const chromePath = process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const profile = mkdtempSync(join(tmpdir(), "garantsvai-chrome-"));
const screenshotDir = process.env.SCREENSHOT_DIR;
const chrome = spawn(chromePath, [
  "--headless", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--disable-background-networking", "--remote-debugging-pipe",
  `--user-data-dir=${profile}`, "about:blank",
], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });

const pending = new Map();
let nextId = 0;
let buffer = "";

function failPending(error) {
  for (const request of pending.values()) request.reject(error);
  pending.clear();
}

chrome.on("error", failPending);
chrome.on("exit", (code) => failPending(new Error(`Chrome завершился: ${code}`)));
chrome.stdio[4].setEncoding("utf8");
chrome.stdio[4].on("data", (chunk) => {
  buffer += chunk;
  let end = buffer.indexOf("\0");
  while (end !== -1) {
    const message = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    const request = pending.get(message.id);
    if (request) {
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
    end = buffer.indexOf("\0");
  }
});

function send(method, params = {}, sessionId) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Тайм-аут: ${method}`));
    }, 15000);
    const finish = (callback) => (value) => {
      clearTimeout(timer);
      callback(value);
    };
    pending.set(id, { resolve: finish(resolve), reject: finish(reject) });
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
}

let session;

async function evaluate(expression) {
  const response = await send("Runtime.evaluate", {
    expression, returnByValue: true, awaitPromise: true,
  }, session);
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
  return response.result.value;
}

async function waitForPage(name) {
  const url = new URL(name, pathToFileURL(site).href).href;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if (await evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`)) return;
    } catch {
      // Контекст страницы может измениться во время перехода.
    }
    await delay(100);
  }
  throw new Error(`Страница не загрузилась: ${name}`);
}

async function openPage(name) {
  const response = await send("Page.navigate", {
    url: new URL(name, pathToFileURL(site).href).href,
  }, session);
  assert(!response.errorText, response.errorText);
  await waitForPage(name);
}

async function click(selector, nextPage) {
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  await waitForPage(nextPage);
}

async function screenshot(name) {
  if (!screenshotDir) return;
  const { data } = await send("Page.captureScreenshot", { format: "png" }, session);
  writeFileSync(join(screenshotDir, name), Buffer.from(data, "base64"));
}

async function checkLayout(name, width) {
  const layout = await evaluate(`(async () => {
    const images = Array.from(document.images);
    images.forEach(image => { image.loading = "eager"; });
    const decoded = await Promise.all(images.map(image => image.decode().then(() => true, () => false)));
    await document.fonts.ready;
    return {
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      imagesLoaded: decoded.every(Boolean),
      heading: document.querySelector("h1").innerText,
      menuButtonVisible: getComputedStyle(document.querySelector(".menu-toggle")).display !== "none",
      menuVisible: getComputedStyle(document.querySelector("#main-menu")).display !== "none",
    };
  })()`);
  assert.equal(layout.width, width, `${name}: ширина`);
  assert(layout.scrollWidth <= width + 1, `${name}, ${width}: горизонтальное переполнение ${layout.scrollWidth}`);
  assert(layout.imagesLoaded, `${name}: не загрузилось изображение`);
  assert(layout.heading, `${name}: отсутствует заголовок`);
  assert.equal(layout.menuButtonVisible, width <= 1020, `${name}: кнопка меню`);
  assert.equal(layout.menuVisible, width > 1020, `${name}: исходное меню`);
}

try {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  ({ sessionId: session } = await send("Target.attachToTarget", { targetId, flatten: true }));
  await send("Page.enable", {}, session);
  const pages = readdirSync(site).filter(name => name.endsWith(".html")).sort();
  if (screenshotDir) mkdirSync(screenshotDir, { recursive: true });

  for (const [width, height] of [[1440, 1000], [1024, 768], [768, 1024], [430, 932], [390, 844], [375, 812], [360, 800], [320, 720]]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: 1, mobile: width <= 1020,
    }, session);
    for (const name of pages) {
      await openPage(name);
      await checkLayout(name, width);
      if (width === 1440 || width === 390) await screenshot(`${width}-${name.replace(".html", ".png")}`);
    }

    if (width <= 1020) {
      const headerCheck=await evaluate(`(() => {
        const items=[...document.querySelectorAll('.header__inner > .brand, .header-messengers, .header-contacts, .header__button, .menu-toggle')];
        return items.every(el=>{ const r=el.getBoundingClientRect(); return r.left>=-0.5 && r.right<=document.documentElement.clientWidth+0.5; });
      })()`);
      assert(headerCheck, 'Элементы мобильной шапки выходят за экран');
    }
    await openPage("index.html");
    assert(await evaluate('getComputedStyle(document.querySelector(".delivery-teaser")).backgroundColor === getComputedStyle(document.querySelector(".split__copy")).backgroundColor'), "Цвет блока доставки отличается от блока услуг");
    const dropdown = await evaluate(`(() => {
      const trigger = document.querySelector('[data-category-trigger][href="catalog.html?category=beds"]');
      trigger.click();
      const panel = document.querySelector('#panel-beds');
      return { expanded: trigger.getAttribute('aria-expanded'), visible: !panel.hidden,
        titles: [...panel.querySelectorAll('.catalogue-dropdown__product-title')].map(x => x.textContent),
        color: getComputedStyle(panel.querySelector('.catalogue-dropdown__title')).color };
    })()`);
    if (width === 1440 || width === 390) {
      await evaluate('document.querySelector("#panel-beds").scrollIntoView({block: "center"})');
      await screenshot(`${width}-beds-dropdown.png`);
    }
    assert.equal(dropdown.expanded, 'true');
    assert(dropdown.visible);
    assert.equal(dropdown.titles.length, 2);
    assert.equal(dropdown.color, 'rgb(59, 98, 80)');
    assert.equal(await evaluate('getComputedStyle(document.querySelector("#panel-beds .catalogue-dropdown__product-title")).color'), 'rgb(59, 98, 80)');
    await evaluate('document.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape"}))');
    assert(await evaluate('document.querySelector("#panel-beds").hidden'));
    if (width > 1020) {
      await evaluate(`document.querySelector('[data-category-trigger][href="catalog.html?category=piles"]').dispatchEvent(new PointerEvent('pointerenter', {pointerType:'mouse'}))`);
      assert(await evaluate('!document.querySelector("#panel-piles").hidden'));
    }
    await openPage('catalog.html?category=beds');
    assert.equal(await evaluate('document.querySelector("#catalog-count").textContent'), 'Найдено: 2');
    assert(await evaluate(`!document.querySelector('[data-catalog-view="cards"]').hidden`));
    if (width <= 700) {
      const compact = await evaluate(`(() => {
        const sections=document.querySelector('.catalog-section-toggle');
        const filters=document.querySelector('.catalog-filter-toggle');
        const initial = getComputedStyle(document.querySelector('#catalog-categories')).display === 'none' &&
          getComputedStyle(document.querySelector('#catalog-filters')).display === 'none';
        sections.click(); filters.click();
        return initial && sections.getAttribute('aria-expanded')==='true' &&
          filters.getAttribute('aria-expanded')==='true' &&
          getComputedStyle(document.querySelector('#catalog-categories')).display !== 'none' &&
          getComputedStyle(document.querySelector('#catalog-filters')).display !== 'none';
      })()`);
      assert(compact, 'Мобильные разделы или фильтры не раскрылись');
    }

    if (width > 700) {
      assert(await evaluate('document.querySelector(".catalog-sidebar").getBoundingClientRect().right < document.querySelector(".catalog-content").getBoundingClientRect().left'));
    }

    await click('.catalog-table a.catalog-mark[href="product-bed-3000-700.html"]', 'product-bed-3000-700.html');
    await click('[data-product-request]', 'contacts.html?product=bed-3000-700&quantity=1&variant=gost#request');
    assert.equal(await evaluate('document.querySelector("#request-product").value'), 'bed-3000-700');
    const contactMatches = await evaluate(`(() => ({
      headerEmail:document.querySelector('.header [data-company-email]').textContent,
      contactEmail:document.querySelector('.contact-list [data-company-email]').textContent,
      headerPhone:document.querySelector('.header [data-company-phone]').textContent,
      contactPhone:document.querySelector('.contact-list [data-company-phone]').textContent
    }))()`);
    assert.equal(contactMatches.headerEmail,contactMatches.contactEmail);
    assert.equal(contactMatches.headerPhone,contactMatches.contactPhone);

    await openPage("catalog.html?category=piles");

    if (width <= 700) await evaluate('document.querySelector(".catalog-filter-toggle").click()');
    const greenFilter = await evaluate(`(() => {
      const source=document.querySelector('#catalog-stock');
      const control=source.nextElementSibling;
      const trigger=control.querySelector('.catalog-select__trigger');
      trigger.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
      const choices=control.querySelectorAll('[role=option]');
      const opened=trigger.getAttribute('aria-expanded') === 'true';
      choices[1].focus();
      const highlight=getComputedStyle(choices[1]).backgroundColor;
      choices[1].click();
      return {opened,highlight,value:source.value,count:document.querySelector('#catalog-count').textContent,
        selected:choices[1].getAttribute('aria-selected'), closed:trigger.getAttribute('aria-expanded')};
    })()`);
    assert.deepEqual(greenFilter,{opened:true,highlight:'rgb(59, 98, 80)',value:'available',count:'Найдено: 3',selected:'true',closed:'false'});
    await evaluate('document.querySelector("#catalog-reset").click()');
    assert.equal(await evaluate('document.querySelector("#catalog-stock").nextElementSibling.querySelector(".catalog-select__trigger").textContent'),"Все");
    if (width === 1440 || width === 390) {
      await evaluate(`(() => {
        const wrapper=document.querySelector('#catalog-stock').nextElementSibling;
        wrapper.querySelector('.catalog-select__trigger').scrollIntoView({block:'center'});
        wrapper.querySelector('.catalog-select__trigger').click();
        wrapper.querySelectorAll('[role=option]')[1].focus();
      })()`);
      await screenshot(String(width) + '-green-filter.png');
      const escaped=await evaluate(`(() => {
        const wrapper=document.querySelector('#catalog-stock').nextElementSibling;
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        return wrapper.querySelector('.catalog-select__trigger').getAttribute('aria-expanded') === 'false' &&
          document.activeElement === wrapper.querySelector('.catalog-select__trigger');
      })()`);
      assert(escaped,'Escape не закрыл список или не вернул фокус');
    }

    const textStyles=await evaluate(`(() => ({
      mark:getComputedStyle(document.querySelector('.catalog-mark')).fontSize,
      price:getComputedStyle(document.querySelector('.catalog-price')).fontSize,
      link:getComputedStyle(document.querySelector('.catalog-request')).color,
      details:getComputedStyle(document.querySelector('.catalog-more')).color
    }))()`);
    assert.deepEqual(textStyles,{mark:'18px',price:'14px',link:'rgb(37, 40, 43)',details:'rgb(59, 98, 80)'});

    const views = await evaluate(`(() => {
      const card=document.querySelector('[data-catalog-view="cards"] [data-catalog-product="s60-30"]');
      const mass=[...card.querySelectorAll("dt")].find(x=>x.textContent.trim()==="Масса");
      document.querySelector('[data-view-choice="table"]').click();
      const tableColor=getComputedStyle(document.querySelector(".catalog-table th")).backgroundColor;
      const buttonColor=getComputedStyle(document.querySelector('[data-view-choice="table"]')).backgroundColor;
      document.querySelector('[data-view-choice="cards"]').click();
      return {mass:mass && mass.nextElementSibling.textContent.trim(),tableColor,buttonColor,style:getComputedStyle(card).display};
    })()`);
    assert.deepEqual(views,{mass:"1 350 кг",tableColor:"rgb(59, 98, 80)",buttonColor:"rgb(59, 98, 80)",style:"flex"});
    if (width <= 700) {
      const tableFits=await evaluate(`(() => {
        document.querySelector('[data-view-choice="table"]').click();
        const wrap=document.querySelector('.catalog-table-wrap');
        const row=[...wrap.querySelectorAll('tbody tr')].find(el=>!el.hidden);
        const wr=wrap.getBoundingClientRect();
        const fits=wrap.scrollWidth<=wrap.clientWidth+1 && [...row.children].every(el=> {
          const r=el.getBoundingClientRect(); return r.left>=wr.left-1 && r.right<=wr.right+1;
        });
        document.querySelector('[data-view-choice="cards"]').click();
        return fits;
      })()`);
      assert(tableFits,'Таблица не помещается в мобильный экран');
      if (width === 390) {
        await evaluate(`(() => {
          document.querySelector('[data-view-choice="table"]').click();
          document.querySelector('.catalog-table-wrap').scrollIntoView({block:'start'});
        })()`);
        await screenshot('390-table-mobile.png');
        await evaluate('document.querySelector(\'[data-view-choice="cards"]\').click()');
      }

    }

    const tableVariant = await evaluate(`(() => {
      const row=document.querySelector('.catalog-table [data-catalog-product="s60-30"]');
      row.querySelector('[data-variant="tu"]').click();
      const card=document.querySelector('.catalog-cards [data-catalog-product="s60-30"]');
      const result={table:row.querySelector('.catalog-price').textContent.replace(/\\s/g,''),
        card:card.querySelector('.product-card__price').textContent.replace(/\\s/g,''),
        pressed:card.querySelector('[data-variant="tu"]').getAttribute('aria-pressed')};
      row.querySelector('[data-variant="gost"]').click(); return result;
    })()`);
    assert.deepEqual(tableVariant,{table:'10350₽',card:'10350₽/шт.',pressed:'true'});


    const variantPrice = await evaluate(`(() => {
      const card=document.querySelector('[data-catalog-view="cards"] [data-catalog-product="s60-30"]');
      card.querySelectorAll('.preview-choice button')[1].click();
      return {price:card.querySelector('.product-card__price').textContent.replace(/\\s/g,''), pressed:card.querySelectorAll('.preview-choice button')[1].getAttribute('aria-pressed')};
    })()`);
    assert.deepEqual(variantPrice, {price:'10350₽/шт.',pressed:'true'});
    await click('[data-catalog-view="cards"] [data-catalog-product="s60-30"] .product-card__link', 'product-s60-30.html?variant=tu');
    assert.equal(await evaluate('document.querySelector("#product-total").textContent.replace(/\\s/g, "")'), '10350₽');
    const detailSwitch = await evaluate(`(() => {
      const panel=document.querySelector('.detail-variant');
      const tuPressed=panel.querySelector('[data-variant="tu"]').getAttribute('aria-pressed');
      panel.querySelector('[data-variant="gost"]').click();
      const gost=document.querySelector('#product-total').textContent.replace(/\\s/g,'');
      panel.querySelector('[data-variant="tu"]').click();
      return {tuPressed,gost,tu:document.querySelector('#product-total').textContent.replace(/\\s/g,'')};
    })()`);
    assert.deepEqual(detailSwitch,{tuPressed:'true',gost:'11500₽',tu:'10350₽'});

    await click('[data-product-request]', 'contacts.html?product=s60-30&quantity=1&variant=tu#request');
    await evaluate('document.querySelector("#request-preview").requestSubmit()');
    assert((await evaluate('document.querySelector("#request-result").textContent')).includes('С60.30 (ТУ)'));
    await openPage("index.html");
    if (width <= 1020) {
      const opened = await evaluate(`(() => {
        const button = document.querySelector(".menu-toggle");
        button.click();
        return button.getAttribute("aria-expanded") === "true" &&
          getComputedStyle(document.querySelector("#main-menu")).display !== "none";
      })()`);
      assert(opened, "Мобильное меню не открылось");
      const popup=await evaluate(`(() => {
        const nav=document.querySelector('#main-menu'); const r=nav.getBoundingClientRect(); const style=getComputedStyle(nav);
        return {left:r.left,right:r.right,width:r.width,position:style.position,color:style.backgroundColor,header:document.querySelector('header').getBoundingClientRect().height};
      })()`);
      assert(popup.left>=0 && popup.right<=width && popup.width < width-10, 'Меню выходит за экран или занимает всю ширину');
      assert.equal(popup.position, 'absolute');
      assert(popup.color.startsWith('rgba('), 'Меню не полупрозрачное');
      const dismissed=await evaluate(`(() => {
        document.querySelector('main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
        return document.querySelector('.menu-toggle').getAttribute('aria-expanded')==='false';
      })()`);
      assert(dismissed, 'Меню не закрывается при нажатии вне него');
      await evaluate('document.querySelector(".menu-toggle").click()');

      if (width === 390) await screenshot("390-menu.png");
      const closed = await evaluate(`(() => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        return getComputedStyle(document.querySelector("#main-menu")).display === "none" &&
          document.activeElement === document.querySelector(".menu-toggle");
      })()`);
      assert(closed, "Клавиша Escape не закрыла меню");
      await evaluate('document.querySelector(".menu-toggle").click()');
      await click('#main-menu a[href="catalog.html"]', "catalog.html");
    } else {
      await click('.hero__actions a[href="catalog.html"]', "catalog.html");
    }
    const filterResult = await evaluate(`(() => {
      const search = document.querySelector("#catalog-search");
      search.value = "С 90.35";
      search.dispatchEvent(new Event("input"));
      const count = document.querySelector("#catalog-count").textContent;
      const visible = [...document.querySelectorAll(".catalog-table tbody tr")].filter(row => !row.hidden).map(row => row.dataset.mark);
      return { count, visible };
    })()`);
    assert.equal(filterResult.count, "Найдено: 1");
    assert.deepEqual(filterResult.visible, ["С90.35"]);
    const emptyResult = await evaluate(`(() => {
      const section = document.querySelector("#catalog-section");
      section.value = "300";
      section.dispatchEvent(new Event("change"));
      return document.querySelector("#catalog-empty").hidden === false;
    })()`);
    assert(emptyResult, "Не показано пустое состояние");
    const resetResult = await evaluate(`(() => {
      document.querySelector("#catalog-reset").click();
      const sort = document.querySelector("#catalog-sort");
      sort.value = "price-desc";
      sort.dispatchEvent(new Event("change"));
      document.querySelector('[data-view-choice="table"]').click();
      return [...document.querySelectorAll(".catalog-table tbody tr")].filter(row => !row.hidden).map(row => row.dataset.mark);
    })()`);
    assert.deepEqual(resetResult, ["С90.35", "С100.30", "2П30.18.30", "С80.30", "ЛК-300", "С60.30", "ФБС 24.4.6", "Грядка бетонная ГБ1", "Грядка бетонная ГБ2", "КС 10.9"]);
    await click('.catalog-table a.catalog-mark[href="product-s90-35.html"]', "product-s90-35.html");
    const quantity = await evaluate(`(() => {
      document.querySelector('[data-quantity-step="1"]').click();
      return { value: document.querySelector("#product-quantity").value,
        total: document.querySelector("#product-total").textContent.replace(/\\s/g, "") };
    })()`);
    assert.deepEqual(quantity, {value: "2", total: "47600₽"});
    await click('[data-product-request]', "contacts.html?product=s90-35&quantity=2&variant=gost#request");
    const requestData = await evaluate(`(() => {
      document.querySelector("#request-preview").requestSubmit();
      return { product: document.querySelector("#request-product").value,
        quantity: document.querySelector("#request-quantity").value,
        result: document.querySelector("#request-result").textContent };
    })()`);
    const multipleRequest = await evaluate(`(() => {
      document.querySelector('#add-product').click();
      const entries = document.querySelectorAll('.product-line');
      entries[1].querySelector('.request-product').value = 's60-30';
      entries[1].querySelector('.request-quantity').value = '3';
      document.querySelector('[name=services][value=delivery]').checked = true;
      document.querySelector('[name=services][value=unloading]').checked = true;
      const type = document.querySelector('[name=customerType][value=business]'); type.checked = true; type.dispatchEvent(new Event('change'));
      document.querySelector('#request-preview').requestSubmit();
      return { count:entries.length, text:document.querySelector('#request-result').textContent,
        label:document.querySelector('#customer-label').textContent, file:!!document.querySelector('#request-file') };
    })()`);
    assert.equal(multipleRequest.count, 2);
    assert(multipleRequest.text.includes('С60.30, 3 шт.'));
    assert(multipleRequest.text.includes('Доставка') && multipleRequest.text.includes('Разгрузка'));
    assert.equal(multipleRequest.label, 'Наименование юридического лица');
    assert(multipleRequest.file);
    assert.equal(requestData.product, "s90-35");
    assert.equal(requestData.quantity, "2");
    assert(requestData.result.includes("С90.35 (ГОСТ), 2 шт."));
    if (width === 1440 || width === 390) await screenshot(`${width}-request.png`);
    await click('.header .brand', "index.html");
    await evaluate(`(() => {
      document.querySelector("#hero-search-input").value = "C80.30";
      document.querySelector(".hero-search").requestSubmit();
    })()`);
    await waitForPage("catalog.html?q=C80.30");
    await openPage("index.html");
    await evaluate(`(() => {
      document.querySelector("#hero-search-input").value = "свия";
      document.querySelector(".hero-search").requestSubmit();
    })()`);
    await waitForPage("catalog.html?q=%D1%81%D0%B2%D0%B8%D1%8F");
    assert.equal(await evaluate('document.querySelector("#catalog-count").textContent'), "Найдено: 4");
    await openPage("index.html");
    await evaluate(`(() => {
      document.querySelector("#hero-search-input").value = "C80.30";
      document.querySelector(".hero-search").requestSubmit();
    })()`);
    await waitForPage("catalog.html?q=C80.30");
    assert.equal(await evaluate('document.querySelector("#catalog-count").textContent'), "Найдено: 1");
    await click('[data-category-choice="blocks"]', "catalog.html?category=blocks");
    assert.equal(await evaluate('document.querySelector("#catalog-count").textContent'), "Найдено: 1");
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".catalog-table tbody tr")].filter(row => !row.hidden).map(row => row.dataset.mark)'), ["ФБС 24.4.6"]);
    await click('[data-catalog-view]:not([hidden]) a[href="product-fbs-24-4-6.html"]', "product-fbs-24-4-6.html");
    await click('.header .brand', "index.html");
    await click('.hero__actions a[href="calculator.html"]', "calculator.html");
    assert.equal(await evaluate('document.querySelector("#calc-result").textContent'), "12");
    const calculated = await evaluate(`(() => {
      const soil = document.querySelector("#calc-soil");
      soil.value = "clay";
      soil.dispatchEvent(new Event("input", { bubbles: true }));
      const clay = document.querySelector("#calc-result").textContent;
      const length = document.querySelector("#calc-length");
      length.value = "6";
      length.dispatchEvent(new Event("input", { bubbles: true }));
      const longer = document.querySelector("#calc-result").textContent;
      document.querySelector("#calc-shape").value = "round";
      document.querySelector("#calc-shape").dispatchEvent(new Event("input", { bubbles: true }));
      const label = document.querySelector("#calc-size-label").textContent;
      soil.value = "unknown";
      soil.dispatchEvent(new Event("input", { bubbles: true }));
      return { clay, longer, label, unknown: document.querySelector("#calc-result").textContent };
    })()`);
    assert.deepEqual(calculated, { clay: "15", longer: "8", label: "Диаметр сваи, мм", unknown: "—" });
    await evaluate('document.querySelector("#pile-calculator").reset()');
    assert.equal(await evaluate('document.querySelector("#calc-result").textContent'), "12");
    const calculationLink = await evaluate('document.querySelector("#calc-request").href');
    await click('#calc-request', calculationLink);
    assert(await evaluate(`document.querySelector('[name=services][value=installation]').checked`));
    assert.equal(await evaluate('document.querySelector("#request-quantity").value'), "12");
    assert((await evaluate('document.querySelector("#request-comment").value')).includes("Условное количество: 12 шт."));
    await openPage("services.html");
    await click('a[href="contacts.html?service=dismantling#request"]', "contacts.html?service=dismantling#request");
    assert(await evaluate(`document.querySelector('[name=services][value=dismantling]').checked`));
    console.log(`${width}×${height}: проверены ${pages.length} страниц, меню, категории каталога, поиск, фильтры, расчёт количества свай и запрос услуг.`);
  }
} finally {
  chrome.kill();
  console.log("Временный профиль Chrome:", profile);
}
