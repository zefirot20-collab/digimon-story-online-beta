"""Create a small, reusable set of transparent pixel-art map props for the editor."""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "map-objects" / "custom"
SCALE = 4
SIZE = 16

COLORS = {
    "shadow": (28, 36, 29, 255), "outline": (48, 48, 31, 255),
    "wood_dark": (83, 56, 36, 255), "wood": (132, 82, 45, 255),
    "wood_light": (190, 143, 82, 255), "wood_glint": (222, 179, 108, 255),
    "leaf_dark": (28, 79, 53, 255), "leaf": (50, 143, 85, 255),
    "leaf_light": (94, 200, 112, 255), "cyan_dark": (31, 113, 118, 255),
    "cyan": (62, 191, 186, 255), "cyan_light": (179, 247, 213, 255),
    "stone_dark": (65, 78, 66, 255), "stone": (119, 138, 112, 255),
    "stone_light": (183, 190, 143, 255),
}


def sprite(name, draw_fn):
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(image))
    image.resize((SIZE * SCALE, SIZE * SCALE), Image.Resampling.NEAREST).save(OUTPUT / name, optimize=True)


def bridge(draw):
    C = COLORS
    draw.ellipse((2, 13, 13, 15), fill=C["shadow"])
    draw.rectangle((2, 1, 4, 14), fill=C["wood_dark"])
    draw.rectangle((11, 1, 13, 14), fill=C["wood_dark"])
    draw.rectangle((4, 2, 11, 14), fill=C["wood"])
    draw.line((5, 2, 10, 2), fill=C["wood_light"])
    for y in range(4, 14, 2):
        draw.line((5, y, 10, y), fill=C["wood_dark"])
        draw.point((5, y + 1), fill=C["wood_glint"])
        draw.point((10, y + 1), fill=C["wood_light"])
    draw.line((2, 1, 4, 1), fill=C["wood_glint"])
    draw.line((11, 1, 13, 1), fill=C["wood_glint"])


def sign(draw):
    C = COLORS
    draw.ellipse((4, 13, 12, 15), fill=C["shadow"])
    draw.rectangle((7, 6, 8, 14), fill=C["wood_dark"])
    draw.rectangle((2, 2, 13, 8), fill=C["wood_dark"])
    draw.rectangle((3, 3, 12, 7), fill=C["wood"])
    draw.line((4, 3, 11, 3), fill=C["wood_glint"])
    draw.rectangle((5, 5, 10, 5), fill=C["wood_light"])
    draw.point((7, 6), fill=C["cyan_light"])
    draw.line((7, 9, 8, 9), fill=C["wood_light"])


def crystal(draw):
    C = COLORS
    draw.ellipse((3, 13, 13, 15), fill=C["shadow"])
    draw.polygon([(7, 1), (10, 4), (11, 10), (8, 13), (4, 10), (5, 4)], fill=C["cyan_dark"])
    draw.polygon([(7, 2), (9, 4), (8, 10), (6, 9), (6, 4)], fill=C["cyan"])
    draw.polygon([(7, 2), (8, 4), (7, 6), (6, 4)], fill=C["cyan_light"])
    draw.line((5, 11, 10, 11), fill=C["leaf_light"])


def crate(draw):
    C = COLORS
    draw.ellipse((2, 12, 14, 15), fill=C["shadow"])
    draw.rectangle((2, 3, 13, 12), fill=C["wood_dark"])
    draw.rectangle((3, 4, 12, 11), fill=C["wood"])
    for x in (4, 7, 10):
        draw.rectangle((x, 4, x + 1, 11), fill=C["wood_light"] if x == 7 else C["wood"])
        draw.line((x, 4, x, 11), fill=C["wood_dark"])
    draw.line((3, 5, 12, 5), fill=C["wood_glint"])
    draw.line((3, 10, 12, 10), fill=C["wood_dark"])


def trail_rock(draw):
    C = COLORS
    draw.ellipse((2, 12, 14, 15), fill=C["shadow"])
    draw.polygon([(3, 10), (4, 6), (7, 4), (11, 5), (13, 9), (11, 12), (5, 12)], fill=C["stone_dark"])
    draw.polygon([(4, 9), (5, 6), (8, 5), (10, 6), (9, 9), (6, 10)], fill=C["stone"])
    draw.line((5, 6, 8, 5), fill=C["stone_light"])
    draw.point((10, 9), fill=C["stone_light"])
    draw.rectangle((8, 3, 9, 4), fill=C["leaf"])


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for filename, draw_fn in [
        ("bridge-planks.png", bridge), ("route-sign.png", sign),
        ("signal-crystal.png", crystal), ("supply-crate.png", crate),
        ("trail-stone.png", trail_rock),
    ]:
        sprite(filename, draw_fn)
    print(f"Listos 5 objetos transparentes en {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
