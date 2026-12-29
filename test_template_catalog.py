"""Exercise the two published-format examples using the same OpenSSL check as the build."""

import base64
import copy
import hashlib
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from template_catalog import _definition, load_catalog


ROOT = Path(__file__).resolve().parent
# Keep the original public bytes even if an example is revised or withdrawn from the live catalog.
EXAMPLES = ROOT / "tests" / "fixtures" / "templates"


def encode(value):
    return json.dumps(value, ensure_ascii=False).encode("utf-8")


def digest(value):
    return hashlib.sha256(value).hexdigest().upper()


class CatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.examples = {item["slug"]: item for item in load_catalog(EXAMPLES)}

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name).resolve() / "templates"
        self.folder.mkdir()
        self.index = self.folder / "catalog.json"
        self.path = self.folder / "documents.custos-template"
        item = copy.deepcopy(self.examples["documents"])
        self.original = item.pop("data")
        self.rules = item.pop("definition")
        self.item = item
        self.package(self.original)

    def catalog(self, *items):
        self.index.write_bytes(encode({"schema": 1, "items": items}))

    def package(self, data):
        # A contributor can also update the file checksum. The signature must still verify.
        self.item["sha256"] = digest(data)
        self.path.write_bytes(data)
        self.catalog(self.item)

    def reject(self):
        with self.assertRaises(ValueError) as failed:
            load_catalog(self.folder)
        self.assertNotIn("PRIVATE", str(failed.exception))

    def test_examples_are_exact_client_packages(self):
        for slug in ("documents", "orders"):
            item = self.examples[slug]
            envelope = json.loads(item["data"])
            self.assertEqual(digest(item["data"]), item["sha256"])
            self.assertEqual(digest(base64.b64decode(envelope["key"])), item["publisher"])
            self.assertEqual(json.loads(base64.b64decode(envelope["template"])), item["definition"])
            self.assertEqual(item["revision"], item["definition"]["revision"])
        self.assertEqual("files", self.rules["consistency"])
        self.assertIn("~$*", self.rules["filters"]["exclude"])
        mixed = self.examples["orders"]["definition"]
        self.assertEqual("quiesce", mixed["consistency"])
        self.assertEqual(["files", "database", "verify"], mixed["restore"])
        self.assertEqual("sqlite", mixed["databases"][0]["engine"])
        self.assertIn("manual-quiesce", mixed["requires"])

    def test_current_catalog_keeps_the_exact_downloadable_bytes(self):
        folder = ROOT / "content" / "templates"
        for item in load_catalog(folder):
            self.assertEqual(item["data"], (folder / (item["slug"] + ".custos-template")).read_bytes())

    def test_empty_catalog_and_unmodified_envelope_bytes(self):
        # Whitespace in the outer envelope is retained for download.
        data = b" \n" + self.original + b"\n"
        self.package(data)
        self.assertEqual(data, load_catalog(self.folder)[0]["data"])
        self.path.unlink()
        self.catalog()
        self.assertEqual([], load_catalog(self.folder))

    def test_digest_publisher_and_revision_are_independent(self):
        for changes in ({"publisher": "A" * 64}, {"publisher": self.item["publisher"].lower()},
                        {"sha256": "0" * 64}, {"sha256": digest(base64.b64decode(json.loads(self.original)["template"]))},
                        {"revision": self.item["revision"] + 1}, {"revision": True}, {"revision": 0}):
            with self.subTest(field=next(iter(changes))):
                self.catalog({**self.item, **changes})
                self.reject()

    def test_changed_signed_bytes_and_wrong_signature_fail_even_with_recomputed_file_hash(self):
        envelope = json.loads(self.original)
        payload = base64.b64decode(envelope["template"])
        altered = base64.b64encode(payload + b"\n").decode("ascii")
        other = json.loads(self.examples["orders"]["data"])
        for change in ({"template": altered}, {"signature": other["signature"]}):
            with self.subTest(field=next(iter(change))):
                self.package(encode({**envelope, **change}))
                with self.assertRaisesRegex(ValueError, "signature"):
                    load_catalog(self.folder)

    def test_missing_verifier_fails_closed_without_exposing_process_diagnostics(self):
        with patch("template_catalog.subprocess.run", side_effect=FileNotFoundError("PRIVATE")):
            self.reject()

    def test_envelope_is_bounded_and_only_accepts_canonical_base64(self):
        envelope = json.loads(self.original)
        for change in ({"schema": True}, {"schema": 1.0}, {"key": envelope["key"] + "\n"},
                       {"key": "!" + envelope["key"][1:]}, {"signature": "AA=="}, {"extra": "PRIVATE"},
                       {"template": base64.b64encode(b"a" * (64 * 1024 + 1)).decode("ascii")}):
            with self.subTest(field=next(iter(change))):
                self.package(encode({**envelope, **change}))
                self.reject()
        for data in (b"", b"\xef\xbb\xbf" + self.original, b"{" + b'"schema":1,' + self.original[1:],
                     self.original + b" " * (96 * 1024), b"\xff"):
            self.package(data)
            self.reject()

    def test_catalog_rejects_malformed_metadata_and_repeated_json_keys(self):
        valid = self.index.read_bytes()
        for data in (b"\xef\xbb\xbf" + valid, b'{"sch\\u0065ma":1,' + valid[1:],
                     encode({"schema": True, "items": [self.item]}), b'{"schema":NaN,"items":[]}', b"[" * 2000, b"\xff",
                     b" " * (1024 * 1024 + 1)):
            self.index.write_bytes(data)
            self.reject()
        for change in ({"key": "PRIVATE"}, {"title": {"ru": "Название"}}, {"description": {"ru": "", "en": "x"}},
                       {"title": {"ru": "Текст", "en": "a" * 121}}, {"title": {"ru": "Имя", "en": "A\u202eB"}},
                       {"description": {"ru": "Текст", "en": "<script>PRIVATE</script>"}},
                       {"description": {"ru": "Текст", "en": "/home/PRIVATE"}}, {"title": None}):
            self.catalog({**self.item, **change})
            self.reject()

    def test_duplicate_slug_and_duplicate_signed_id_are_distinct_errors(self):
        self.catalog(self.item, self.item)
        self.reject()
        self.catalog(self.item, {**self.item, "slug": "duplicate"})
        (self.folder / "duplicate.custos-template").write_bytes(self.original)
        with self.assertRaisesRegex(ValueError, "Duplicate template ID"):
            load_catalog(self.folder)

    def test_no_traversal_unlisted_packages_keys_directories_or_links(self):
        for slug in ("../PRIVATE", "Documents", "a--b", "a-", "con", "com1", "documents.html", "a" * 65):
            self.catalog({**self.item, "slug": slug})
            self.reject()
        self.catalog(self.item)
        for extra in ("PRIVATE.custos-key", "unknown.custos-template", ".hidden"):
            path = self.folder / extra
            path.write_bytes(b"PRIVATE")
            self.reject()
            path.unlink()
        (self.folder / "PRIVATE").mkdir()
        self.reject()
        (self.folder / "PRIVATE").rmdir()
        self.path.unlink()
        self.reject()
        outside = self.folder.parent / "PRIVATE"
        outside.write_bytes(self.original)
        self.path.symlink_to(outside)
        self.reject()
        self.path.unlink()
        os.link(outside, self.path)
        self.reject()
        self.path.unlink()
        if hasattr(os, "mkfifo"):
            os.mkfifo(self.path)
            self.reject()

    def test_neither_the_directory_nor_the_index_can_be_a_link(self):
        alias = self.folder.parent / "alias"
        alias.symlink_to(self.folder, target_is_directory=True)
        with self.assertRaises(ValueError):
            load_catalog(alias)
        outside = self.folder.parent / "PRIVATE"
        self.index.rename(outside)
        self.index.symlink_to(outside)
        self.reject()

    def test_definition_rejects_unsafe_rules_independently_of_the_signature(self):
        filters = self.rules["filters"]
        slot = self.rules["sources"][0]["slot"]
        for change in (
            {"id": self.rules["id"].upper()}, {"id": "00000000-0000-0000-0000-000000000000"},
            {"revision": True}, {"revision": 2**31}, {"schema": False}, {"minimumClient": "2.0.1"},
            {"title": "Account S-1-12-34"}, {"title": "Host 192.0.2.1"}, {"title": self.rules["id"]},
            {"requires": ["files", "files"]}, {"requires": ["files", "masks", "run"]},
            {"restore": ["verify", "files"]}, {"consistency": "quiesce"}, {"commands": ["PRIVATE"]},
            {"filters": {**filters, "skipHidden": 1}}, {"filters": {**filters, "include": ["*.PDF", "*.pdf"]}},
            {"filters": {**filters, "include": [str(i) for i in range(129)]}},
            {"sources": []}, {"sources": [{"slot": slot, "kind": "file", "recursive": True}]},
            {"sources": [{"slot": slot, "kind": "folder", "recursive": 1}]},
            {"sources": [{**self.rules["sources"][0], "credentialId": "PRIVATE"}]},
            {"sources": [{"slot": f"slot-{i}", "kind": "folder", "recursive": False} for i in range(33)]},
        ):
            with self.subTest(field=next(iter(change))), self.assertRaises(ValueError):
                _definition(encode({**self.rules, **change}))
        for mask in ("../PRIVATE", "/root", r"C:\PRIVATE", "dir/.env", "$HOME", "%USERPROFILE%", "~user",
                     "prefix/ /x", "a//b", "a" * 257, "e\u0301", "host-192.0.2.1/*.txt", self.rules["id"]):
            with self.subTest(mask=mask), self.assertRaises(ValueError):
                _definition(encode({**self.rules, "filters": {**filters, "include": [mask]}}))
        with self.assertRaises(ValueError):
            _definition(b'{"schema":1,' + encode(self.rules)[1:])

    def test_database_slots_and_required_capabilities_match_the_client(self):
        mixed = copy.deepcopy(self.examples["orders"]["definition"])
        db = mixed["databases"][0]
        for change in ({"engine": "unknown"}, {"slot": mixed["sources"][0]["slot"]},
                       {"host": "PRIVATE"}, {"engine": "mysql"}):
            with self.assertRaises(ValueError):
                _definition(encode({**mixed, "databases": [{**db, **change}]}))
        single = {**mixed, "sources": [], "requires": ["db.sqlite"], "consistency": "database",
                  "restore": ["database", "verify"]}
        self.assertEqual(single, _definition(encode(single)))
        single["filters"]["include"] = ["*.txt"]
        single["requires"].append("masks")
        with self.assertRaises(ValueError):
            _definition(encode(single))


if __name__ == "__main__":
    unittest.main()
