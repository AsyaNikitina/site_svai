# ГарантСваи — первая версия сайта

## Как посмотреть сайт

1. Откройте папку `site`.
2. Дважды нажмите на [index.html](index.html), чтобы открыть главную страницу в браузере.
3. Используйте меню, ссылки каталога и кнопки на страницах.

Сайт открывается локально. Установка программ, подключение к интернету и запуск сервера для просмотра не требуются. При копировании сайта на другой компьютер необходимо сохранить содержимое всей папки `site`.

## Что представлено на согласование

- Главная страница и каталог с четырьмя карточками свай С60.30, С80.30, С100.30 и С90.35, табличным прайсом, поиском, фильтрами и сортировкой.
- Страницы о производстве, сертификатах и документах, контактах, доставке и оплате.
- Выбор количества в карточке с пересчётом демонстрационной стоимости и переходом к локальному предпросмотру запроса.
- Единый индустриальный стиль: графит `#25282b`, оранжевый `#f58a28`, бетонный `#e6e4e0`, зелёный `#3b6250`.
- Временный геометрический логотип, системные шрифты без загрузки из интернета, адаптивные карточки, таблицы и мобильное меню.
- Демонстрационные цены и характеристики из ТЗ. Реальный адрес, телефон, почта, фотографии, технологические характеристики и документы уточняются.

Собственникам предстоит оценить внешний вид, тексты, изображения, меню, карточки и структуру. Функциональность магазина предусмотрена во второй части проекта.

## Файлы

| Файл или папка | Назначение |
|---|---|
| `index.html` | Главная страница |
| `catalog.html` | Каталог |
| `product-*.html` | Четыре подробные карточки продукции |
| `production.html` | О производстве |
| `documents.html` | Сертификаты и документы |
| `contacts.html` | Контакты |
| `assets/site.css` | Общая палитра, типографика, оформление и адаптивность |
| `delivery.html` | Информационная страница о доставке и оплате |
| `assets/site.js` | Мобильное меню, фильтры и сортировка, подсчёт стоимости выбранной позиции, предпросмотр запроса |
| `assets/images/` | Фотографии-иллюстрации |

## Проверки

Из корневой папки проекта:

```sh
python3 tests/test_site.py
node tests/browser.mjs
```

Для второй команды требуются Node.js и Google Chrome. По умолчанию используется стандартный путь Chrome на macOS. При другом расположении можно задать переменную `CHROME_PATH`. Если нужна запись снимков экрана для проверки, задайте `SCREENSHOT_DIR` с путём к папке снимков. Автоматизация создаёт временный профиль браузера в системной временной папке.

Результаты обновлённой версии от 21 декабря 2026 года:

- Структура страниц, ссылки на другие страницы и файлы, наличие изображений, содержимое карточек и единые элементы прошли автоматические проверки.
- Все 10 страниц открыты в Chrome при размерах 1440 × 1000, 768 × 1024, 390 × 844 и 320 × 720. Проверены загрузка изображений, отсутствие горизонтального переполнения, открытие и закрытие мобильного меню и переходы от главной к каталогу, товару, контактам и обратно.
- Проверены поиск из шапки и внутри каталога, фильтр и пустой результат, сброс, переключение на таблицу, сортировка, пересчёт количества и передача данных для локального предпросмотра заявки.
- Визуально проверены страницы на компьютерном и мобильном разрешениях. Контраст основных сочетаний текста и фона, в том числе оранжевых кнопок и зелёных блоков, составляет более 4,5:1.
- Проверки на физических устройствах iPhone и Android и в Safari предстоит выполнить перед окончательным утверждением.

Браузерный тест использует [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/).

## Референсы

- Функциональный — [каталог свай gbi78.ru](https://gbi78.ru/svai-zhelezobetonnyie/). По референсу добавлены табличный прайс, поиск, фильтры, действия рядом с товаром и выбор количества.
- Визуальный — [pkgbk.ru](https://pkgbk.ru/). По референсу обновлены монохромные производственные изображения, шапка и навигация, центрированная композиция главной и сочетание светлых и графитовых блоков.

Предпросмотр запроса работает локально и показывает выбранную марку, количество и получение. Данные формы не отправляются и не сохраняются.

## Демонстрационные изображения

Фотографии созданы встроенным инструментом ImageGen как иллюстрации общего вида железобетонных свай, площадки и цеха. Они не являются фотографиями фактического производства компании. Файлы подготовлены для локального сайта в формате JPG.

| Файл | Иллюстрация |
|---|---|
| [yard.jpg](assets/images/yard.jpg) | Площадка хранения свай для блока о производстве |
| [production.jpg](assets/images/production.jpg) | Производственный цех для главного экрана и страницы о производстве |
| [piles-300.jpg](assets/images/piles-300.jpg) | Сваи условного сечения 300 × 300 мм |
| [piles-350.jpg](assets/images/piles-350.jpg) | Сваи условного сечения 350 × 350 мм |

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

</details>
