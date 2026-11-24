#!/usr/bin/env python3
"""Slice the SpriteCook 4x4 inventory icon sheet into stable 32px assets."""

from __future__ import annotations

import hashlib
import json
from datetime import date
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/items/item-icons-source.png"
MANIFEST = ROOT / "assets/items/spritecook-assets.json"
ITEMS = [
    "medpatch", "nano-cell", "signal-residue", "breach-core",
    "data-shard", "kernel-chip", "field-vest", "kernel-blade",
    "fiber-vest", "rapid-boots", "data-scanner", "data-bomb",
    "field-serum", "bond-prism", "data-stabilizer", "tracking-beacon",
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    if not SOURCE.is_file():
        raise SystemExit(f"Missing SpriteCook source sheet: {SOURCE}")
    image = Image.open(SOURCE).convert("RGBA")
    if image.size != (128, 128):
        raise SystemExit(f"Expected 128x128 sheet, got {image.size[0]}x{image.size[1]}")

    records = []
    for index, item_id in enumerate(ITEMS):
        column, row = index % 4, index // 4
        box = (column * 32, row * 32, (column + 1) * 32, (row + 1) * 32)
        output = ROOT / f"assets/items/{item_id}.png"
        image.crop(box).save(output, optimize=True)
        records.append({
            "itemId": item_id,
            "file": output.relative_to(ROOT).as_posix(),
            "x": box[0], "y": box[1], "width": 32, "height": 32,
            "sha256": sha256(output),
        })

    metadata = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    metadata["generatedAt"] = date.today().isoformat()
    metadata["sheets"] = [
        {
            "tool": "SpriteCook",
            "projectId": "a041a620-f94b-42c3-868a-0098716725cc",
            "assetId": "33719161-ecd9-4b83-a28f-3dd3e7ba0af3",
            "jobId": "994211a0-0ad6-4f04-ae3f-bfa1d612604f",
            "file": SOURCE.relative_to(ROOT).as_posix(),
            "sha256": sha256(SOURCE), "width": 128, "height": 128,
        }
    ]
    metadata["slices"] = records
    MANIFEST.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(records)} item icons and manifest {MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
