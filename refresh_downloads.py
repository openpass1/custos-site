#!/usr/bin/env python3
"""Refresh the site's offline snapshot from the CUSTOS product release catalog."""

import argparse
import json
import os
import re
import sys
import tempfile
from datetime import datetime
from http.client import HTTPException
from pathlib import Path
from urllib.request import Request, urlopen


SOURCE = 'https://raw.githubusercontent.com/openpass1/custos/main/docs/download-catalog.json'
BACKUP_SOURCE = 'https://api.github.com/repos/openpass1/custos/contents/docs/download-catalog.json?ref=main'
REPO = 'https://github.com/openpass1/custos'
DEFAULT_OUTPUT = Path(__file__).resolve().parent / 'content' / 'downloads.json'
MAX_BYTES = 1024 * 1024

# Product contract: openpass1/custos/tools/release_catalog.py. The release tag is
# also the version boundary for headless packages, whose names never change.
EDITIONS = {
    'windows-x64': ('windows', 'client', {'windows-x64-exe': 'CUSTOS-Setup-{v}.exe'}),
    'windows-legacy': ('windows', 'client-legacy', {'windows-legacy-exe': 'CUSTOS-Legacy-Setup-{v}.exe'}),
    'macos-universal': ('macos', 'client', {'macos-pkg': 'Custos-{v}.pkg'}),
    'linux-desktop': ('linux', 'client', {
        'linux-deb-x64': 'custos-desktop_{v}_amd64.deb',
        'linux-deb-arm64': 'custos-desktop_{v}_arm64.deb',
        'linux-rpm-x64': 'custos-desktop-{v}-1.x86_64.rpm',
        'linux-rpm-arm64': 'custos-desktop-{v}-1.aarch64.rpm',
    }),
    'linux-headless': ('linux', 'client', {
        'linux-headless-x64': 'custos-linux-x64.tar.gz',
        'linux-headless-arm64': 'custos-linux-arm64.tar.gz',
    }),
    # Control Panel 2.0 keeps the Monitor download IDs and filenames.
    'monitor-windows': ('monitor', 'server', {'monitor-windows-exe': 'CUSTOS-Monitor-Setup-{v}-x64.exe'}),
    'monitor-linux': ('monitor', 'server', {
        'monitor-linux-script': 'install.sh',
        'monitor-linux-zip': 'custos-server-{v}.zip',
    }),
}

# Literal paths from the product catalog, including language-specific anchors.
# A matching GitHub prefix alone does not bind an installation guide to a tag.
GUIDES = {
    'windows-x64': ('client/README.ru.md#windows', 'client/README.md#windows'),
    'windows-legacy': ('client/README.ru.md#версия-для-windows-7-и-81',
                       'client/README.md#edition-for-windows-7-and-81'),
    'macos-universal': ('client/README.ru.md#macos', 'client/README.md#macos'),
    'linux-desktop': ('client/linux/desktop/README.ru.md', 'client/linux/desktop/README.md'),
    'linux-headless': ('client/README.ru.md#custos-для-linux', 'client/README.md#custos-for-linux'),
    'monitor-windows': ('packaging/windows-monitor/README.md#установка', 'packaging/windows-monitor/README.md'),
    'monitor-linux': ('server/INSTALL.md', 'server/INSTALL.en.md'),
}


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


def version_key(version):
    if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version):
        raise ValueError('Invalid package version')
    return tuple(map(int, version.split('.')))


def check_package(package, patterns, base, version):
    key, name = package['id'], package['name']
    if (key not in patterns or name != patterns[key].format(v=version)
            or package['url'] != base + name):
        raise ValueError(f'Unexpected package name or URL for {key}')
    if (not re.fullmatch(r'[0-9a-f]{64}', package['sha256']) or
            type(package['size']) is not int or package['size'] <= 0):
        raise ValueError(f'Invalid checksum or size for {name}')
    if key.startswith('linux-') or key in ('windows-x64-exe', 'monitor-windows-exe'):
        architecture = 'arm64' if key.endswith('-arm64') else 'x64'
        for lang in ('ru', 'en'):
            label = package['label'][lang].lower()
            if re.findall(r'\b(?:x64|arm64|x86)\b', label) != [architecture]:
                raise ValueError(f'Wrong architecture label for {key}')
            if name.endswith(('.deb', '.rpm')) and not label.startswith(name.rsplit('.', 1)[1]):
                raise ValueError(f'Wrong installer label for {key}')


def check_channel(item, preview):
    channel = 'preview' if preview else 'stable'
    if (item.get('draft', False) is not False or item.get('prerelease', preview) is not preview
            or item.get('channel', channel) != channel):
        raise ValueError(f'Wrong release channel in {channel} catalog')


def check_groups(parent, preview_tag=None):
    anchors, file_ids, latest = set(), set(), {}
    preview = preview_tag is not None
    check_channel(parent, preview)
    for group in entries(parent, 'groups', anchors):
        check_channel(group, preview)
        for variant in entries(group, 'variants', anchors):
            check_channel(variant, preview)
            tag, version = variant['tag'], variant['version']
            number = version_key(version)
            edition = variant['id'].removesuffix('-' + version)
            if edition not in EDITIONS:
                raise ValueError(f'Unknown edition: {edition}')
            platform, product, patterns = EDITIONS[edition]
            if group['id'] != platform or tag != f'{product}-v{version}':
                raise ValueError(f'Invalid release for {edition}')
            if preview and tag != preview_tag:
                raise ValueError('Preview cannot mix releases')
            # The product catalog can split one Linux edition across versions,
            # but a package ID must occur only once, under its own release.
            if edition != variant['id'] and (edition not in latest or number >= latest[edition]):
                raise ValueError(f'Unexpected versioned row for {edition}')
            latest[edition] = number
            base = f'{REPO}/releases/download/{tag}/'
            if (variant['releaseUrl'] != f'{REPO}/releases/tag/{tag}' or
                    variant['checksumsUrl'] != base + 'SHA256SUMS.txt'):
                raise ValueError(f'Unexpected release or checksum link for {tag}')
            for lang, path in zip(('ru', 'en'), GUIDES[edition]):
                if variant['guides'][lang] != f'{REPO}/blob/{tag}/{path}':
                    raise ValueError(f'Invalid {lang} installation guide for {tag}')
            published = variant['publishedAt']
            if (variant['guideUrl'] != variant['guides']['en'] or not isinstance(published, str)
                    or not published.endswith('Z') or 'T' not in published):
                raise ValueError(f'Incomplete release metadata for {tag}')
            datetime.fromisoformat(published[:-1] + '+00:00')
            for package in entries(variant, 'files', file_ids):
                check_channel(package, preview)
                check_package(package, patterns, base, version)


def validate(catalog):
    if type(catalog['schemaVersion']) is not int or catalog['schemaVersion'] != 1:
        raise ValueError('Unsupported download catalog schema')
    if catalog['releasesUrl'] != f'{REPO}/releases':
        raise ValueError('Unexpected release repository')
    check_groups(catalog)
    # Schema 1 groups are stable only. An optional preview is a single explicit
    # published prerelease from the product catalog, never inferred from a tag.
    preview = catalog.get('preview')
    if preview is not None:
        if (not isinstance(preview, dict) or preview.get('draft') is not False
                or preview.get('prerelease') is not True
                or not re.fullmatch(r'client-v2\.[0-9]+\.[0-9]+', preview.get('tag', ''))):
            raise ValueError('Invalid client preview')
        if preview['groups'] != []:
            check_groups(preview, preview['tag'])


def preview_variants(catalog):
    """Mirror the producer's release boundary, independent of Legacy and server versions."""
    preview = catalog.get('preview')
    if not preview:
        return
    latest = max((version_key(row['version']) for group in catalog['groups'] for row in group['variants']
                  if row['tag'].startswith('client-v')), default=())
    if version_key(preview['tag'].removeprefix('client-v')) <= latest:
        return  # A promoted or superseded release is no longer a preview candidate.
    for group in preview['groups']:
        yield from group['variants']


def unique_fields(pairs):
    fields = {}
    for key, value in pairs:
        if key in fields:
            raise ValueError(f'Duplicate catalog field: {key}')
        fields[key] = value
    return fields


def parse_catalog(data):
    if len(data) > MAX_BYTES:
        raise ValueError('Download catalog too large')
    catalog = json.loads(data.decode('utf-8'), object_pairs_hook=unique_fields)
    validate(catalog)
    return catalog


def fetch_catalog():
    # The backup endpoint serves the exact same file and branch. Never substitute
    # an older snapshot, a different release, or an unverified list of assets.
    for source in (SOURCE, BACKUP_SOURCE):
        request = Request(source, headers={'User-Agent': 'custos-site-downloads',
                                           'Accept': 'application/vnd.github.raw+json'})
        try:
            with urlopen(request, timeout=30) as response:
                return response.read(MAX_BYTES + 1)
        except (HTTPException, OSError):
            if source == BACKUP_SOURCE:
                raise
            print('Primary catalog unavailable. Retrying via GitHub Contents.', file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-file', type=Path, help='read a local copy of the product catalog')
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT, help='catalog file (default: content/downloads.json)')
    parser.add_argument('--check', action='store_true', help='check the existing snapshot without writing it')
    args = parser.parse_args()
    try:
        data = fetch_catalog() if args.source_file is None else args.source_file.read_bytes()
        parse_catalog(data)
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
