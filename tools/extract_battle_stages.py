"""Export the transparent tile-map layers used by the Dawn battle screens."""
from __future__ import annotations

import sys
from pathlib import Path

import ndspy.rom

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from dsx import compression as comp, nitro2d as g2  # noqa: E402

ROM = ROOT / "Digimon World - Dawn (USA).nds"
OUTPUT = ROOT / "assets" / "battle-stages"
STAGES = {
    "b_hani00": "dawn_training_arena.png",
}
FIELD_SCENES = {
    "10a": "data_meadow.png",
    "15a": "kernel_ruins.png",
    "36a": "corrupt_forest.png",
    "18a": "command_harbor.png",
}


def load_file(rom: ndspy.rom.NintendoDSRom, name: str) -> bytes:
    packed = bytes(rom.getFileByName(name))
    return comp.try_decompress(packed) or packed


def main() -> None:
    rom = ndspy.rom.NintendoDSRom.fromFile(str(ROM))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for source, target in STAGES.items():
        ncgr = g2.read_ncgr(load_file(rom, f"dat/bg/{source}.NCGR"))
        nclr = g2.read_nclr(load_file(rom, f"dat/bg/{source}.NCLR"))
        nscr = g2.read_nscr(load_file(rom, f"dat/bg/{source}.NSCR"))
        image = g2.render_nscr(nscr, ncgr, nclr, background=(0, 0, 0, 0))
        image.save(OUTPUT / target, optimize=True)
        print(f"{source}: {image.width}x{image.height} -> {OUTPUT / target}")
    # Battle-map packages contain four DS screen panels in one tilemap.
    # The upper-left 256x128 panel is the clean arena plate used by the web combat view.
    for source, target in FIELD_SCENES.items():
        ncgr = g2.read_ncgr(load_file(rom, f"dat/btmap/{source}c"))
        nclr = g2.read_nclr(load_file(rom, f"dat/btmap/{source}p"))
        nscr = g2.read_nscr(load_file(rom, f"dat/btmap/{source}s"))
        atlas = g2.render_nscr(nscr, ncgr, nclr, background=(0, 0, 0, 255))
        image = atlas.crop((0, 0, atlas.width // 2, atlas.height // 2))
        image.save(OUTPUT / target, optimize=True)
        print(f"{source}: {image.width}x{image.height} -> {OUTPUT / target}")


if __name__ == "__main__":
    main()
