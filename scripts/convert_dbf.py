#!/usr/bin/env python3
"""Convert the original whiskies.dbf into app/data/whiskies.json.

Usage:
  pip install dbf
  python scripts/convert_dbf.py path/to/whiskies.dbf
"""

import json
import sys
from pathlib import Path

try:
    from dbf import Table
except ImportError:
    print("Install dbf: pip install dbf")
    sys.exit(1)


def infer_distillery(name: str) -> str:
    known = {
        "The Glenlivet": "The Glenlivet",
        "The Glenallachie": "The Glenallachie",
        "Johnny Walker": "Johnnie Walker",
        "Jack Daniel's": "Jack Daniel's",
        "Jim Beam": "Jim Beam",
        "Ballantine's": "Ballantine's",
        "Chivas Regal": "Chivas Regal",
        "Monkey Shoulder": "Monkey Shoulder",
        "Big Peat": "Big Peat",
        "Port Charlotte": "Port Charlotte",
        "Rock Island": "Rock Island",
        "Scallywag": "Scallywag",
        "Timorous Beastie": "Timorous Beastie",
        "The Legendary Silkie": "The Silkie",
        "The Midnight Silkie": "The Silkie",
        "Old Perth": "Old Perth",
        "Sir Edward's": "Sir Edward's",
        "Woodford Reserve": "Woodford Reserve",
        "Koval": "Koval",
        "Spearhead": "Spearhead",
        "Glencaram": "Glencaram",
        "Cú Bócan": "Cú Bócan",
    }
    for k, v in known.items():
        if name.startswith(k):
            return v
    parts = name.split()
    if parts and parts[0] == "The" and len(parts) > 1:
        return " ".join(parts[:2])
    return parts[0] if parts else name


def main(dbf_path: str) -> None:
    table = Table(dbf_path, codepage="cp1252")
    table.open()
    fields = list(table.field_names)
    records = []
    for rec in table:
        d = {f: getattr(rec, f) for f in fields}
        if isinstance(d.get("NAME"), str):
            d["NAME"] = d["NAME"].strip()
        records.append(d)
    table.close()

    fixes = {
        "Caol": "Caol Ila",
        "Loch": "Loch Lomond",
        "Laphoraig": "Laphroaig",
        "Ardnamurcan": "Ardnamurchan",
    }
    for r in records:
        r["DISTILLERY"] = infer_distillery(r["NAME"])
        if r["DISTILLERY"] in fixes:
            r["DISTILLERY"] = fixes[r["DISTILLERY"]]
        if r["NAME"].startswith("Laphoraig"):
            r["NAME"] = r["NAME"].replace("Laphoraig", "Laphroaig")
        if r["NAME"].startswith("Ardnamurcan"):
            r["NAME"] = r["NAME"].replace("Ardnamurcan", "Ardnamurchan")

    out = Path(__file__).resolve().parent.parent / "app" / "data" / "whiskies.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(records, fh, indent=2, ensure_ascii=False)
    print(f"Wrote {len(records)} records to {out}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python scripts/convert_dbf.py path/to/whiskies.dbf")
        sys.exit(1)
    main(sys.argv[1])
