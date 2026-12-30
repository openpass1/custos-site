import json
from pathlib import Path
import unittest

from build import Page, ROUTES


class PanelTourTests(unittest.TestCase):
    base = "https://openpass1.github.io/custos-site"
    route = "v2/panel"

    def test_links_keep_the_original_monitor_and_offer_the_new_panel(self):
        self.assertIn(self.route, ROUTES)
        for lang in ("ru", "en"):
            for route in ("", "v2"):
                with self.subTest(lang=lang, route=route):
                    page = Page(lang, route)
                    html = page.render(self.base)
                    self.assertIn(f'href="{page.link(self.route)}"', html)
                    if not route:
                        self.assertIn(f"site-dashboard-{lang}.webp", html)
                        self.assertNotIn("panel-2-overview-", html)

    def test_development_build_is_not_listed_as_a_release(self):
        for lang in ("ru", "en"):
            with self.subTest(lang=lang):
                page = Page(lang, self.route)
                html = page.render(self.base)
                self.assertIn(page.t("В разработке", "In development"), html)
                self.assertIn(f'href="{page.link("downloads")}#monitor"', html)
                self.assertNotIn("/releases/tag/server-v2.0.2", html)
                self.assertIn(f'href="{page.link("v2/author")}"', html)
                self.assertIn(f'rel="canonical" href="{self.base}/{lang}/{self.route}/"', html)
                for other in ("ru", "en"):
                    self.assertIn(f'hreflang="{other}" href="{self.base}/{other}/{self.route}/"', html)
                graph = json.loads(html.split('ld+json">')[1].split('</script>')[0])["@graph"]
                items = {node["@type"]: node for node in graph}
                self.assertNotIn("SoftwareApplication", items)
                self.assertEqual(items["WebPage"]["image"], f"{self.base}/assets/social/panel-{lang}.png")
                self.assertEqual(items["BreadcrumbList"]["itemListElement"][-1]["item"],
                                 f"{self.base}/{lang}/{self.route}/")

    def test_localised_gallery_works_as_fragment_links_offline(self):
        for lang in ("ru", "en"):
            page = Page(lang, self.route, offline=True)
            html = page.render("")
            self.assertIn('<meta name="robots" content="noindex">', html)
            self.assertIn(f'href="{page.link("downloads")}#monitor"', html)
            self.assertIn(f'src="{page.assets}gallery.js"', html)
            for view in ("overview", "targets", "templates"):
                with self.subTest(lang=lang, view=view):
                    slug = f"panel-2-{view}"
                    filename = f"{slug}-{lang}.webp"
                    img = Path(__file__).parent / "assets" / filename
                    header = img.read_bytes()[:12]
                    self.assertEqual(header[:4] + header[8:], b"RIFFWEBP")
                    self.assertEqual(html.count(f'src="{page.assets}{filename}"'), 2)
                    for key in ("thumb", "view"):
                        self.assertIn(f'href="#{key}-{slug}"', html)
                        self.assertEqual(html.count(f'id="{key}-{slug}"'), 1)
