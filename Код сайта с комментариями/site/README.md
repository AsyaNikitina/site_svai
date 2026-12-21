# ГарантСваи — текущая демонстрационная версия

## Как посмотреть сайт

1. Откройте папку `site`.
2. Дважды нажмите на [index.html](index.html), чтобы открыть главную страницу в браузере.
3. Используйте меню, ссылки каталога и кнопки на страницах.

Сайт открывается локально. Установка программ, подключение к интернету и запуск сервера для просмотра не требуются. При копировании сайта на другой компьютер необходимо сохранить содержимое всей папки `site`.

## Что представлено на согласование

- Главная и каталог из шести разделов ЖБИ (сваи, фундаментные блоки, дорожные плиты, кольца и колодцы, лотки, бетонные грядки), десять карточек изделий, табличный прайс, поиск, фильтры и сортировка.
- Калькулятор демонстрационного количества свай по площади, строению, грунту, длине и диаметру или стороне сечения. На странице видны условные параметры и формула.
- Раздел услуг — доставка, разгрузка, установка и демонтаж свай, другие работы. Выбранная услуга передаётся в форму запроса.
- Страницы о производстве, сертификатах и документах, контактах, доставке и оплате.
- Выбор количества в карточке с пересчётом демонстрационной стоимости и переходом к локальному предпросмотру запроса.
- Единый индустриальный стиль: графит `#25282b`, жёлтый `#f0c642`, бетонный `#e6e4e0`, зелёный `#3b6250`.
- Временный геометрический логотип, системные шрифты без загрузки из интернета, адаптивные карточки, таблицы и мобильное меню.
- Демонстрационные цены и характеристики из ТЗ. Реальный адрес, телефон, почта, фотографии, технологические характеристики и документы уточняются.

Собственникам предстоит оценить внешний вид, тексты, изображения, меню, карточки и структуру. Функциональность магазина предусмотрена во второй части проекта.

## Файлы

| Файл или папка | Назначение |
|---|---|
| `index.html` | Главная страница |
| `catalog.html` | Каталог |
| `product-*.html` | Десять подробных карточек продукции |
| `calculator.html` | Демонстрационный калькулятор количества свай |
| `services.html` | Перечень услуг и переход к запросу расчёта |
| `production.html` | О производстве |
| `documents.html` | Сертификаты и документы |
| `contacts.html` | Контакты |
| `assets/site.css` | Общая палитра, типографика, оформление и адаптивность |
| `delivery.html` | Информационная страница о доставке и оплате |
| `assets/site.js` | Меню, фильтры, сортировка и стоимость выбранной позиции |
| `assets/pile-calculator.js` | Условная модель количества свай и интерфейс калькулятора |
| `assets/catalog-prices.js` | Примерные цены ГОСТ и ТУ |
| `assets/company.js` | Общие примерные контакты |
| `assets/catalog-cards.js`, `assets/catalog-select.js` | Варианты цен и зелёные списки фильтров |
| `assets/request-form.js`, `assets/callback.js` | Демонстрационные формы без отправки |
| `assets/header-layout.css`, `assets/section-layout.css`, `assets/catalog-cards.css` | Дополнительные стили шапки, разделов и каталога |
| `assets/images/` | Фотографии-иллюстрации |

## Проверки

Из корневой папки проекта:

```sh
python3 tests/test_site.py
node --test tests/test_calculator.cjs
node tests/browser.mjs
```

Для последних двух команд требуется Node.js, для браузерного теста — Google Chrome. По умолчанию используется стандартный путь Chrome на macOS. При другом расположении можно задать переменную `CHROME_PATH`. Если нужна запись снимков экрана для проверки, задайте `SCREENSHOT_DIR` с путём к папке снимков. Автоматизация создаёт временный профиль браузера в системной временной папке.

Результаты обновлённой версии от 21 декабря 2026 года:

- Структура страниц, ссылки на другие страницы и файлы, наличие изображений, содержимое карточек и единые элементы прошли автоматические проверки.
- Все 18 страниц открыты в Chrome при размерах 1440 × 1000, 1024 × 768, 768 × 1024, 430 × 932, 390 × 844, 375 × 812, 360 × 800 и 320 × 720. Проверены загрузка изображений, отсутствие горизонтального переполнения, открытие и закрытие мобильного меню и переходы от главной к каталогу, товару, контактам и обратно.
- Проверены поиск с главной и внутри каталога, фильтр и пустой результат, сброс, переключение на таблицу, сортировка, пересчёт количества и передача данных для локального предпросмотра заявки.
- Проверены переходы к категориям ЖБИ и новым карточкам, расчёт количества свай и изменение входных параметров, сброс, отказ от числового результата для неизвестного грунта, перенос результата в демонстрационную форму и выбор услуг.
- Выборочные страницы визуально проверены на компьютерном и мобильном разрешениях; полная проверка доступности и контраста всех состояний не заявляется.
- Владелец присылал снимки с iPhone до последних мобильных исправлений. Полноценная повторная проверка текущей версии на реальных iPhone, Android и в Safari остаётся открытой.

Браузерный тест использует [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/).

## Референсы

- Функциональный — [каталог свай gbi78.ru](https://gbi78.ru/svai-zhelezobetonnyie/). По референсу добавлены табличный прайс, поиск, фильтры, действия рядом с товаром и выбор количества.
- Визуальный — [pkgbk.ru](https://pkgbk.ru/). По референсу обновлены монохромные производственные изображения, шапка и навигация, центрированная композиция главной и сочетание светлых и графитовых блоков.

Предпросмотр запроса работает локально и показывает выбранную марку, количество и получение. Данные формы не отправляются и не сохраняются.

## Методика демонстрационного калькулятора

По согласованию с владельцем используется условная модель, так как утверждённой методики пока нет. Пример на странице — 60 м², каркасный дом, песок, длина 3 м, сторона сечения 200 мм. Модель показывает 12 свай. Это результат условной формулы для демонстрации работы интерфейса. Для расчёта фундамента необходимы утверждённая методика, инженерно-геологические данные, фактические нагрузки и проверка проектировщиком. Исходные данные для реального проектирования обозначены в [СП 24.13330.2021 «Свайные фундаменты»](https://base.garant.ru/403696078/).

Подробная формула и демонстрационные коэффициенты раскрываются на странице [калькулятора](calculator.html). Вид строения, типы грунта и ограничения ввода в модели условные. Техническое задание фиксирует необходимость согласования будущего рабочего алгоритма со специалистом.

## Демонстрационные изображения

Фотографии созданы встроенным инструментом ImageGen как иллюстрации общего вида железобетонных изделий, площадки, цеха и установки свай. Они не являются фотографиями фактического производства компании. Файлы подготовлены для локального сайта в формате JPG.

| Файл | Иллюстрация |
|---|---|
| [yard.jpg](assets/images/yard.jpg) | Площадка хранения свай для блока о производстве |
| [production.jpg](assets/images/production.jpg) | Производственный цех для главного экрана и страницы о производстве |
| [piles-300.jpg](assets/images/piles-300.jpg) | Сваи условного сечения 300 × 300 мм |
| [piles-350.jpg](assets/images/piles-350.jpg) | Сваи условного сечения 350 × 350 мм |
| [blocks.jpg](assets/images/blocks.jpg) | Фундаментные блоки |
| [slabs.jpg](assets/images/slabs.jpg) | Дорожные плиты |
| [rings.jpg](assets/images/rings.jpg) | Колодезные кольца |
| [trays.jpg](assets/images/trays.jpg) | Лотки и плиты |
| [installation.jpg](assets/images/installation.jpg) | Иллюстрация установки сваи на объекте |

При получении фактических фотографий следует обновить изображения и их описания в карточках и на страницах.

<details>
<summary>Запросы, использованные для генерации</summary>

**yard.jpg**

Use case: ads-marketing. Asset type: full width desktop website hero, widescreen landscape 16:9. Photorealistic corporate industrial photography of a Russian precast concrete foundation pile storage yard near a large factory: many long straight solid square-section reinforced concrete piles neatly stacked on timber spacer bars, realistic square end faces and lifting loops, perspective rows leading into the background, subtle overhead gantry crane and workshop in background. Overcast northern daylight, graphite and cool concrete greys with subdued orange industrial machinery detail, professional editorial photography, clean lighting and crisp material texture. Composition: visual focal point and recognizable stacks primarily on right 60%, left third dark uncluttered yard shadow suited to light typography overlay, no text, no branding, no people posed, no watermark. Actual concrete piles, not hollow pipes or cylindrical columns.

**production.jpg**

Use case: photorealistic-natural. Asset type: industrial website photograph for section about production. Widescreen landscape, realistic modern precast concrete products workshop interior; rows of long steel molds for solid square-section reinforced concrete foundation piles, workers in safety vests and helmets at a distance, gantry crane in large high-ceiling industrial hall, concrete and metal texture, diffuse daylight through high windows. Documentary-style photo, professional neutral concrete-grey palette with touches of safety orange and deep green. No text, no logo, no brand, no watermark. Clearly a generic illustrative manufacturing facility.

**piles-300.jpg**

Use case: product-mockup. Asset type: product photograph for web catalogue of precast concrete foundation piles. Landscape horizontal 4:3 close view of a neat group of 3 or 4 long straight solid square-cross-section 300 by 300 mm reinforced precast concrete foundation piles lying on wood spacers in an outdoor factory yard, viewed in three-quarter angle with square cross sections clear in foreground, a few modest metal lifting loops along top sides, realistic smooth rugged light gray concrete. Balanced composition, muted gray backdrop, soft natural daylight, clean editorial product photography. No text, no markings, no watermark, no graphic overlays; no hollow pipes, no cylinders.

**piles-350.jpg**

Use case: product-mockup. Asset type: product photograph for web catalogue showing heavy precast concrete foundation piles. Landscape horizontal 4:3, photorealistic group of long solid straight square-section 350 by 350 mm reinforced concrete foundation piles on a concrete industrial yard, view from low diagonal close angle with broad heavy square cross sections prominent and rows running toward right rear, light concrete surface and practical steel lifting loops, dark graphite and neutral gray background, natural overcast daylight. No branding, markings, text or watermark. Distinct perspective from typical factory wide photo; solid square beams, no cylinders, no hollow pipes.

**blocks.jpg**

Use case: product-mockup. Asset type: website catalogue photograph, landscape 4:3. A small neat stack of solid rectangular precast concrete foundation blocks (Russian FBS type), with slightly recessed ends and discreet steel lifting loops, resting on a flat concrete surface in a tidy outdoor industrial storage yard. Close three-quarter product composition, realistic weathered light grey concrete surface, natural overcast daylight, crisp editorial industrial photography. No text, no logos, no watermark. Photorealistic generic illustrative product.

**slabs.jpg**

Use case: product-mockup. Asset type: landscape 4:3 web catalogue photograph. Neatly stacked broad rectangular reinforced concrete road slabs, solid flat large rectangular plates with realistic rough edges, lifting recesses, wood spacers between slabs in tidy precast concrete yard, close low diagonal angle, industrial natural daylight, graphite and gray tones, photorealistic editorial product photography, no branding, no text, no watermark.

**rings.jpg**

Use case: product-mockup. Asset type: landscape 4:3 web catalogue photograph. Several sturdy cylindrical reinforced concrete well rings standing upright on an industrial precast concrete yard, open circular tops and hollow interiors visible, realistic rough light gray concrete texture, one ring partly behind another, natural diffuse daylight, industrial product editorial photography, no brand, no text, no watermark.

**trays.jpg**

Use case: product-mockup. Asset type: landscape 4:3 web catalogue photograph. Several prefabricated solid reinforced concrete U-shaped drainage channels and matching flat cover slabs arranged on wood spacers in a clean factory yard, clearly visible U-shaped open cross sections, realistic pale concrete material and natural overcast light, neutral industrial grey palette, editorial product photography. No logo, no text, no watermark.

**installation.jpg**

Use case: photorealistic-natural. Asset type: wide 16:9 landscape website section photograph. Realistic construction site in northwestern Russia, compact crawler-mounted pile-driving rig installing a tall square-section solid precast reinforced concrete foundation pile, other gray piles stacked beside work area, workers wearing safety helmets and bright orange high-visibility clothing at safe distance, overcast sky, professional industrial documentary photograph, graphite and concrete-gray palette with restrained warm orange. No branding, text or watermark, no implausible geometry.

</details>

## Разделы и бетонные грядки

На главной список изделий открывается наведением мыши или нажатием на раздел; Escape закрывает список. Товары, размеры и цены указаны в `index.html`, `catalog.html` и отдельных страницах `product-bed-3000-*.html`; при изменении обновляйте данные в каждом из этих мест. Изображение грядок — `assets/images/concrete-beds.jpg`. Основные цвета задаются в `assets/site.css`: `--orange: #f0c642` (жёлтый акцент) и `--green: #3b6250`; цвет названий в выпадающем списке указан в правилах `.catalogue-dropdown__title` и `.catalogue-dropdown__product-title`. Наличие грядок пока не подтверждено.

На странице каталога разделы расположены слева от карточек, на узком экране — в раскрывающемся блоке над ними; фильтры также можно раскрыть. По умолчанию открыты карточки; вид можно переключить на таблицу.

Цены вариантов ГОСТ и ТУ для каждого изделия задаются в `assets/catalog-prices.js`. Все эти цены и варианты пока условные. В таблице, карточках каталога и на странице изделия выбор варианта меняет цену и передаётся в предпросмотр заявки.

Форма запроса позволяет в демонстрационном режиме добавить несколько изделий и услуг, выбрать тип покупателя и файл. Форма ничего не отправляет и не сохраняет: используйте только тестовые данные и файлы.

Шапка закреплена при прокрутке. Контакты в ней указаны для примера, кнопка обратного звонка только показывает форму, мессенджеры не подключены. Поиск на главной поддерживает неполные названия и некоторые опечатки.

В каталоге доступны горизонтальная таблица и крупные вертикальные карточки; заголовок таблицы и выбранный переключатель выделены зелёным.

Контактные данные для шапки и страницы контактов задаются в `assets/company.js`. ГБ1 — 3 000 × 900 × 200 мм, ГБ2 — 3 000 × 700 × 200 мм.

Зелёные списки фильтров каталога реализованы в assets/catalog-select.js; без JavaScript остаются стандартные поля выбора. Для проверки доступны клавиши со стрелками, Enter и Escape.

На телефоне меню открывается справа и закрывается при нажатии вне него, прокрутке страницы или выборе пункта. Таблица каталога перестраивается под ширину экрана. Проверки на реальном iPhone и в Safari после изменений необходимо подтвердить отдельно.

На главной блок «Доставка и оплата» имеет тот же графитовый фон, что и соседний блок услуг.

Для просмотра с других устройств опубликована отдельная демонстрационная копия: https://garantsvai-demo-2026.dicedraven256.chatgpt.site. Она не связана с автоматическим обновлением из GitHub и обновляется отдельной публикацией.
