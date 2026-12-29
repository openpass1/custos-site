import json
import unittest
from xml.etree import ElementTree as ET

from search_meta import metadata, public_base, sitemap


class Page:
    lang = "ru"
    route = ""

    def t(self, ru, en):
        return ru


class SearchMetadataTests(unittest.TestCase):
    base = "https://openpass1.github.io/custos-site"
    languages = ("ru", "en")

    def test_domain_and_pages_subdirectory(self):
        self.assertEqual(public_base(self.base + "/"), self.base)
        self.assertEqual(public_base("https://custos.frdm.uk/"), "https://custos.frdm.uk")
        for invalid in ("http://example.com", "//example.com", "https://", "https://key@host",
                        "https://host:99999", "https://host:bad", "https://host/../site",
                        "https://host/%2e%2e/site", "https://host/s\nite", "https://host?#",
                        "https://host?key=value", "https://host/page#section", "https://host/one//two"):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                public_base(invalid)

    def test_reciprocal_sitemap(self):
        urls = ET.fromstring(sitemap(self.base, self.languages, ("", "v2/home")))
        self.assertEqual(len(urls), 4)
        for url in urls:
            loc = url.findtext("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")
            suffix = "v2/home/" if loc.endswith("/v2/home/") else ""
            links = {a.get("hreflang"): a.get("href") for a in url.findall("{http://www.w3.org/1999/xhtml}link")}
            expected = {lang: f"{self.base}/{lang}/{suffix}" for lang in self.languages}
            self.assertIn(loc, expected.values())
            self.assertEqual(links, {**expected, "x-default": expected["ru"]})

    def render(self, page, title, trail=(), base=base):
        return metadata(page, base, title, "Описание", "home", self.languages, "https://github.com/openpass1/custos", trail)

    def test_homepage_facts_and_escaped_script(self):
        title = 'Данные </script><script>"&"'
        html = self.render(Page(), title)
        self.assertEqual(html.count("</script>"), 1)
        graph = json.loads(html.split('ld+json">')[1].split("</script>")[0])["@graph"]
        nodes = {item["@type"]: item for item in graph}
        self.assertEqual(nodes["WebPage"]["name"], title)
        product = nodes["SoftwareApplication"]
        self.assertEqual(product["downloadUrl"], self.base + "/ru/downloads/")
        self.assertFalse({"aggregateRating", "review", "softwareVersion"} & product.keys())

    def test_guide_has_navigation_without_inventing_a_second_product(self):
        guide = Page()
        guide.route = "v2/home"
        trail = [("", "CUSTOS"), ("v2", "2.0"), ("v2/home", "Дома")]
        html = self.render(guide, "Дома", trail)
        self.assertNotIn("SoftwareApplication", html)
        nodes = json.loads(html.split('ld+json">')[1].split("</script>")[0])["@graph"]
        items = next(n["itemListElement"] for n in nodes if n["@type"] == "BreadcrumbList")
        self.assertEqual([it["position"] for it in items], [1, 2, 3])
        self.assertEqual(items[-1]["item"], self.base + "/ru/v2/home/")

    def test_offline_never_advertises_public_urls(self):
        self.assertEqual(self.render(Page(), "CUSTOS", base=public_base("")), '<meta name="robots" content="noindex">')
