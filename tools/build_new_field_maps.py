"""Prepare two coherent new exploration maps and their walk masks from Dawn map art."""
from pathlib import Path
import sys

import ndspy.rom
from PIL import Image, ImageDraw, ImageFilter
from collections import deque

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from extract_map_objects import file_lookup, render_legacy_map  # noqa: E402

ROM = ROOT / "Digimon World - Dawn (USA).nds"
OUTPUT = ROOT / "assets" / "world-maps"
WORLD = (2560, 1792)


def map_image(files, map_id):
    return render_legacy_map(files, map_id, "a").convert("RGBA")


def road_mask(image):
    # Dawn's sand paths use this palette family; exclude foliage, water, and props.
    rgb = image.convert("RGB")
    pixels = rgb.load()
    mask = Image.new("L", image.size, 0)
    out = mask.load()
    for y in range(image.height):
        for x in range(image.width):
            r, g, b = pixels[x, y]
            if 190 <= r <= 205 and 188 <= g <= 205 and 137 <= b <= 158:
                out[x, y] = 255
    # Smooth tiny gaps in the original path texture without reaching nearby obstacles.
    mask = mask.filter(ImageFilter.MedianFilter(3))
    return mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))


def mask_components(mask):
    width, height = mask.size
    data = bytearray(mask.tobytes())
    seen = bytearray(width * height)
    components = []
    for origin, value in enumerate(data):
        if value == 0 or seen[origin]:
            continue
        seen[origin] = 1
        queue = deque([origin])
        size = 0
        min_x = max_x = origin % width
        min_y = max_y = origin // width
        while queue:
            index = queue.popleft()
            x, y = index % width, index // width
            size += 1
            min_x, max_x = min(min_x, x), max(max_x, x)
            min_y, max_y = min(min_y, y), max(max_y, y)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < width and 0 <= ny < height:
                        ni = ny * width + nx
                        if data[ni] and not seen[ni]:
                            seen[ni] = 1
                            queue.append(ni)
        components.append((size, min_x, min_y, max_x, max_y))
    return sorted(components, reverse=True)


def connected_route(mask, start_tile, goal_tile):
    width, height = mask.size
    data = bytearray(mask.tobytes())
    start = (round(start_tile[0] * width / 80), round(start_tile[1] * height / 56))
    goal = (round(goal_tile[0] * width / 80), round(goal_tile[1] * height / 56))
    def nearest(point):
        x, y = point
        options = [(abs(dx) + abs(dy), (y + dy) * width + x + dx)
                   for dy in range(-3, 4) for dx in range(-3, 4)
                   if 0 <= x + dx < width and 0 <= y + dy < height
                   and data[(y + dy) * width + x + dx]]
        return min(options)[1] if options else None
    source, target = nearest(start), nearest(goal)
    if source is None or target is None:
        return False
    seen = bytearray(width * height)
    seen[source] = 1
    queue = deque([source])
    while queue:
        index = queue.popleft()
        if index == target:
            return True
        x, y = index % width, index // width
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                nx, ny = x + dx, y + dy
                if 0 <= nx < width and 0 <= ny < height:
                    ni = ny * width + nx
                    if data[ni] and not seen[ni]:
                        seen[ni] = 1
                        queue.append(ni)
    return False


def tile_is_walkable(mask, tile):
    x = round(tile[0] * mask.width / 80)
    y = round(tile[1] * mask.height / 56)
    return 0 <= x < mask.width and 0 <= y < mask.height and mask.getpixel((x, y)) > 127


def save_map(files, map_id, slug):
    source = map_image(files, map_id)
    mask_source = road_mask(source)
    if map_id == "72":
        # A wooden footbridge spans the narrow ravine between the two visible trail
        # ends. The collision deck is painted in the same coordinates and width.
        draw = ImageDraw.Draw(source)
        draw.line((270, 158, 270, 237), fill=(53, 44, 32, 255), width=13)
        draw.line((270, 158, 270, 237), fill=(126, 79, 45, 255), width=9)
        draw.line((265, 158, 265, 237), fill=(62, 47, 32, 255), width=2)
        draw.line((275, 158, 275, 237), fill=(62, 47, 32, 255), width=2)
        for y in range(160, 237, 4):
            draw.line((266, y, 274, y), fill=(195, 146, 84, 255), width=1)
            draw.point((264, y), fill=(213, 176, 109, 255))
            draw.point((276, y), fill=(213, 176, 109, 255))
        ImageDraw.Draw(mask_source).line((270, 158, 270, 237), fill=255, width=9)
    arrival, portal = ((20, 40), (65, 12)) if map_id == "70" else ((32, 42), (60, 20))
    if not connected_route(mask_source, arrival, portal):
        raise RuntimeError(f"La caminata de {slug} no conecta llegada {arrival} con portal {portal}.")
    spawns = ([(15,25),(20,40),(25,28),(30,30),(40,25),(50,30),(65,12)]
              if map_id == "70" else [(32,42),(25,42),(35,45),(30,12),(52,18),(60,20),(65,12)])
    blocked_spawns = [point for point in spawns if not tile_is_walkable(mask_source, point)]
    if blocked_spawns:
        raise RuntimeError(f"Hay Digimon fuera de la zona transitable en {slug}: {blocked_spawns}")
    # Nearest-neighbor only: keep the source game's pixel clusters crisp.
    ground = source.resize(WORLD, Image.Resampling.NEAREST)
    mask = mask_source.resize(WORLD, Image.Resampling.NEAREST)
    # Keep every pixel outside the source path blocked. No decorative random props are
    # added by game.js for these authored scenes.
    ground.save(OUTPUT / f"field-{slug}-ground.png", optimize=True)
    mask.convert("RGB").save(OUTPUT / f"field-{slug}-walkmask.png", optimize=True)
    Image.new("RGBA", WORLD, (0, 0, 0, 0)).save(OUTPUT / f"field-{slug}-foreground.png", optimize=True)
    components = mask_components(mask_source)[:4]
    print(f"{slug}: mapa Dawn {map_id}, {ground.width}×{ground.height}; conexión spawn-portal verificada; 7 spawns transitables; áreas={components}")


def main():
    if not ROM.exists():
        raise SystemExit(f"No encuentro la ROM requerida: {ROM.name}")
    files = file_lookup(ndspy.rom.NintendoDSRom.fromFile(str(ROM)))
    save_map(files, "70", "bosque-raices")
    save_map(files, "72", "paso-torrente")


if __name__ == "__main__":
    main()
