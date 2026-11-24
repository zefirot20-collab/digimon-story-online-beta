"""Export selected Dawn town, station, and interior maps from original tile layers."""
from __future__ import annotations

import sys
from pathlib import Path
import struct

import ndspy.rom
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from dsx import compression as comp  # noqa: E402
from dsx.nitro2d import bgr555_to_rgba, tile_to_pixels  # noqa: E402

ROM_PATH = ROOT / "Digimon World - Dawn (USA).nds"
OUTPUT_DIR = ROOT / "assets" / "world-maps"


def export_layer(rom: ndspy.rom.NintendoDSRom, map_id: str, layer: str) -> Image.Image:
    def load(extension: str) -> bytes:
        raw = bytes(rom.getFileByName(f"dat/map/{map_id}{layer}.{extension}"))
        return comp.try_decompress(raw) or raw

    graphics, palette, screen = load("c"), load("p"), load("s")
    width, height = struct.unpack_from("<HH", screen, 0)
    colors = [bgr555_to_rgba(struct.unpack_from("<H", palette, offset)[0])
              for offset in range(4, len(palette) - 1, 2)]
    tiles = [graphics[offset:offset + 32]
             for offset in range(4, len(graphics) - 31, 32)]
    entries = struct.unpack_from(f"<{(len(screen) - 4) // 2}H", screen, 4)
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    pixels = image.load()
    tiles_wide = width // 8
    for screen_index, entry in enumerate(entries):
        tile_index = entry & 0x03FF
        if tile_index >= len(tiles):
            continue
        tile = tile_to_pixels(tiles[tile_index], 4)
        if entry & 0x0400:
            tile = [row[::-1] for row in tile]
        if entry & 0x0800:
            tile = tile[::-1]
        palette_index = ((entry >> 12) & 0x0F) * 16
        left, top = (screen_index % tiles_wide) * 8, (screen_index // tiles_wide) * 8
        for y, row in enumerate(tile):
            for x, color_index in enumerate(row):
                if color_index == 0:
                    continue
                index = palette_index + color_index
                if index < len(colors):
                    pixels[left + x, top + y] = colors[index]
    return image


def clear_black_transparency(image: Image.Image) -> None:
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            red, green, blue, alpha = pixels[x, y]
            if alpha and red == green == blue == 0:
                pixels[x, y] = (0, 0, 0, 0)


def export_map(rom: ndspy.rom.NintendoDSRom, map_id: str, output_name: str) -> None:
    map_base, map_roof = export_layer(rom, map_id, "a"), export_layer(rom, map_id, "b")
    if map_base.size != map_roof.size:
        raise SystemExit(f"Las capas {map_id}a/{map_id}b no coinciden: {map_base.size} y {map_roof.size}")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    clear_black_transparency(map_base)
    clear_black_transparency(map_roof)
    if map_id == "10":
        map_base.save(OUTPUT_DIR / "nexo-central-ground.png", optimize=True)
        map_roof.save(OUTPUT_DIR / "nexo-central-foreground.png", optimize=True)
    map_base.alpha_composite(map_roof)
    output = OUTPUT_DIR / output_name
    output.parent.mkdir(parents=True, exist_ok=True)
    map_base.save(output, optimize=True)
    print(f"Dawn {map_id}a+{map_id}b -> {output.relative_to(ROOT)} ({map_base.width}x{map_base.height})")


def main() -> None:
    if not ROM_PATH.exists():
        raise SystemExit(f"No se encontró la ROM local requerida: {ROM_PATH.name}")
    rom = ndspy.rom.NintendoDSRom.fromFile(str(ROM_PATH))
    for map_id, output_name in [
        ("10", "nexo-central.png"),
        ("16", "plaza-de-tamers.png"),
        ("6", "interior-casa.png"),
        ("7", "interior-taller.png"),
    ]:
        export_map(rom, map_id, output_name)


if __name__ == "__main__":
    main()
