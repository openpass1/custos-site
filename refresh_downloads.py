#!/usr/bin/env python3
"""Refresh the site's offline snapshot from the CUSTOS product release catalog."""

import argparse
import json
import os
import re
import sys
import tempfile
from http.client import HTTPException
from pathlib import Path
from urllib.parse import unquote
from urllib.request import urlopen


SOURCE = 'https://raw.githubusercontent.com/openpass1/custos/main/docs/download-catalog.json'
REPO = 'https://github.com/openpass1/custos'
DEFAULT_OUTPUT = Path(__file__).resolve().parent / 'content' / 'downloads.json'


def entries(parent, field, seen):
    items = parent[field]
    if not isinstance(items, list) or not items:
        raise ValueError(f'Expected a non-empty list of {field}')
    for item in items:
        key = item['id']
        if not re.fullmatch(r'[a-z0-9][a-z0-9.\-]*', key) or key in seen:
            raise ValueError(f'Invalid or repeated {field} ID: {key}')
        seen.add(key)
        for lang in ('ru', 'en'):
            label = item['label'][lang]
            if not isinstance(label, str) or not label.strip():
                raise ValueError(f'Missing {lang} label for {key}')
        yield item


def validate(catalog):
    if type(catalog['schemaVersion']) is not int or catalog['schemaVersion'] != 1:
        raise ValueError('Unsupported download catalog schema')
    if catalog['releasesUrl'] != f'{REPO}/releases':
        raise ValueError('Unexpected release repository')
    anchors, file_ids = set(), set()
    for group in entries(catalog, 'groups', anchors):
        for variant in entries(group, 'variants', anchors):
            tag, version = variant['tag'], variant['version']
            if not re.fullmatch(r'\d+\.\d+\.\d+', version) or tag not in {
                f'client-v{version}', f'client-legacy-v{version}', f'server-v{version}',
            }:
                raise ValueError(f'Invalid stable release for {variant["id"]}')
            base = f'{REPO}/releases/download/{tag}/'
            if (variant['releaseUrl'] != f'{REPO}/releases/tag/{tag}' or
                    variant['checksumsUrl'] != base + 'SHA256SUMS.txt'):
                raise ValueError(f'Unexpected release or checksum link for {tag}')
            for lang in ('ru', 'en'):
                guide = variant['guides'][lang]
                if not isinstance(guide, str) or not guide.startswith(f'{REPO}/blob/{tag}/'):
                    raise ValueError(f'Invalid {lang} installation guide for {tag}')
            if variant['guideUrl'] != variant['guides']['en'] or not variant['publishedAt']:
                raise ValueError(f'Incomplete release metadata for {tag}')
            for package in entries(variant, 'files', file_ids):
                name = package['name']
                if (not isinstance(name, str) or not name or Path(name).name != name or
                        unquote(package['url']) != base + name):
                    raise ValueError(f'Unexpected package URL for {name}')
                if (not re.fullmatch(r'[0-9a-f]{64}', package['sha256']) or
                        type(package['size']) is not int or package['size'] <= 0):
                    raise ValueError(f'Invalid checksum or size for {name}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-file', type=Path, help='read a local copy of the product catalog')
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT, help='catalog file (default: content/downloads.json)')
    parser.add_argument('--check', action='store_true', help='check the existing snapshot without writing it')
    args = parser.parse_args()
    try:
        if args.source_file is None:
            with urlopen(SOURCE, timeout=30) as response:
                data = response.read()
        else:
            data = args.source_file.read_bytes()
        validate(json.loads(data.decode('utf-8')))
        if args.output.exists() and args.output.read_bytes() == data:
            print(f'Catalog is current: {args.output}')
            return 0
        if args.check:
            print(f'Catalog requires a refresh: {args.output}', file=sys.stderr)
            return 1
        args.output.parent.mkdir(exist_ok=True, parents=True)
        with tempfile.NamedTemporaryFile(dir=args.output.parent, delete=False) as temp:
            try:
                temp.write(data)
                temp.close()
                os.chmod(temp.name, 0o644)
                os.replace(temp.name, args.output)
            finally:
                Path(temp.name).unlink(missing_ok=True)
        print(f'Updated {args.output}')
        return 0
    except (HTTPException, OSError, ValueError, KeyError, TypeError) as error:
        print(f'Could not refresh the download catalog: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
