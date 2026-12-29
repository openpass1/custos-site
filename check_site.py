"""Validate generated pages, local links, fragment IDs, translations and assets."""
import argparse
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

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'data-lesson' in values:
            key = values['data-lesson']
            assert key not in self.lessons and values.get('data-start') and values.get('data-result'), key
            self.lessons.add(key)
        if tag == 'html':
            self.lang = values.get('lang')
        if tag == 'title':
            self.title = True
        if tag == 'link' and values.get('rel') == 'canonical':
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
    canonical_urls = set()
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
                canonical_urls.add(p.canonical)
                base = p.canonical.removesuffix(suffix)
                filename = p.cover.rsplit('/', 1)[-1]
                assert p.cover == f'{base}/assets/social/{filename}' and filename.endswith(f'-{lang}.png'), page
                with (root / 'assets/social' / filename).open('rb') as image:
                    header = image.read(24)
                    assert header.startswith(b'\x89PNG\r\n\x1a\n') and struct.unpack('>II', header[16:]) == (1200, 630), p.cover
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
        assert {url.findtext('{*}loc') for url in urls} == canonical_urls
    print(f'{len(parsed)} pages checked in {len(LANGS)} languages, {len(GUIDES)} guides and {len(lesson_keys)} lessons per language.')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument("--directory", type=Path, default=OUT)
    check(parser.parse_args().directory)
