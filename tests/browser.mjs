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
  const url = pathToFileURL(join(site, name)).href;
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
    url: pathToFileURL(join(site, name)).href,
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
  assert.equal(layout.menuButtonVisible, width <= 820, `${name}: кнопка меню`);
  assert.equal(layout.menuVisible, width > 820, `${name}: исходное меню`);
}

try {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  ({ sessionId: session } = await send("Target.attachToTarget", { targetId, flatten: true }));
  await send("Page.enable", {}, session);
  const pages = readdirSync(site).filter(name => name.endsWith(".html")).sort();
  if (screenshotDir) mkdirSync(screenshotDir, { recursive: true });

  for (const [width, height] of [[1440, 1000], [768, 1024], [390, 844], [320, 720]]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: 1, mobile: width <= 820,
    }, session);
    for (const name of pages) {
      await openPage(name);
      await checkLayout(name, width);
      if (width === 1440 || width === 390) await screenshot(`${width}-${name.replace(".html", ".png")}`);
    }

    await openPage("index.html");
    if (width <= 820) {
      const opened = await evaluate(`(() => {
        const button = document.querySelector(".menu-toggle");
        button.click();
        return button.getAttribute("aria-expanded") === "true" &&
          getComputedStyle(document.querySelector("#main-menu")).display !== "none";
      })()`);
      assert(opened, "Мобильное меню не открылось");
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
    await click('.product-card__link[href="product-s90-35.html"]', "product-s90-35.html");
    await click('.detail__copy a[href="contacts.html"]', "contacts.html");
    await click('.header .brand', "index.html");
    console.log(`${width}×${height}: проверены ${pages.length} страниц, изображения, меню и переходы.`);
  }
} finally {
  chrome.kill();
  console.log("Временный профиль Chrome:", profile);
}
