"""Offline checks for the site snapshot, both release channels and refresh transport."""

import io
import json
import sys
import tempfile
import unittest
from copy import deepcopy
from html.parser import HTMLParser
from pathlib import Path
from unittest.mock import patch

import refresh_downloads as refresh
from downloads import render_downloads
from handbook import UNAVAILABLE, load_guides


class Page:
    def __init__(self, lang):
        self.lang = lang

    def t(self, ru, en):
        return ru if self.lang == "ru" else en

    def link(self, route):
        return f"../../{self.lang}/{route}/index.html"

    def icon(self, name):
        return ""


class Markup(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids = []
        self.links = []
        self.h1 = 0
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if "id" in values:
            self.ids.append(values["id"])
        if tag == "a":
            self.links.append(values["href"])
        if tag == "h1":
            self.h1 += 1


def row(catalog, edition):
    return next(v for g in catalog["groups"] for v in g["variants"] if v["id"] == edition)


def versioned(variant, number):
    # Use the product naming contract, including unversioned .tar.gz files.
    old_tag = variant["tag"]
    tag = old_tag.rsplit("-v", 1)[0] + "-v" + number
    result = json.loads(json.dumps(variant).replace(old_tag, tag))
    result["version"] = number
    for package in result["files"]:
        name = refresh.EDITIONS[variant["id"]][2][package["id"]].format(v=number)
        package.update(name=name, url=f"{refresh.REPO}/releases/download/{tag}/{name}")
    return result


class Downloads(unittest.TestCase):
    def setUp(self):
        self.raw = refresh.DEFAULT_OUTPUT.read_bytes()
        self.catalog = refresh.parse_catalog(self.raw)
        self.catalog.pop("preview", None)

    def preview(self):
        linux = versioned(row(self.catalog, "linux-headless"), "2.0.0")
        linux["files"] = [f for f in linux["files"] if f["id"] == "linux-headless-arm64"]
        self.catalog["preview"] = {
            "tag": linux["tag"], "prerelease": True, "draft": False,
            "groups": [{"id": "linux", "label": {"ru": "Linux", "en": "Linux"}, "variants": [linux]}],
        }
        return linux

    def test_existing_catalog_is_rendered_offline_and_all_anchors_resolve(self):
        for lang in ("ru", "en"):
            with patch.object(refresh, "urlopen", side_effect=AssertionError("network")):
                html = render_downloads(Page(lang), self.catalog)
            markup = Markup(html)
            self.assertEqual(markup.h1, 1)
            self.assertEqual(len(markup.ids), len(set(markup.ids)))
            self.assertTrue({"setup", "packages", "preview", "sp-result", "verify"} <= set(markup.ids))
            for link in markup.links:
                if link.startswith("#"):
                    self.assertIn(link[1:], markup.ids)
            for group in self.catalog["groups"]:
                for variant in group["variants"]:
                    self.assertIn(variant["id"], markup.ids)
                    self.assertIn(variant["checksumsUrl"], markup.links)
                    self.assertIn(variant["releaseUrl"], markup.links)
                    for package in variant["files"]:
                        self.assertIn(package["url"], markup.links)
                        self.assertIn(package["sha256"], html)
            self.assertIn('data-sp-arch="arm64"', html)
            self.assertIn('data-sp-arch="x64"', html)
            self.assertIn('name="arch"', html)
            self.assertNotIn('<section id="setup" aria-labelledby="sp-title" hidden', html)

    def test_no_preview_uses_history_and_tour_without_offering_a_stable_binary(self):
        for lang, unavailable in (("ru", "Нет пакета в каталоге"), ("en", "No package in this catalog")):
            html = render_downloads(Page(lang), self.catalog)
            preview = html.split('<section id="preview"', 1)[1].split('</section>', 1)[0]
            self.assertIn(unavailable, preview)
            self.assertIn("client-v2.0.0", preview)
            self.assertIn(Page(lang).t("квитанций восстановления", "recovery receipts"), preview)
            self.assertIn(self.catalog["releasesUrl"], preview)
            self.assertIn(Page(lang).link("v2/tour"), preview)
            self.assertNotIn("/releases/download/", preview)

    def test_preview_is_separate_and_only_includes_the_published_architecture(self):
        linux = self.preview()
        package = linux["files"][0]
        before = deepcopy(self.catalog)
        stable, preview = render_downloads(Page("en"), self.catalog).split('<section id="preview"', 1)
        self.assertIn(package["url"], preview)
        self.assertIn(package["sha256"], preview)
        self.assertIn(linux["guides"]["en"], preview)
        self.assertNotIn("custos-linux-x64.tar.gz", preview)
        self.assertNotIn(linux["tag"], stable)
        self.assertEqual(self.catalog, before)

    def test_stable_wins_a_version_tie_and_blocks_an_older_preview(self):
        self.preview()
        for version in ("2.0.0", "2.0.1", "2.0.10"):
            with self.subTest(version=version):
                stable = row(self.catalog, "linux-headless")
                stable.update(versioned(stable, version))
                self.assertIn("No package in this catalog", render_downloads(Page("en"), self.catalog))

    def test_only_the_standard_client_stream_can_supersede_a_preview(self):
        preview = self.preview()
        for edition in ("monitor-windows", "windows-legacy"):
            release = row(self.catalog, edition)
            release.update(versioned(release, "2.1.0"))
        url = preview["files"][0]["url"]
        self.assertIn(url, render_downloads(Page("en"), self.catalog))
        windows = row(self.catalog, "windows-x64")
        windows.update(versioned(windows, "2.0.1"))
        self.assertNotIn(url, render_downloads(Page("en"), self.catalog))

    def test_split_stable_rows_keep_their_own_version_architecture_and_guides(self):
        desktop = row(self.catalog, "linux-desktop")
        older = versioned(desktop, "1.0.0")
        older["id"] += "-1.0.0"
        older["files"] = [f for f in older["files"] if f["id"] == "linux-rpm-arm64"]
        desktop["files"] = [f for f in desktop["files"] if f["id"] != "linux-rpm-arm64"]
        next(g for g in self.catalog["groups"] if g["id"] == "linux")["variants"].append(older)
        html = render_downloads(Page("ru"), self.catalog)
        self.assertIn(Page("ru").link("guides/linux-desktop"), html)
        self.assertIn(older["checksumsUrl"], html)
        self.assertIn(older["files"][0]["url"], html)
        self.assertNotIn("custos-desktop-1.0.0-1.x86_64.rpm", html)
        desktop["files"].extend(versioned(older | {"id": "linux-desktop"}, desktop["version"])["files"])
        with self.assertRaises(ValueError):
            refresh.validate(self.catalog)

    def test_stable_2_and_1_on_the_same_platform_use_their_own_guides(self):
        desktop = row(self.catalog, "linux-desktop")
        previous = versioned(desktop, "1.7.3")
        previous["id"] += "-1.7.3"
        previous["files"] = [f for f in previous["files"] if f["id"].endswith("-arm64")]
        desktop.update(versioned(desktop, "2.0.1"))
        desktop["files"] = [f for f in desktop["files"] if f["id"].endswith("-x64")]
        next(g for g in self.catalog["groups"] if g["id"] == "linux")["variants"].append(previous)
        manuals = load_guides(refresh.DEFAULT_OUTPUT.parent / "manuals", self.catalog)
        guide = next(g for g in manuals if g["slug"] == "linux-desktop")
        self.assertIsNone(guide["installers"]["linux-desktop"])
        for lang in ("ru", "en"):
            page = Page(lang)
            picker, listing = render_downloads(page, self.catalog).split('<h2 id="packages">')
            for block in (picker, listing):
                self.assertEqual(block.count(desktop["guides"][lang]), 1)
                self.assertEqual(block.count(page.link("guides/linux-desktop")), 1)
            self.assertIsNone(guide[lang]["source"])
            rows = guide[lang]["sections"][1]["table"]["rows"]
            for index in (0, 2):
                self.assertEqual(rows[index][2], UNAVAILABLE[lang])
            for index, file in zip((1, 3), previous["files"]):
                self.assertIn(file["name"], rows[index][2])

    def test_rejects_mixed_channels_drafts_and_cross_release_preview_links(self):
        linux = self.preview()
        for changes in ({"draft": True}, {"prerelease": False}, {"tag": "client-v1.9.9"},
                        {"tag": "client-v2.0.1"}, {"tag": "server-v2.0.0"}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                refresh.validate(self.catalog | {"preview": self.catalog["preview"] | changes})
        linux["prerelease"] = False
        with self.assertRaises(ValueError):
            refresh.validate(self.catalog)
        self.catalog.pop("preview")
        row(self.catalog, "windows-x64")["prerelease"] = True
        with self.assertRaises(ValueError):
            refresh.validate(self.catalog)

    def test_control_panel_and_monitor_can_ship_separately_under_their_existing_ids(self):
        windows = row(self.catalog, "monitor-windows")
        windows.update(versioned(windows, "2.0.0"))
        windows["label"]["en"] = "Control Panel for Windows"
        monitor = next(g for g in self.catalog["groups"] if g["id"] == "monitor")
        monitor["label"]["en"] = "CUSTOS Control Panel"
        picker, listing = render_downloads(Page("en"), self.catalog).split('<h2 id="packages">')
        self.assertIn("Where will CUSTOS Control Panel run?", picker)
        for section in (picker, listing):
            self.assertIn("Control Panel for Windows", section)
            self.assertIn("Monitor for Linux", section)
            self.assertIn(windows["guides"]["en"], section)
            self.assertIn(Page("en").link("guides/monitor-linux"), section)

    def test_rejects_wrong_architecture_even_with_a_matching_url_or_valid_digest(self):
        desktop = row(self.catalog, "linux-desktop")
        files = {f["id"]: f for f in desktop["files"]}
        original = files["linux-deb-x64"]
        other = files["linux-deb-arm64"]
        for changes in ({"name": other["name"], "url": other["url"]}, {"label": other["label"]},
                        {"sha256": "z" * 64}, {"size": True}, {"url": original["url"] + "?wrong"}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                snapshot = deepcopy(self.catalog)
                copy = row(snapshot, "linux-desktop")
                next(f for f in copy["files"] if f["id"] == original["id"]).update(changes)
                refresh.validate(snapshot)

    def test_rejects_mismatched_metadata_and_duplicate_fields(self):
        for field in ("tag", "publishedAt", "checksumsUrl", "releaseUrl", "guideUrl"):
            with self.subTest(field=field), self.assertRaises(ValueError):
                snapshot = deepcopy(self.catalog)
                row(snapshot, "windows-x64")[field] = row(snapshot, "windows-legacy")[field] if field != "publishedAt" else "yesterday"
                refresh.validate(snapshot)
        with self.assertRaises(ValueError):
            refresh.parse_catalog(b'{"schemaVersion": 1,' + self.raw.partition(b"{")[2])
        with self.assertRaises(ValueError):
            refresh.parse_catalog(b" " * (refresh.MAX_BYTES + 1))

    def test_guide_must_match_the_release_platform_language_and_exact_anchor(self):
        self.assertEqual(set(refresh.GUIDES), set(refresh.EDITIONS))
        for preview in (False, True):
            for lang in ("ru", "en"):
                for path in ("../main/client/README.md", "%2e%2e/main/client/README.md",
                             "client%2FREADME.md", r"client\README.md", "client/README.md#windows",
                             "client/README.md#macos", "server/INSTALL.md", "client/README.md?tag=main"):
                    with self.subTest(preview=preview, lang=lang, path=path), self.assertRaises(ValueError):
                        snapshot = deepcopy(self.catalog)
                        if preview:
                            self.preview()
                            snapshot["preview"] = self.catalog.pop("preview")
                        variant = row(snapshot["preview"] if preview else snapshot, "linux-headless")
                        variant["guides"][lang] = f'{refresh.REPO}/blob/{variant["tag"]}/{path}'
                        variant["guideUrl"] = variant["guides"]["en"]
                        refresh.validate(snapshot)

    def test_backup_source_is_the_same_catalog_and_branch_only_on_transport_failure(self):
        with patch.object(refresh, "urlopen", side_effect=[OSError("offline"), io.BytesIO(self.raw)]) as get:
            result = refresh.fetch_catalog()
        self.assertEqual(result, self.raw)
        self.assertEqual([call.args[0].full_url for call in get.call_args_list], [refresh.SOURCE, refresh.BACKUP_SOURCE])
        self.assertIn("/contents/docs/download-catalog.json?ref=main", refresh.BACKUP_SOURCE)
        self.assertEqual(get.call_args.args[0].get_header("Accept"), "application/vnd.github.raw+json")

    def test_network_failure_or_corrupt_snapshot_cannot_replace_previous_catalog(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / "snapshot.json"
            output.write_bytes(self.raw)
            for errors in ([OSError(), OSError()], [io.BytesIO(b"{}")], [OSError(), io.BytesIO(b"[]")]):
                with self.subTest(errors=len(errors)), patch.object(refresh, "urlopen", side_effect=errors) as get, \
                        patch.object(sys, "argv", ["refresh_downloads.py", "--output", str(output)]), \
                        patch.object(sys, "stderr", io.StringIO()):
                    self.assertEqual(refresh.main(), 2)
                    self.assertEqual(get.call_count, len(errors))
                    self.assertEqual(output.read_bytes(), self.raw)

    def test_explicit_local_source_is_offline_and_check_never_writes(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / "snapshot.json"
            command = ["refresh_downloads.py", "--source-file", str(refresh.DEFAULT_OUTPUT), "--output", str(output)]
            with patch.object(refresh, "urlopen", side_effect=AssertionError("network")):
                with patch.object(sys, "argv", [*command, "--check"]):
                    self.assertEqual(refresh.main(), 1)
                self.assertFalse(output.exists())
                with patch.object(sys, "argv", command):
                    self.assertEqual(refresh.main(), 0)
                self.assertEqual(output.read_bytes(), self.raw)
