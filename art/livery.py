"""Validate indexed WMF-003A artwork before embedding it in the offline workshop."""
import json
from pathlib import Path
import re


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate JSON key")
    return result


def collection(path=Path(__file__).with_name("skins.json")):
    raw = path.read_bytes()
    if len(raw) > 500000:
        raise ValueError("Oversized skin pack")
    obj = json.loads(raw.decode(), object_pairs_hook=unique)
    if (type(obj) is not dict or set(obj) != {"format", "skins"} or obj["format"] != "WMF-003A"
            or type(obj["skins"]) is not list or len(obj["skins"]) != 10):
        raise ValueError("Expected ten WMF-003A skins")
    names = set("sample dune porcelain basalt lichen frost oxide".split())
    patterns = set()
    for item in obj["skins"]:
        if type(item) is not dict or set(item) != {"name", "inks", "trim", "roughness", "metalness", "grain", "rows"}:
            raise ValueError("Unexpected skin fields")
        name, inks, rows = item["name"], item["inks"], item["rows"]
        if type(name) is not str or not re.fullmatch("[A-Z][A-Za-z0-9]{2,13}", name) or name.lower() in names:
            raise ValueError("Invalid, reserved or duplicate name")
        names.add(name.lower())
        if (type(inks) is not list or not 3 <= len(inks) <= 6
                or not all(type(c) is str and re.fullmatch("#[0-9a-fA-F]{6}", c) for c in inks + [item["trim"]])
                or len(set(c.lower() for c in inks)) != len(inks) or item["trim"].lower() == inks[0].lower()):
            raise ValueError(f"{name} invalid palette")
        for k, low, high in [("roughness", 30, 95), ("metalness", 0, 60), ("grain", 0, 8)]:
            if type(item[k]) is not int or not low <= item[k] <= high:
                raise ValueError(f"{name} invalid {k}")
        valid = re.compile("[0-" + str(len(inks)-1) + "]{256}")
        if type(rows) is not list or len(rows) != 128 or not all(type(r) is str and valid.fullmatch(r) for r in rows):
            raise ValueError(f"{name} invalid pixels")
        remap = {}
        signature = bytes(remap.setdefault(n, len(remap)) for r in rows for n in r)
        if len(remap) != len(inks) or signature in patterns:
            raise ValueError(f"{name} unused ink or repeated design")
        patterns.add(signature)
    return json.dumps(obj["skins"], separators=(",", ":"))
