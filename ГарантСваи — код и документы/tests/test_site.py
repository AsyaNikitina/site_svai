"""Проверки локальных HTML-страниц сайта."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import unittest


SITE = Path(__file__).resolve().parents[1] / "site"
PAGES = {
    "index.html", "catalog.html", "production.html", "documents.html",
    "contacts.html", "delivery.html", "product-s60-30.html", "product-s80-30.html",
    "product-s100-30.html", "product-s90-35.html",
    "calculator.html", "services.html", "product-fbs-24-4-6.html",
    "product-2p30-18-30.html", "product-ks10-9.html", "product-lk-300.html",
    "product-bed-3000-900.html", "product-bed-3000-700.html",
}
PRODUCTS = {
    "product-s60-30.html": ("С60.30", "11 500", "6 000", "300 × 300"),
    "product-s80-30.html": ("С80.30", "15 200", "8 000", "300 × 300"),
    "product-s100-30.html": ("С100.30", "19 000", "10 000", "300 × 300"),
    "product-s90-35.html": ("С90.35", "23 800", "9 000", "350 × 350"),
}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.source = path.read_text(encoding="utf-8")
        self.ids = []
        self.links = []
        self.assets = []
        self.images = []
        self.headings = 0
        self.feed(self.source)

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if attrs.get("id"):
            self.ids.append(attrs["id"])
        if tag == "a":
            self.links.append(attrs.get("href"))
        if tag in ("img", "script"):
            self.assets.append(attrs.get("src"))
        if tag == "img":
            self.images.append(attrs)
        if tag == "link":
            self.assets.append(attrs.get("href"))
        if tag == "h1":
            self.headings += 1


class SiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {path.name: Page(path) for path in SITE.glob("*.html")}

    def test_required_pages_and_common_elements(self):
        self.assertEqual(PAGES, set(self.pages))
        for name, page in self.pages.items():
            with self.subTest(page=name):
                self.assertEqual(page.headings, 1)
                self.assertEqual(len(page.ids), len(set(page.ids)))
                self.assertIn("main-menu", page.ids)
                self.assertIn("main-content", page.ids)
                self.assertIn("Демонстрационные материалы для согласования", page.source)
                self.assertIn("assets/site.css", page.assets)
                self.assertIn("assets/site.js", page.assets)
                self.assertIn('aria-controls="main-menu"', page.source)
                self.assertIn("calculator.html", page.links)
                self.assertIn("services.html", page.links)

    def test_internal_links_and_assets(self):
        for name, page in self.pages.items():
            for href in page.links + page.assets:
                with self.subTest(page=name, href=href):
                    self.assertTrue(href)
                    url = urlsplit(href)
                    self.assertFalse(url.scheme or url.netloc)
                    target = SITE / unquote(url.path) if url.path else page.path
                    self.assertTrue(target.is_file(), target)
                    if url.fragment:
                        self.assertIn(unquote(url.fragment), self.pages[target.name].ids)
            for image in page.images:
                self.assertTrue(image.get("alt"), f"Нет alt у {image.get('src')}")

    def test_catalogue_and_product_details(self):
        for name, values in PRODUCTS.items():
            mark, price, length, section = values
            with self.subTest(product=name):
                self.assertIn(name, self.pages["catalog.html"].links)
                for text in (mark, price, section):
                    self.assertIn(text, self.pages["catalog.html"].source)
            product = self.pages[name]
            for text in (mark, price, length, section):
                self.assertIn(text, product.source)
            self.assertTrue(any(urlsplit(link).path == "contacts.html" for link in product.links))
            self.assertIn("catalog.html", product.links)
            self.assertIn("delivery.html", product.links)

    def test_bed_products(self):
        for width in (900, 700):
            with self.subTest(width=width):
                name = f"product-bed-3000-{width}.html"
                product = self.pages[name]
                self.assertIn("Грядка бетонная ГБ1" if width == 900 else "Грядка бетонная ГБ2", product.source)
                for text in (f"3 000 × {width} × 200 мм", "5 000 ₽", "60 мм", "8 мм", "Наличие уточняется"):
                    self.assertIn(text, product.source)
                self.assertIn(name, self.pages["catalog.html"].links)
                self.assertIn(name, self.pages["index.html"].links)

    def test_catalogue_filter_controls_and_request(self):
        catalog = self.pages["catalog.html"]
        self.assertNotIn(chr(92) + "n", catalog.source)
        for element in ("catalog-search", "catalog-length", "catalog-section", "catalog-stock", "catalog-sort", "catalog-reset", "catalog-count"):
            self.assertIn(element, catalog.ids)
        self.assertIn("request-preview", self.pages["contacts.html"].ids)
        self.assertIn("request-result", self.pages["contacts.html"].ids)

    def test_catalogue_categories_and_additional_products(self):
        for category, product in (
            ("piles", "product-s60-30.html"), ("blocks", "product-fbs-24-4-6.html"),
            ("slabs", "product-2p30-18-30.html"), ("rings", "product-ks10-9.html"),
            ("trays", "product-lk-300.html"), ("beds", "product-bed-3000-900.html"),
        ):
            with self.subTest(category=category):
                link = f"catalog.html?category={category}"
                if category != "trays":
                    self.assertIn(link, self.pages["index.html"].links)
                self.assertIn(link, self.pages["catalog.html"].links)
                self.assertIn(product, self.pages["catalog.html"].links)
                self.assertTrue(any(urlsplit(url).path == "contacts.html" for url in self.pages[product].links))
        self.assertIn("assets/pile-calculator.js", self.pages["calculator.html"].assets)
        self.assertIn("calc-result", self.pages["calculator.html"].ids)
        for service in ("delivery", "unloading", "installation", "dismantling", "other"):
            self.assertIn(f"contacts.html?service={service}#request", self.pages["services.html"].links)


if __name__ == "__main__":
    unittest.main(verbosity=2)
