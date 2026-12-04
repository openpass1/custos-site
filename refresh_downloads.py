#!/usr/bin/env python3
"""Refresh the public download catalog from verified stable GitHub release assets."""

import argparse
import hashlib
import json
import os
import re
import sys
import tempfile
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
from urllib.request import Request, urlopen


REPO = "https://github.com/openpass1/custos"
RELEASES_API = "https://api.github.com/repos/openpass1/custos/releases"
DEFAULT_OUTPUT = Path(__file__).resolve().parent / "content" / "downloads.json"


def labels(en, ru=None):
    return {"ru": ru or en, "en": en}


# Expected names identify the installer a visitor can use, including its architecture.
# GitHub also publishes ZIP files intended solely for updates through Monitor.
GROUPS = {
    "windows": labels("Windows"),
    "macos": labels("macOS"),
    "linux": labels("Linux"),
    "monitor": labels("CUSTOS Monitor"),
}
VARIANTS = [
    ("windows", "windows-x64", "client", labels("Windows x64"),
     labels("client/README.md#windows", "client/README.ru.md#windows"), [
         ("windows-x64-exe", labels("Windows x64 · EXE"), "CUSTOS-Setup-{v}.exe"),
     ]),
    ("windows", "windows-legacy", "client-legacy", labels("Windows Legacy x86"),
     labels("client/README.md#edition-for-windows-7-and-81", "client/README.ru.md#версия-для-windows-7-и-81"), [
         ("windows-legacy-exe", labels("Windows 7 SP1 / 8.1 · EXE"), "CUSTOS-Legacy-Setup-{v}.exe"),
     ]),
    ("macos", "macos-universal", "client", labels("macOS 15+"),
     labels("client/README.md#macos", "client/README.ru.md#macos"), [
         ("macos-pkg", labels("Apple silicon & Intel · PKG", "Apple silicon и Intel · PKG"), "Custos-{v}.pkg"),
     ]),
    ("linux", "linux-desktop", "client", labels("Linux Desktop"),
     labels("client/linux/desktop/README.md", "client/linux/desktop/README.ru.md"), [
         ("linux-deb-x64", labels("DEB · x64"), "custos-desktop_{v}_amd64.deb"),
         ("linux-deb-arm64", labels("DEB · ARM64"), "custos-desktop_{v}_arm64.deb"),
         ("linux-rpm-x64", labels("RPM · x64"), "custos-desktop-{v}-1.x86_64.rpm"),
         ("linux-rpm-arm64", labels("RPM · ARM64"), "custos-desktop-{v}-1.aarch64.rpm"),
     ]),
    ("linux", "linux-headless", "client", labels("Linux headless", "Linux без интерфейса"),
     labels("client/README.md#custos-for-linux", "client/README.ru.md#custos-для-linux"), [
         ("linux-headless-x64", labels("TAR.GZ · x64"), "custos-linux-x64.tar.gz"),
         ("linux-headless-arm64", labels("TAR.GZ · ARM64"), "custos-linux-arm64.tar.gz"),
     ]),
    ("monitor", "monitor-windows", "server", labels("Monitor for Windows", "Monitor для Windows"),
     labels("packaging/windows-monitor/README.md", "packaging/windows-monitor/README.md#установка"), [
         ("monitor-windows-exe", labels("Windows x64 · EXE"), "CUSTOS-Monitor-Setup-{v}-x64.exe"),
     ]),
    ("monitor", "monitor-linux", "server", labels("Monitor for Linux", "Monitor для Linux"),
     labels("server/INSTALL.en.md", "server/INSTALL.md"), [
         ("monitor-linux-script", labels("Installer · SH", "Установщик · SH"), "install.sh"),
         ("monitor-linux-zip", labels("Manual installation · ZIP", "Ручная установка · ZIP"), "custos-server-{v}.zip"),
     ]),
]


def get(url):
    headers = {"User-Agent": "custos-public-download-catalog"}
    if url.startswith(RELEASES_API + "?"):
        headers["Accept"] = "application/vnd.github+json"
        token = os.environ.get("GITHUB_TOKEN")
        if token:
            headers["Authorization"] = f"Bearer {token}"
    with urlopen(Request(url, headers=headers), timeout=30) as response:
        return response.read()


def stable_releases():
    streams = defaultdict(list)
    page = 1
    while True:
        releases = json.loads(get(f"{RELEASES_API}?per_page=100&page={page}"))
        for release in releases:
            if release["draft"] or release["prerelease"]:
                continue
            match = re.fullmatch(r"(client-legacy|client|server)-v(\d+\.\d+\.\d+)", release["tag_name"])
            if match:
                stream, version = match.groups()
                assets = {asset['name']: asset for asset in release['assets'] if asset['state'] == 'uploaded'}
                streams[stream].append((tuple(map(int, version.split('.'))), version, release, assets))
        if len(releases) < 100:
            break
        page += 1
    for releases in streams.values():
        releases.sort(key=lambda item: item[0], reverse=True)
    return streams


@lru_cache(maxsize=None)
def checksum_manifest(url, digest):
    data = get(url)
    if digest and digest != 'sha256:' + hashlib.sha256(data).hexdigest():
        raise ValueError(f"Manifest digest differs from GitHub release metadata: {url}")
    hashes = {}
    for line in data.decode('utf-8-sig').splitlines():
        if line.strip():
            match = re.fullmatch(r'([a-fA-F0-9]{64})[ \t]+\*?(.+)', line)
            if not match or match[2] in hashes:
                raise ValueError(f"Invalid or duplicate checksum entry in {url}")
            hashes[match[2]] = match[1].lower()
    return hashes


def resolve(releases, file_spec):
    file_id, label, pattern = file_spec
    for version_key, version, release, assets in releases:
        name = pattern.format(v=version)
        if name not in assets:
            continue
        asset = assets[name]
        sums = assets.get('SHA256SUMS.txt')
        if not sums:
            raise ValueError(f"Missing SHA256SUMS.txt for {release['tag_name']}")
        sums_url = sums['browser_download_url']
        sha256 = checksum_manifest(sums_url, sums.get('digest')).get(name)
        if not sha256 or (asset.get('digest') and asset['digest'] != 'sha256:' + sha256):
            raise ValueError(f"Missing or inconsistent checksum for {name} in {release['tag_name']}")
        details = {
            'id': file_id, 'label': label, 'name': name,
            'url': asset['browser_download_url'], 'sha256': sha256, 'size': asset['size'],
        }
        metadata = {
            'version': version, 'tag': release['tag_name'], 'releaseUrl': release['html_url'],
            'checksumsUrl': sums_url, 'publishedAt': release['published_at'],
        }
        return version_key, metadata, details
    raise ValueError(f"No stable release contains {pattern}")


def make_catalog():
    streams = stable_releases()
    groups = {key: {'id': key, 'label': label, 'variants': []} for key, label in GROUPS.items()}
    for group, variant, stream, label, guide_paths, file_specs in VARIANTS:
        # If just one architecture has a newer release, preserve each file's own
        # version and checksum link by displaying separate versioned rows.
        rows = {}
        for file_spec in file_specs:
            version_key, metadata, details = resolve(streams[stream], file_spec)
            if version_key not in rows:
                guides = {lang: f"{REPO}/blob/{metadata['tag']}/{path}" for lang, path in guide_paths.items()}
                rows[version_key] = {
                    'id': variant, 'label': label, **metadata,
                    'guideUrl': guides['en'], 'guides': guides, 'files': [],
                }
            rows[version_key]['files'].append(details)
        for index, key in enumerate(sorted(rows, reverse=True)):
            row = rows[key]
            if index:
                row['id'] = f"{variant}-{row['version']}"
            groups[group]['variants'].append(row)
    return {'schemaVersion': 1, 'releasesUrl': REPO + '/releases', 'groups': list(groups.values())}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT, help='catalog file (default: content/downloads.json)')
    parser.add_argument('--check', action='store_true', help='check the existing catalog without writing it')
    args = parser.parse_args()
    try:
        catalog = make_catalog()
        encoded = (json.dumps(catalog, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
        if args.output.exists() and args.output.read_bytes() == encoded:
            print(f'Catalog is current: {args.output}')
            return 0
        if args.check:
            print(f'Catalog requires a refresh: {args.output}', file=sys.stderr)
            return 1
        args.output.parent.mkdir(exist_ok=True, parents=True)
        with tempfile.NamedTemporaryFile(dir=args.output.parent, delete=False) as temp:
            try:
                temp.write(encoded)
                temp.close()
                os.chmod(temp.name, 0o644)
                os.replace(temp.name, args.output)
            finally:
                Path(temp.name).unlink(missing_ok=True)
        print(f'Updated {args.output}')
        return 0
    except (OSError, ValueError, KeyError) as error:
        print(f'Could not refresh the download catalog: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
