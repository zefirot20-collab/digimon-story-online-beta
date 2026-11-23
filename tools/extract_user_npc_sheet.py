"""Extract playable sprite candidates from the user supplied NPC collage."""
from __future__ import annotations

from pathlib import Path
import sys

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "characters" / "user-npc-reference.png"
OUTPUT = ROOT / "assets" / "characters" / "npc-candidates"
TEAL = (0, 128, 128)

# Three 16-pixel or 32-pixel frames across, four 34-pixel facing rows.
TOP = [
    (0, 18), (62, 18), (124, 18), (196, 34), (309, 34),
    (426, 18), (490, 18), (551, 18), (612, 18), (673, 18),
    (736, 18), (798, 18), (861, 18), (921, 18), (984, 18),
    (1047, 18), (1110, 18), (1173, 18),
]
BOTTOM = [
    (0, 18), (63, 18), (124, 18), (180, 18), (236, 18),
    (301, 18), (363, 18), (423, 18), (484, 18), (545, 18),
    (605, 18), (665, 18), (725, 18), (787, 18), (850, 18), (919, 18),
]


def clear_cell_background(image: Image.Image) -> Image.Image:
    """Flood clear flat palette panels from each frame's border, preserving ink."""
    image = image.convert("RGBA")
    pixels = image.load()
    width, height = image.size
    seen: set[tuple[int, int]] = set()
    stack = [(x, y) for x in range(width) for y in (0, height - 1)]
    stack.extend((x, y) for y in range(height) for x in (0, width - 1))
    while stack:
        x, y = stack.pop()
        if (x, y) in seen:
            continue
        seen.add((x, y))
        color = pixels[x, y]
        if color[:3] == TEAL:
            target = color[:3]
        else:
            target = color[:3]
        pixels[x, y] = (*color[:3], 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < width and 0 <= ny < height and (nx, ny) not in seen and pixels[nx, ny][:3] == target:
                stack.append((nx, ny))
    return image


def transparent_crop(sheet: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    cropped = sheet.crop(box).convert("RGBA")
    # Clear the original cyan sheet field in portrait crops as well as isolated panel backgrounds.
    px = cropped.load()
    for y in range(cropped.height):
        for x in range(cropped.width):
            if px[x, y][:3] == TEAL:
                px[x, y] = (0, 0, 0, 0)
    return cropped


def extract_group(sheet: Image.Image, x: int, frame_width: int, row_y: int, category: str, index: int) -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    atlas = Image.new("RGBA", (frame_width * 3, 34 * 4), (0, 0, 0, 0))
    for row in range(4):
        for col in range(3):
            box = (x + col * frame_width, row_y + row * 34, x + (col + 1) * frame_width, row_y + (row + 1) * 34)
            frame = clear_cell_background(sheet.crop(box))
            atlas.alpha_composite(frame, (col * frame_width, row * 34))
    stem = f"npc-{category}-{index:02d}"
    atlas.save(OUTPUT / f"{stem}-walk.png", optimize=True)
    idle = atlas.crop((frame_width, 0, frame_width * 2, 34))
    idle.save(OUTPUT / f"{stem}-idle.png", optimize=True)
    portrait = transparent_crop(sheet, (x, row_y - 38, x + 34, row_y - 2))
    portrait.save(OUTPUT / f"{stem}-portrait.png", optimize=True)


def main() -> None:
    source = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else SOURCE
    sheet = Image.open(source).convert("RGBA")
    if sheet.size != (1227, 386):
        raise ValueError(f"se esperaba collage 1227x386, se recibió {sheet.size}")
    for index, (x, frame_width) in enumerate(TOP, 1):
        extract_group(sheet, x, frame_width, 38, "fila-a", index)
    for index, (x, frame_width) in enumerate(BOTTOM, 1):
        extract_group(sheet, x, frame_width, 248, "fila-b", index)
    print(f"Exportados {len(TOP) + len(BOTTOM)} candidatos en {OUTPUT}")


if __name__ == "__main__":
    main()
