"""Build the Nexo Central walk mesh from the visible wooden structures.

Coordinates are in the 768x384 source-map image. Each polygon describes a
surface Tamers can stand on; water, cliff faces, roofs, rails, and decoration
are deliberately absent. Keep this geometry alongside the source art so a
future map change can be reviewed against the actual structure.
"""
from pathlib import Path
from collections import deque
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
MAP_DIR = ROOT / "assets" / "world-maps"
SIZE = (768, 384)

# Top faces of the piers and their connecting bridges, traced on the map PNG.
# The thin polygons correspond to the short wooden stairs/ladder transitions.
SURFACES = {
    "west_pier": [(64, 278), (145, 239), (205, 259), (187, 284), (96, 316)],
    "west_bridge": [(181, 264), (235, 231), (257, 242), (200, 278)],
    "west_stairs": [(204, 145), (221, 144), (228, 224), (210, 224)],
    "west_upper_walkway": [(80, 80), (143, 106), (206, 133), (223, 154), (210, 158), (150, 130), (86, 103)],
    "central_control_deck": [(220, 212), (329, 174), (388, 199), (429, 220), (373, 258), (319, 274), (245, 248)],
    "east_stairs": [(415, 157), (433, 154), (441, 226), (422, 228)],
    "east_upper_walkway": [(416, 120), (462, 107), (520, 91), (559, 78), (579, 93), (487, 132), (430, 158)],
    "east_bridge_inner": [(365, 230), (377, 226), (435, 256), (425, 269)],
    "east_mid_pier": [(422, 256), (460, 241), (485, 253), (446, 279)],
    "east_bridge_outer": [(446, 250), (508, 219), (521, 228), (461, 261)],
    "east_station_pier": [(506, 218), (561, 193), (594, 208), (542, 237)],
    "station_stairs": [(568, 178), (592, 164), (609, 177), (586, 207), (575, 200)],
    "train_platform": [(589, 173), (644, 153), (704, 178), (647, 207)],
}

# Footprint blockers on otherwise walkable top faces. These are the bases of
# the tree/planter and the control consoles, not their large painted canopies.
BLOCKERS = {
    "west_tree_base": [(126, 251), (145, 245), (158, 258), (151, 275), (131, 274), (122, 263)],
    "control_console_bases": [(275, 190), (300, 184), (337, 190), (358, 205), (345, 222), (291, 220), (271, 208)],
    "terrace_garden_base": [(550, 74), (577, 66), (601, 89), (593, 111), (565, 113), (548, 96)],
}

def main():
    source = Image.open(MAP_DIR / "nexo-central.png")
    if source.size != SIZE:
        raise SystemExit(f"Expected source map {SIZE}, got {source.size}")
    mask = Image.new("L", SIZE, 0)
    draw = ImageDraw.Draw(mask)
    for points in SURFACES.values():
        draw.polygon(points, fill=255)
    for points in BLOCKERS.values():
        draw.polygon(points, fill=0)

    # Keep steps narrow: opening their edge by more than the player footprint
    # would allow a Tamer to clip onto the rock face or water beside them.
    mask.save(MAP_DIR / "nexo-central-walkmask.png", optimize=True)

    preview = source.convert("RGBA")
    overlay = Image.new("RGBA", SIZE, (0, 0, 0, 0))
    overlay.putalpha(mask.point(lambda value: 88 if value else 0))
    overlay_pixels = overlay.load()
    for y in range(SIZE[1]):
        for x in range(SIZE[0]):
            if mask.getpixel((x, y)):
                overlay_pixels[x, y] = (255, 242, 70, 100)
    preview = Image.alpha_composite(preview, overlay)
    labels = {
        "SPAWN": (355, 245), "ARCHIVE": (307, 243), "WORKSHOP": (390, 231),
        "MIRA": (170, 278), "NARA": (130, 287), "TARO": (552, 218),
        "MASARU": (410, 215), "TRAIN": (660, 190),
    }
    marker = ImageDraw.Draw(preview)
    for name, (x, y) in labels.items():
        marker.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(240, 20, 20, 255))
        marker.text((x + 5, y - 7), name, fill=(255, 255, 255, 255), stroke_width=1, stroke_fill=(0, 0, 0, 255))
    preview.resize((1152, 576), Image.Resampling.NEAREST).convert("RGB").save(ROOT / "_out_test" / "nexo-walkmesh-review.png")

    # Fail early if a gameplay anchor is outside its corresponding structure.
    samples = {"spawn": (355, 245), "archive": (307, 243), "workshop": (390, 231),
               "Mira": (170, 278), "Nara": (130, 287), "Taro": (552, 218),
               "Daimon Masaru": (410, 215), "train": (660, 190),
               "west upper walkway": (150, 118), "east upper walkway": (480, 111),
               "west stairs": (214, 190), "east stairs": (427, 190),
               "station stairs": (590, 190)}
    def supports(point):
        x, y = point
        return all(mask.getpixel((x + dx, y + dy)) > 0 for dx, dy in [(0, 0), (-3, 1), (3, 1), (0, 4)])
    bad = [name for name, point in samples.items() if not supports(point)]
    forbidden = [(25, 250), (250, 300), (480, 300), (730, 220), (730, 166),
                 (655, 240), (390, 300), (40, 90), (140, 260), (310, 205), (470, 200)]
    bad += [f"blocked area leaked at {point}" for point in forbidden if supports(point)]
    for name in ("Mira", "Nara", "Taro", "Daimon Masaru"):
        x, y = samples[name]
        if not all(supports((x, y + dy)) for dy in (-3, 0, 3)):
            bad.append(f"{name} bob animation leaves the walk mesh")
    # Verify that the spawn, service doors, NPCs, stairs, and train are all
    # connected through the same foot-safe walk mesh, not just painted white.
    safe = bytearray(SIZE[0] * SIZE[1])
    for y in range(1, SIZE[1] - 5):
        for x in range(3, SIZE[0] - 3):
            if supports((x, y)):
                safe[y * SIZE[0] + x] = 1
    start = samples["spawn"][1] * SIZE[0] + samples["spawn"][0]
    reached = bytearray(len(safe))
    reached[start] = 1
    queue = deque([start])
    while queue:
        index = queue.popleft()
        x, y = index % SIZE[0], index // SIZE[0]
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == 0 and dy == 0:
                    continue
                nx, ny = x + dx, y + dy
                if not (0 <= nx < SIZE[0] and 0 <= ny < SIZE[1]):
                    continue
                neighbor = ny * SIZE[0] + nx
                if safe[neighbor] and not reached[neighbor]:
                    reached[neighbor] = 1
                    queue.append(neighbor)
    bad += [f"{name} is disconnected from spawn" for name, (x, y) in samples.items()
            if not reached[y * SIZE[0] + x]]
    if bad:
        raise SystemExit("Walk mesh anchor check failed: " + ", ".join(bad))
    print(f"Wrote {MAP_DIR / 'nexo-central-walkmask.png'}; {len(samples)} connected surfaces/destinations and {len(forbidden)} blocked points checked.")

if __name__ == "__main__":
    main()
