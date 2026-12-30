"""Validate generated pages, local links, fragment IDs, translations and assets."""
import argparse
import json
import struct
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
from xml.etree import ElementTree

from build import GUIDES, LAB_ROUTES, LANGS, OUT, ROUTES, TEMPLATES, check_public_files
from handbook import GROUPS
from template_catalog import load_catalog

from workspace import LEGACY, lessons


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.ids = set()
        self.lessons = set()
        self.headings = 0
        self.lang = ""
        self.title = False
        self.canonical = ''
        self.cover = ''
        self.downloads = []
        self.alternates = {}
        self.properties = {}
        self.graph = []
        self._json = None
        self._title = False
        self.name = ""

    def handle_data(self, data):
        if self._json is not None:
            self._json += data
        if self._title:
            self.name += data

    def handle_endtag(self, tag):
        if tag == 'script' and self._json is not None:
            assert not self.graph, 'Unexpected second structured data block'
            linked = json.loads(self._json)
            assert linked['@context'] == 'https://schema.org'
            self.graph = linked['@graph']
            self._json = None
        if tag == 'title':
            self._title = False

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'data-lesson' in values:
            key = values['data-lesson']
            assert key not in self.lessons and values.get('data-start') and values.get('data-result'), key
            self.lessons.add(key)
        if tag == 'html':
            self.lang = values.get('lang')
        if tag == 'title':
            assert not self.title
            self.title = self._title = True
        if tag == 'script' and values.get('type') == 'application/ld+json':
            self._json = ""
        if tag == 'link' and values.get('rel') == 'alternate':
            lang = values['hreflang']
            assert lang not in self.alternates
            self.alternates[lang] = values['href']
        if tag == 'meta' and 'content' in values:
            key = values.get('name') or values.get('property')
            if key:
                assert key not in self.properties, key
                self.properties[key] = values['content']
        if tag == 'link' and values.get('rel') == 'canonical':
            assert not self.canonical
            self.canonical = values['href']
        if tag == 'meta' and values.get('property') == 'og:image':
            self.cover = values['content']
        if tag == 'h1':
            self.headings += 1
        if tag == 'a' and 'download' in values:
            self.downloads.append(values['href'])
        if 'id' in values:
            assert values['id'] not in self.ids, f"Duplicate ID: {values['id']}"
            self.ids.add(values['id'])
        for key in ('href','src'):
            if key in values:
                self.refs.append(values[key])


def check_metadata(p, page, lang, route, base):
    assert p.properties['og:url'] == p.canonical and p.properties['twitter:image'] == p.cover, page
    assert p.properties['og:title'] == p.name and p.properties['og:description'] == p.properties['description'], page
    assert 'noindex' not in p.properties['robots'], page
    expected = {key: f'{base}/{key}/' + (route + '/' if route else '') for key in LANGS}
    assert p.alternates == {**expected, 'x-default': expected['ru']}, page
    graph = {node['@type']: node for node in p.graph}
    assert len(graph) == len(p.graph)
    site, current = graph['WebSite'], graph['WebPage']
    assert site['url'] == f'{base}/{lang}/' and site['inLanguage'] == lang
    assert current['isPartOf']['@id'] == site['@id']
    assert current['url'] == p.canonical and current['inLanguage'] == lang and current['image'] == p.cover, page
    assert current['description'] == p.properties['description'] and p.name == current['name'] + ' · CUSTOS', page
    assert ('SoftwareApplication' in graph) == (not route), page
    if not route:
        product = graph['SoftwareApplication']
        assert product['name'] == 'CUSTOS' and current['mainEntity']['@id'] == product['@id']
        assert product['downloadUrl'] == f'{base}/{lang}/downloads/'
        assert product['isAccessibleForFree'] and product['offers']['price'] == '0'
        assert not {'softwareVersion', 'aggregateRating', 'review'} & product.keys()
    if route and route not in LAB_ROUTES:
        trail = graph['BreadcrumbList']
        assert current['breadcrumb']['@id'] == trail['@id']
        crumbs = trail['itemListElement']
        assert crumbs[0]['item'] == site['url'] and crumbs[-1]['item'] == p.canonical
        for position, crumb in enumerate(crumbs, 1):
            assert crumb['position'] == position and crumb['name'] and crumb['item'].startswith(site['url'])
    return p.alternates


def check(root=OUT):
    root = root.resolve()
    check_public_files(root, output=True)
    parsed = {}
    assert len({g['slug'] for g in GUIDES}) == len(GUIDES), "Duplicate guide slug"
    for guide in GUIDES:
        assert guide['group'] in GROUPS, guide['slug']
        ids = [[s['id'] for s in guide[lang]['sections']] for lang in LANGS]
        assert ids[0] and all(translated == ids[0] for translated in ids), guide['slug']
        assert len(set(ids[0])) == len(ids[0]), guide['slug']
    for page in root.rglob('*.html'):
        parser = PageLinks()
        parser.feed(page.read_text(encoding="utf-8"))
        parsed[page.resolve()] = parser
        assert parser.title and parser.lang in LANGS, page
    expected_pages = {root / 'index.html'} | {
        root / lang / route / 'index.html' for lang in LANGS for route in ROUTES
    }
    assert parsed.keys() == expected_pages, sorted(set(parsed) ^ expected_pages)
    downloads = root / 'templates'
    assert not downloads.is_symlink()
    assert load_catalog(downloads) == TEMPLATES, "Unexpected template catalog or package bytes"
    for item in TEMPLATES:
        slug = item['slug']
        package = downloads / (slug + '.custos-template')
        assert not package.is_symlink() and package.read_bytes() == item['data'], slug
        for lang in LANGS:
            page = root / lang / 'templates' / slug / 'index.html'
            links = parsed[page].downloads
            assert links and all((page.parent / unquote(urlsplit(ref).path)).resolve() == package for ref in links), page
            text = page.read_text(encoding='utf-8')
            assert item['publisher'] in text and item['sha256'] in text, page
    sitemap = root / 'sitemap.xml'
    canonical_urls = {}
    public = parsed[root / 'ru/index.html'].canonical.removesuffix('/ru/') if sitemap.exists() else ''
    if public:
        assert public.startswith('https://')
        assert (root / 'robots.txt').read_text(encoding='utf-8').splitlines() == [
            "User-agent: *", "Allow: /", "Sitemap: " + public + "/sitemap.xml"]
    else:
        assert 'Disallow: /' in (root / 'robots.txt').read_text(encoding='utf-8')
    lesson_keys = set(lessons(lambda ru,en: ru))
    assert set(LEGACY.values()) <= lesson_keys
    for lang in LANGS:
        for route in ROUTES:
            page = root / lang / route / 'index.html'
            p = parsed[page.resolve()]
            assert p.headings == 1 and p.lang == lang, page
            if route in LAB_ROUTES:
                assert p.lessons == lesson_keys, page
            if sitemap.exists():
                suffix = '/' + page.parent.relative_to(root).as_posix() + '/'
                assert p.canonical.endswith(suffix), page
                base = p.canonical.removesuffix(suffix)
                assert base == public and p.canonical not in canonical_urls
                canonical_urls[p.canonical] = check_metadata(p, page, lang, route, base)
                filename = p.cover.rsplit('/', 1)[-1]
                assert p.cover == f'{base}/assets/social/{filename}' and filename.endswith(f'-{lang}.png'), page
                with (root / 'assets/social' / filename).open('rb') as image:
                    header = image.read(24)
                    assert header.startswith(b'\x89PNG\r\n\x1a\n') and struct.unpack('>II', header[16:]) == (1200, 630), p.cover
            else:
                assert not p.canonical and not p.graph and not p.alternates and p.properties['robots'] == 'noindex', page
    for page, data in parsed.items():
        for ref in data.refs:
            u = urlsplit(ref)
            if u.scheme or u.netloc:
                continue
            target = (page.parent / unquote(u.path)).resolve() if u.path else page
            if target.is_dir():
                target = target / 'index.html'
            assert target.is_relative_to(root) and target.is_file(), (page,ref)
            if u.fragment and target in parsed:
                assert unquote(u.fragment) in parsed[target].ids, (page,ref)
            query = parse_qs(u.query,keep_blank_values=True)
            if 'lesson' in query:
                assert target in parsed and len(query['lesson']) == 1, (page,ref)
                assert query['lesson'][0] in parsed[target].lessons, (page,ref)
    if sitemap.exists():
        urls=ElementTree.parse(sitemap).findall('{*}url')
        assert len(urls)==len(ROUTES)*len(LANGS)
        assert {url.findtext('{*}loc') for url in urls} == set(canonical_urls)
        for url in urls:
            pairs = url.findall('{http://www.w3.org/1999/xhtml}link')
            assert len(pairs) == len(LANGS) + 1 and all(link.get('rel') == 'alternate' for link in pairs)
            assert {link.get('hreflang'): link.get('href') for link in pairs} == canonical_urls[url.findtext('{*}loc')]
    print(f'{len(parsed)} pages checked in {len(LANGS)} languages, {len(GUIDES)} guides and {len(lesson_keys)} lessons per language.')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument("--directory", type=Path, default=OUT)
    check(parser.parse_args().directory)
