"""Build reusable 64px map-piece atlases from the local Digimon DS ROMs."""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

import ndspy.rom
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from dsx import compression as comp, containers as cont, nitro2d as g2  # noqa: E402

OUTPUT = ROOT / "assets" / "map-objects"
CELL = 64
ATLAS_COLUMNS = 16
ATLAS_ROWS = 16
ATLAS_SIZE = CELL * ATLAS_COLUMNS
PAK_GAMES = {
    "lost_evolution": "Digimon Story - Lost Evolution [NDS] Español.nds",
    "super_xros_wars": "5611_-_Digimon_Story_Super_Xros_Wars_Red_JPN_NDS-HR.nds",
}
NAMED_MAP_GAMES = {
    "world_ds": "Digimon World DS (USA).nds",
    "dawn": "Digimon World - Dawn (USA).nds",
    "dusk": "Digimon World - Dusk (USA).nds",
}


def decoded(data: bytes) -> bytes:
    return comp.try_decompress(data) or data


def normalized(data: bytes, magic: bytes) -> bytes:
    result = decoded(data)
    offset = result.find(magic, 0, 16)
    if offset < 0:
        raise ValueError(f"no contiene {magic!r} al inicio del recurso")
    return result[offset:]


def file_lookup(rom: ndspy.rom.NintendoDSRom) -> dict[str, bytes]:
    result: dict[str, bytes] = {}
    for index in range(len(rom.files)):
        try:
            name = rom.filenames.filenameOf(index) or ""
        except (IndexError, ValueError):
            continue
        if name:
            result[name.replace("\\", "/").lower()] = bytes(rom.files[index])
    return result


def render_legacy_map(files: dict[str, bytes], map_id: str, layer: str) -> Image.Image:
    base = next((name for name in files if name.endswith(f"/{map_id}{layer}.c")), None)
    if base is None:
        raise KeyError(map_id)
    stem = base[:-1]
    graphics, palette, screen = (decoded(files[stem + ext]) for ext in ("c", "p", "s"))
    width, height = int.from_bytes(screen[0:2], "little"), int.from_bytes(screen[2:4], "little")
    if not width or not height or width > 4096 or height > 4096:
        raise ValueError(f"tamaño de mapa inválido: {map_id}{layer}")
    colors = [g2.bgr555_to_rgba(int.from_bytes(palette[offset:offset + 2], "little"))
              for offset in range(4, len(palette) - 1, 2)]
    tiles = [graphics[offset:offset + 32] for offset in range(4, len(graphics) - 31, 32)]
    entries = [int.from_bytes(screen[offset:offset + 2], "little")
               for offset in range(4, len(screen) - 1, 2)]
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    pixels = image.load()
    tiles_wide = width // 8
    for index, entry in enumerate(entries):
        tile_index = entry & 0x03FF
        if tile_index >= len(tiles):
            continue
        tile = g2.tile_to_pixels(tiles[tile_index], 4)
        if entry & 0x0400:
            tile = [row[::-1] for row in tile]
        if entry & 0x0800:
            tile = tile[::-1]
        palette_index = ((entry >> 12) & 0x0F) * 16
        left, top = (index % tiles_wide) * 8, (index // tiles_wide) * 8
        for y, row in enumerate(tile):
            for x, color_index in enumerate(row):
                if color_index and palette_index + color_index < len(colors):
                    pixels[left + x, top + y] = colors[palette_index + color_index]
    return image


def rendered_pak_maps(rom: ndspy.rom.NintendoDSRom, files: dict[str, bytes]):
    components = [files.get(name) for name in ("map_ncgr.pak", "map_nclr.pak", "map_nscr.pak")]
    if any(item is None for item in components):
        return
    try:
        packs = [cont.parse_pak(decoded(item)) for item in components]
    except Exception as error:
        print(f"  no pude abrir los bancos MAP: {error}", flush=True)
        return
    count = min(map(len, packs))
    for index in range(count):
        try:
            ncgr = g2.read_ncgr(normalized(packs[0].entries[index].data, b"RGCN"))
            nclr = g2.read_nclr(normalized(packs[1].entries[index].data, b"RLCN"))
            nscr = g2.read_nscr(normalized(packs[2].entries[index].data, b"RCSN"))
            yield str(index), "base", g2.render_nscr(nscr, ncgr, nclr, background=(0, 0, 0, 0))
        except Exception:
            continue


def map_id_list(files: dict[str, bytes]) -> list[str]:
    ids = set()
    for name in files:
        match = re.search(r"/([^/]+)a\.c$", name)
        if match:
            ids.add(match.group(1))
    return sorted(ids)


def legacy_map_images(files: dict[str, bytes]):
    for map_id in map_id_list(files):
        for layer in ("a", "b"):
            try:
                yield map_id, layer, render_legacy_map(files, map_id, layer)
            except (KeyError, ValueError, IndexError):
                continue


def collect_tiles(game: str, sources):
    unique: dict[bytes, dict] = {}
    for map_id, layer, image in sources:
        image = image.convert("RGBA")
        for top in range(0, image.height, CELL):
            for left in range(0, image.width, CELL):
                crop = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
                crop.alpha_composite(image.crop((left, top, left + CELL, top + CELL)), (0, 0))
                if crop.getchannel("A").getbbox() is None:
                    continue
                pixels = crop.tobytes()
                key = hashlib.blake2b(pixels, digest_size=16).digest()
                if key not in unique:
                    unique[key] = {"pixels": pixels, "sourceMap": map_id, "layer": layer}
    if not unique:
        return []
    cells = list(unique.values())
    OUTPUT.joinpath(game).mkdir(parents=True, exist_ok=True)
    atlas_records = []
    per_atlas = ATLAS_COLUMNS * ATLAS_ROWS
    for atlas_number, start in enumerate(range(0, len(cells), per_atlas), 1):
        subset = cells[start:start + per_atlas]
        columns = min(ATLAS_COLUMNS, len(subset))
        rows = (len(subset) + columns - 1) // columns
        atlas = Image.new("RGBA", (columns * CELL, rows * CELL), (0, 0, 0, 0))
        objects = []
        for local_index, entry in enumerate(subset):
            x, y = local_index % columns, local_index // columns
            tile = Image.frombytes("RGBA", (CELL, CELL), entry["pixels"])
            atlas.alpha_composite(tile, (x * CELL, y * CELL))
            objects.append({"index": local_index, "sourceMap": entry["sourceMap"], "layer": entry["layer"]})
        relative = f"{game}/map-objects-{atlas_number:03d}.png"
        atlas.save(OUTPUT / relative, optimize=True)
        atlas_records.append({"game": game, "path": f"/assets/map-objects/{relative}", "name": f"{game.replace('_', ' ').title()} · piezas {atlas_number:03d}", "cellSize": CELL, "columns": columns, "rows": rows, "count": len(subset), "objects": objects})
    print(f"  {game}: {len(cells)} piezas únicas en {len(atlas_records)} atlas", flush=True)
    return atlas_records


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    catalog = []
    for game, filename in {**PAK_GAMES, **NAMED_MAP_GAMES}.items():
        rom_path = ROOT / filename
        if not rom_path.exists():
            print(f"Omitido: falta {filename}", flush=True)
            continue
        print(f"Leyendo {filename}", flush=True)
        rom = ndspy.rom.NintendoDSRom.fromFile(str(rom_path))
        files = file_lookup(rom)
        if game in PAK_GAMES:
            sources = rendered_pak_maps(rom, files)
            catalog.extend(collect_tiles(game, sources))
            continue
        catalog.extend(collect_tiles(game, legacy_map_images(files)))
    (OUTPUT / "catalog.json").write_text(json.dumps({"cellSize": CELL, "atlases": catalog}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Catálogo listo: {len(catalog)} atlas en {OUTPUT.relative_to(ROOT)}", flush=True)


if __name__ == "__main__":
    main()
