"""Validate generated pages, local links, fragment IDs, translations and assets."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

from build import GUIDES, LANGS, OUT, ROUTES
from handbook import GROUPS


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.ids = set()
        self.headings = 0
        self.lang = ""
        self.title = False

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'html':
            self.lang = values.get('lang')
        if tag == 'title':
            self.title = True
        if tag == 'h1':
            self.headings += 1
        if 'id' in values:
            assert values['id'] not in self.ids, f"Duplicate ID: {values['id']}"
            self.ids.add(values['id'])
        for key in ('href','src'):
            if key in values:
                self.refs.append(values[key])


def check(root=OUT):
    root = root.resolve()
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
    for lang in LANGS:
        for route in ROUTES:
            page = root / lang / route / 'index.html'
            p = parsed[page.resolve()]
            assert p.headings == 1 and p.lang == lang, page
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
    sitemap=root/'sitemap.xml'
    if sitemap.exists():
        urls=ElementTree.parse(sitemap).findall('{*}url')
        assert len(urls)==len(ROUTES)*len(LANGS)
    print(f'{len(parsed)} pages checked in {len(LANGS)} languages, {len(GUIDES)} guides per language.')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument("--directory", type=Path, default=OUT)
    check(parser.parse_args().directory)
