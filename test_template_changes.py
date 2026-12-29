import unittest

from check_template_changes import check_changes


class Updates(unittest.TestCase):
    def setUp(self):
        self.item = dict(slug="documents", id="original", publisher="key", sha256="hash", revision=2)

    def test_keep_existing_entries_additions_and_signed_updates(self):
        check_changes([self.item], [self.item.copy()], {"documents"})
        check_changes([self.item], [{**self.item, "sha256": "new", "revision": 3}], {"documents"})
        check_changes([], [self.item], {"documents"})

    def test_do_not_reassign_a_name_or_an_installed_identity(self):
        for change in (dict(slug="new"), dict(id="different"), dict(revision=1),
                       dict(sha256="changed"), dict(publisher="new", revision=3, sha256="new")):
            with self.subTest(change=change), self.assertRaises(ValueError):
                check_changes([self.item], [{**self.item, **change}], {"documents", "new"})

    def test_removal_keeps_last_identity_even_across_a_second_pr(self):
        retired = [self.item.copy()]
        check_changes([self.item], retired, set())
        check_changes(retired, [self.item], {"documents"})
        with self.assertRaises(ValueError):
            check_changes(retired, [], set())
        with self.assertRaises(ValueError):
            check_changes(retired, [{**self.item, "publisher": "new"}], {"documents"})
        with self.assertRaises(ValueError):
            check_changes(retired, [{**self.item, "revision": 3}], set())
