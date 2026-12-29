"""Preserve publisher identity and revision high-water marks even after a catalog withdrawal."""

import re
import sys
from pathlib import Path

from template_catalog import _json, _read, load_catalog


def identity(item):
    return {key: item[key] for key in ("slug", "publisher", "sha256", "revision")} | {"id": item["definition"]["id"]}


def history(content, active):
    retired = _json(_read(content / "retired-templates.json", 1024 * 1024))
    if not isinstance(retired, list):
        raise ValueError("Invalid retired template list.")
    records = [identity(item) for item in active]
    for row in retired:
        if (not isinstance(row, dict) or set(row) != {"slug", "id", "publisher", "sha256", "revision"}
                or not isinstance(row["slug"], str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,63}", row["slug"])
                or not isinstance(row["id"], str) or not re.fullmatch(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", row["id"])
                or type(row["revision"]) is not int or not 1 <= row["revision"] <= 2147483647
                or any(not isinstance(row[k], str) or not re.fullmatch(r"[A-F0-9]{64}", row[k]) for k in ("publisher", "sha256"))):
            raise ValueError("Invalid retired template record.")
    records.extend(retired)
    for field in ("slug", "id"):
        if len({item[field] for item in records}) != len(records):
            raise ValueError("Duplicate or still retired template.")
    return records


def check_changes(before, after, active_slugs):
    """Match both identities. A withdrawal retains a small record, never the download."""
    by_slug = {item["slug"]: item for item in before}
    by_id = {item["id"]: item for item in before}
    if set(by_slug) - {item["slug"] for item in after}:
        raise ValueError("Keep the last identity of withdrawn packages in content/retired-templates.json.")
    for item in after:
        old = by_slug.get(item["slug"])
        if old is not by_id.get(item["id"]):
            raise ValueError("A published URL and its template ID must stay together.")
        if item["slug"] not in active_slugs and item != old:
            raise ValueError("Retired entries must match the last published package.")
        if old is None:
            continue
        if old["publisher"] != item["publisher"]:
            raise ValueError("The publisher of a published template cannot change.")
        if old["revision"] > item["revision"]:
            raise ValueError("Cannot roll back a published template revision.")
        if old["revision"] == item["revision"] and old["sha256"] != item["sha256"]:
            raise ValueError("A changed package needs a new revision signed by the original publisher.")


def check_base(base, current):
    if not (base / "README.md").is_file():
        raise ValueError("Missing base checkout.")
    folder = base / "content" / "templates"
    first = not folder.exists() and not (base / "template_catalog.py").exists()
    previous = [] if first else history(folder.parent, load_catalog(folder))
    entries = load_catalog(current / "content" / "templates")
    records = history(current / "content", entries)
    check_changes(previous, records, {item["slug"] for item in entries})
    print(f"Verified {len(entries)} active packages and {len(records) - len(entries)} reserved identities.")


if __name__ == "__main__":
    check_base(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent)
