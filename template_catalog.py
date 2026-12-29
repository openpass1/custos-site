"""Validate the public catalog and the exact CUSTOS packages linked from its pages."""

import base64
import binascii
import hashlib
import json
import os
import re
import stat
import subprocess
import tempfile
import unicodedata
from pathlib import Path


_MAX_CATALOG = 1024 * 1024
_MAX_ITEMS = 256
_MAX_PACKAGE = 96 * 1024
_MAX_DEFINITION = 64 * 1024
_EXTENSION = ".custos-template"
_ENGINES = {"mysql", "mariadb", "postgresql", "mssql", "sqlite", "firebird", "oracle", "mongodb"}
# TemplatePackage.RequireP256 accepts exactly this RFC 5480 header and an uncompressed point.
_SPKI = bytes.fromhex("3059301306072a8648ce3d020106082a8648ce3d03010703420004")
_UUID = re.compile(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}")
_LOCAL = re.compile(r"s-1-|[0-9a-f]{32}|" + _UUID.pattern + r"|[0-9]+(?:\.[0-9]+){3}|-----begin ", re.I)
_SLUG = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*")
_RESERVED = re.compile(r"con|aux|nul|prn|(?:com|lpt)[1-9]")
_DIGEST = re.compile(r"[0-9A-F]{64}")
_SLOT = re.compile(r"[a-z][a-z0-9_-]{0,31}")


def _require(condition, message="Invalid CUSTOS template definition."):
    if not condition:
        raise ValueError(message)


def _read(path, limit):
    """Reject links, directories and special files before opening any payload."""
    error = "Expected a bounded, ordinary catalog file."
    entry = path.lstat()
    _require(stat.S_ISREG(entry.st_mode) and entry.st_nlink == 1 and 0 < entry.st_size <= limit, error)
    flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
    with os.fdopen(os.open(path, flags), "rb") as stream:
        current = os.fstat(stream.fileno())
        _require(os.path.samestat(entry, current) and current.st_nlink == 1, error)
        data = stream.read(limit + 1)
    _require(len(data) == entry.st_size, error)
    return data


def _unique(pairs):
    result = dict(pairs)
    _require(len(pairs) == len(result), "Duplicate JSON property.")
    return result


def _integer(text):
    _require(len(text) <= 10, "Invalid JSON integer.")
    return int(text)


def _bad_number(_):
    raise ValueError("Only integer JSON numbers are allowed.")


def _json(data):
    # Decode explicitly so json.loads cannot autodetect UTF-16 or accept a BOM.
    try:
        return json.loads(data.decode("utf-8"), object_pairs_hook=_unique, parse_int=_integer,
                          parse_float=_bad_number, parse_constant=_bad_number)
    except (UnicodeError, json.JSONDecodeError, RecursionError):
        raise ValueError("Invalid UTF-8 JSON in template catalog.") from None


def _fields(obj, *names):
    _require(isinstance(obj, dict) and obj.keys() == set(names), "Unexpected or missing JSON fields.")


def _schema(obj):
    _require(type(obj["schema"]) is int and obj["schema"] == 1, "Unsupported template schema.")


def _revision(value):
    _require(type(value) is int and 1 <= value <= 2_147_483_647, "Invalid template revision.")


def _label(text, limit, punctuation):
    # Match the client's char.IsLetterOrDigit over UTF-16 chars. Supplementary characters use
    # surrogate pairs, which cannot pass that check. Public names still require human review.
    return (isinstance(text, str) and 0 < len(text) <= limit and text == text.strip()
            and unicodedata.is_normalized("NFC", text)
            and all(ord(c) <= 0xffff and (c.isalpha() or c.isdecimal() or c in punctuation) for c in text)
            and not _LOCAL.search(text))


def _title(text, limit=96, punctuation=" -_.,()+"):
    return _label(text, limit, punctuation) and any(c.isalpha() or c.isdecimal() for c in text)


def _metadata(item):
    _fields(item, "slug", "revision", "publisher", "sha256", "title", "description")
    slug = item["slug"]
    _require(isinstance(slug, str) and len(slug) <= 64 and _SLUG.fullmatch(slug)
             and not _RESERVED.fullmatch(slug) and not _LOCAL.search(slug), "Invalid template slug.")
    _revision(item["revision"])
    for key in ("publisher", "sha256"):
        _require(isinstance(item[key], str) and _DIGEST.fullmatch(item[key]), "Invalid template fingerprint.")
    for key, limit in (("title", 120), ("description", 512)):
        _fields(item[key], "ru", "en")
        for value in item[key].values():
            _require(_title(value, limit, " -_.,()+!?—–«»“”’'…"), "Invalid catalog text.")


def _masks(filters):
    groups = ("include", "exclude", "excludeDirs")
    flags = ("skipHidden", "skipSystem", "skipTemp")
    _fields(filters, *groups, *flags)
    _require(all(type(filters[key]) is bool for key in flags))
    count = 0
    for key in groups:
        masks = filters[key]
        _require(isinstance(masks, list) and count + len(masks) <= 128)
        count += len(masks)
        seen = set()
        for mask in masks:
            _require(isinstance(mask, str) and 0 < len(mask) <= 256 and mask.upper() not in seen)
            seen.add(mask.upper())
            for part in mask.split("/"):
                _require(_label(part, 256, " _-.+~$()*?") and not part.startswith(".") and not part.endswith(".")
                         and (part == "~$*" or (not part.startswith("~") and "$" not in part)), "Invalid template mask.")
    return count


def _definition(data):
    """Check TemplateDocument v1 rules before any signed values are presented as instructions."""
    doc = _json(data)
    _fields(doc, "kind", "schema", "id", "revision", "title", "minimumClient", "requires",
            "sources", "databases", "filters", "consistency", "restore")
    _schema(doc)
    _require(doc["kind"] == "custos.backup-template" and doc["minimumClient"] == "2.0.0")
    _require(isinstance(doc["id"], str) and _UUID.fullmatch(doc["id"]) and doc["id"].strip("0-"))
    _revision(doc["revision"])
    _require(_title(doc["title"]))

    sources, databases = doc["sources"], doc["databases"]
    _require(isinstance(sources, list) and isinstance(databases, list) and 1 <= len(sources) + len(databases) <= 32)
    slots, capabilities, steps = set(), set(), []
    for source in sources:
        _fields(source, "slot", "kind", "recursive")
        _require(type(source["recursive"]) is bool and source["kind"] in ("file", "folder"))
        _require(source["kind"] != "file" or not source["recursive"])
    for database in databases:
        _fields(database, "slot", "engine")
        engine = database["engine"]
        _require(isinstance(engine, str) and engine in _ENGINES)
        capabilities.add("db." + engine)
    for item in sources + databases:
        slot = item["slot"]
        _require(isinstance(slot, str) and _SLOT.fullmatch(slot) and not _LOCAL.search(slot) and slot not in slots)
        slots.add(slot)
    if sources:
        capabilities.add("files")
        steps.append("files")
    if databases:
        steps.append("database")
    if sources and databases:
        capabilities.add("manual-quiesce")
    if _masks(doc["filters"]):
        _require(sources)
        capabilities.add("masks")
    _require(doc["consistency"] == ("quiesce" if sources and databases else steps[0]))
    _require(doc["restore"] == steps + ["verify"])
    required = doc["requires"]
    _require(isinstance(required, list) and len(required) == len(capabilities)
             and all(isinstance(value, str) for value in required) and set(required) == capabilities)
    return doc


def _binary(value, limit):
    error = "Invalid base64 in template package."
    _require(isinstance(value, str) and value.isascii() and 0 < len(value) <= ((limit + 2) // 3) * 4, error)
    try:
        data = base64.b64decode(value, validate=True)
    except binascii.Error:
        raise ValueError(error) from None
    _require(0 < len(data) <= limit and base64.b64encode(data).decode("ascii") == value, error)
    return data


def _digest(data):
    return hashlib.sha256(data).hexdigest().upper()


def _inspect(data, publisher):
    envelope = _json(data)
    _fields(envelope, "schema", "key", "template", "signature")
    _schema(envelope)
    key = _binary(envelope["key"], 91)
    _require(len(key) == 91 and key.startswith(_SPKI) and _digest(key) == publisher, "Invalid template publisher.")
    payload = _binary(envelope["template"], _MAX_DEFINITION)
    signature = _binary(envelope["signature"], 72)
    _require(len(signature) >= 8, "Invalid template signature.")

    # Verify the original bytes with OpenSSL. Only public values are written to the private temp folder.
    with tempfile.TemporaryDirectory(prefix="custos-verify-") as temp:
        (Path(temp) / "key.der").write_bytes(key)
        (Path(temp) / "signature.der").write_bytes(signature)
        try:
            result = subprocess.run(
                ["openssl", "dgst", "-sha256", "-keyform", "DER", "-verify", "key.der", "-signature", "signature.der"],
                input=payload, cwd=temp, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10,
            )
        except (OSError, subprocess.SubprocessError):
            raise ValueError("OpenSSL could not verify the template package.") from None
    _require(result.returncode == 0, "Invalid template signature.")
    return _definition(payload)


def load_catalog(folder: Path) -> list[dict]:
    """Return reviewed metadata, the verified public definition and the unchanged downloadable bytes."""
    try:
        _require(stat.S_ISDIR(folder.lstat().st_mode) and not any(p.is_symlink() for p in folder.parents),
                 "Expected a local catalog directory without links.")
        catalog = _json(_read(folder / "catalog.json", _MAX_CATALOG))
        _fields(catalog, "schema", "items")
        _schema(catalog)
        items = catalog["items"]
        _require(isinstance(items, list) and len(items) <= _MAX_ITEMS, "Invalid template list.")
        names = {"catalog.json"}
        for item in items:
            _metadata(item)
            filename = item["slug"] + _EXTENSION
            _require(filename not in names, "Duplicate template slug.")
            names.add(filename)
        _require(names == {entry.name for entry in folder.iterdir()}, "Missing or unexpected catalog files.")

        result, ids = [], set()
        for item in items:
            data = _read(folder / (item["slug"] + _EXTENSION), _MAX_PACKAGE)
            _require(_digest(data) == item["sha256"], "Template package hash mismatch.")
            definition = _inspect(data, item["publisher"])
            _require(definition["revision"] == item["revision"], "Template revision mismatch.")
            _require(definition["id"] not in ids, "Duplicate template ID.")
            ids.add(definition["id"])
            result.append({**item, "definition": definition, "data": data})
        return result
    except OSError:
        raise ValueError("Cannot read the template catalog.") from None
