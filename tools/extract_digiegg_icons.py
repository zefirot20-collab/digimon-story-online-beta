from __future__ import annotations

from collections import deque
from pathlib import Path
import shutil

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(r"C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-459009f8-408b-4ae4-9713-57331ff3852b.png")
OUT = ROOT / "assets" / "digieggs"
BACKGROUND = {(0, 128, 128), (104, 248, 152)}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SOURCE, OUT / "reference-sheet.png")
    sheet = Image.open(SOURCE).convert("RGBA")
    cell_pitch, cell_h, cell_size = 34, 34, 32
    # First three columns are the simple egg animation. Use its middle pose.
    for row, element in enumerate(("Fuego", "Tierra", "Planta", "Agua", "Hielo", "Oscuridad", "Luz", "Acero")):
        left, top = 2 + cell_pitch, 2 + row * cell_h
        right, bottom = left + cell_size, top + cell_size
        icon = sheet.crop((left, top, right, bottom))
        pixels = icon.load()
        width, height = icon.size
        todo = deque()
        for x in range(width):
            todo.append((x, 0)); todo.append((x, height - 1))
        for y in range(height):
            todo.append((0, y)); todo.append((width - 1, y))
        seen = set()
        while todo:
            x, y = todo.popleft()
            if not (0 <= x < width and 0 <= y < height) or (x, y) in seen or pixels[x, y][:3] not in BACKGROUND:
                continue
            seen.add((x, y))
            pixels[x, y] = (0, 0, 0, 0)
            todo.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
        bbox = icon.getchannel("A").getbbox()
        if bbox:
            icon = icon.crop(bbox)
        icon.save(OUT / f"egg-{element.lower()}.png", optimize=True)
    print(f"8 íconos de Digiegg extraídos en {OUT}")


if __name__ == "__main__":
    main()
