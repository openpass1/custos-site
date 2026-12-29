"""Exercise publication boundaries including an interrupted incremental update."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import build
from template_catalog import load_catalog


class Publication(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.output = self.root / "output"
        self.output.mkdir()
        self.downloads = self.output / "templates"
        self.samples = load_catalog(Path(__file__).parent / "tests/fixtures/templates")

    def render(self, items):
        with patch.object(build, "TEMPLATES", items):
            build.write_templates(self.output)

    def test_retire_only_verified_entries_and_preserve_unrelated_files(self):
        self.render(self.samples)
        self.render(self.samples)
        with self.assertRaises(ValueError):
            self.render([])
        page = self.output / "ru/templates/index.html"
        page.parent.mkdir(parents=True)
        page.write_text('<a href="../../assets/custos.svg">CUSTOS</a>', encoding="utf-8")
        self.render(self.samples[:1])
        self.assertEqual(self.samples[:1], load_catalog(self.downloads))
        other = self.downloads / "notes.txt"
        other.write_bytes(b"keep")
        with self.assertRaises(ValueError):
            self.render([])
        self.assertEqual(b"keep", other.read_bytes())

    def test_failed_directory_move_restores_previous_approved_downloads(self):
        self.render(self.samples)
        page = self.output / "ru/templates/index.html"
        page.parent.mkdir(parents=True)
        page.write_text('<a href="../../assets/custos.svg">CUSTOS</a>', encoding="utf-8")
        original = Path.rename

        def fail_install(path, destination):
            if path.name == "next":
                raise OSError("interrupted")
            return original(path, destination)

        with patch.object(Path, "rename", fail_install), self.assertRaises(OSError):
            self.render([])
        self.assertEqual(self.samples, load_catalog(self.downloads))
        self.render([])
        self.assertEqual([], load_catalog(self.downloads))

    def test_private_artifacts_unreviewed_packages_and_links_block_publication(self):
        for name in ("test.custos-key", "test.CUSTOS-RECEIPT", "extra.custos-template"):
            with self.subTest(name=name):
                artifact = self.output / name
                artifact.touch()
                for output in (False, True):
                    with self.assertRaises(ValueError):
                        build.check_public_files(self.output, output=output)
                artifact.unlink()
        (self.output / "linked").symlink_to(self.root, target_is_directory=True)
        with self.assertRaises(ValueError):
            build.check_public_files(self.output)
