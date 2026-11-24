"""Slice SpriteCook's battle VFX atlas into transparent per-effect PNGs."""

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "assets" / "battle-vfx"
manifest_path = ASSET_DIR / "manifest.json"
manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
layout = manifest["layout"]
atlas_path = ASSET_DIR / manifest["atlas"]

with Image.open(atlas_path) as source:
    atlas = source.convert("RGBA")
    expected = (layout["columns"] * layout["cellWidth"], layout["rows"] * layout["cellHeight"])
    if atlas.size != expected:
        raise SystemExit(f"Expected atlas {expected}, got {atlas.size}")

    for sprite in manifest["sprites"].values():
        cell = sprite["cell"]
        left = (cell % layout["columns"]) * layout["cellWidth"]
        top = (cell // layout["columns"]) * layout["cellHeight"]
        box = (left, top, left + layout["cellWidth"], top + layout["cellHeight"])
        atlas.crop(box).save(ASSET_DIR / sprite["file"], optimize=True)

print(f"Sliced {len(manifest['sprites'])} effects from {atlas_path.name}")
