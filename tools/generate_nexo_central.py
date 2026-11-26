"""Centro de Tamers (Nexo Central), generado tile por tile desde cero.

Mapa en tiles de 16 px (72 x 36 tiles = 1152 x 576 px). Arte y máscara de colisión
salen del mismo mapa de tiles, así que no pueden desalinearse. En game.js,
HUB_SCALE = 1.5 y las constantes HUB_* usan las mismas coordenadas locales (px).

Salida:
  assets/world-maps/nexo-central.png           arte completo (opaco)
  assets/world-maps/nexo-central-walkmask.png  R=255 caminable, 0 bloqueado

Uso: python3 tools/generate_nexo_central.py   (requiere Pillow y numpy)
"""
import math
import os
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = 16
COLS, ROWS = 72, 36
W, H = COLS * T, ROWS * T

# Paleta (estilo DS: colores planos, muy saturados, contornos oscuros).
OUTLINE = (34, 26, 46)
WATER = [(40, 112, 196), (50, 128, 214), (34, 96, 178)]
FOAM = (236, 250, 255)
SHORE = (168, 226, 255)
GRASS = [(96, 190, 84), (86, 178, 76), (108, 202, 96)]
GRASS_DARK = (52, 132, 60)
GRASS_LIGHT = (150, 226, 110)
SAND = [(233, 205, 148), (224, 194, 136)]
SAND_EDGE = (150, 112, 70)
STONE = [(196, 204, 212), (186, 194, 204), (206, 214, 222)]
GROUT = (150, 160, 172)
WOOD = [(170, 116, 66), (158, 106, 60)]
WOOD_GAP = (110, 74, 42)

# Geometría en px (múltiplos de 16 para que caiga en la cuadrícula).
CX, CY, RX, RY = 576, 304, 544, 256        # isla
PLAZA = (576, 304, 112)                    # cx, cy, radio
FOUNTAIN = (576, 304, 24)
BUILDINGS = {                              # x0, y0, x1, y1 (px, bloqueados)
    "archivo": (208, 224, 336, 320),
    "taller": (768, 304, 896, 384),
    "estacion": (832, 160, 960, 208),
}
PIER = (544, 416, 608, 512)
PATHS = [                                   # polilíneas en px, ancho 32
    [(448, 304), (368, 320), (288, 352)],
    [(704, 304), (752, 336), (832, 416)],
    [(640, 240), (752, 232), (928, 232)],
    [(576, 384), (576, 480)],
]

# Puntos de interés en px. Deben coincidir con HUB_* en game.js.
SPAWN = (576, 384)
TRAIN = (928, 232)
ARCHIVO_POI = (288, 352)
TALLER_POI = (848, 416)
IRIS = (576, 208)
TARO = (896, 432)
MIRA = (304, 368)
NARA = (256, 384)
NAMEPLATE = (576, 160)
MASARU_ROUTE = [(512, 240), (496, 256), (480, 272), (464, 272)]


def island_d(x, y):
    ang = math.atan2((y - CY) / RY, (x - CX) / RX)
    edge = 1 + 0.035 * math.sin(7 * ang) + 0.02 * math.sin(13 * ang + 1)
    return math.hypot((x - CX) / RX, (y - CY) / RY) / edge


def hash01(x, y, salt=0):
    v = (x * 73856093) ^ (y * 19349663) ^ (salt * 83492791)
    v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((v ^ (v >> 16)) & 0xFFFF) / 0xFFFF


def in_rect(x, y, r):
    return r[0] <= x < r[2] and r[1] <= y < r[3]


def in_circle(x, y, c):
    return math.hypot(x - c[0], y - c[1]) <= c[2]


def dist_seg(x, y, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - (ax + dx * t), y - (ay + dy * t))


def on_path(x, y, half=16):
    return any(dist_seg(x, y, *a, *b) <= half
               for line in PATHS for a, b in zip(line, line[1:]))


def tile_center(c, r):
    return c * T + T / 2, r * T + T / 2


# ---------- Mapa en tiles ----------
def build_tiles():
    """Cada celda: 'w' agua, 'l' pasto, 's' arena, 'p' plaza, 'd' muelle, 'b' bloqueado, 't' árbol, 'f' fuente."""
    grid = [["w"] * COLS for _ in range(ROWS)]
    for r in range(ROWS):
        for c in range(COLS):
            x, y = tile_center(c, r)
            if in_rect(x, y, PIER):
                grid[r][c] = "d"
                continue
            if island_d(x, y) >= .97:
                continue
            if any(in_rect(x, y, b) for b in BUILDINGS.values()):
                grid[r][c] = "b"
            elif in_circle(x, y, FOUNTAIN):
                grid[r][c] = "f"
            elif in_rect(x, y, (PLAZA[0] - 112, PLAZA[1] - 88, PLAZA[0] + 112, PLAZA[1] + 88)):
                grid[r][c] = "p"
            elif on_path(x, y):
                grid[r][c] = "s"
            else:
                grid[r][c] = "l"
    # Árboles: sobre la grilla, con hash, lejos de caminos, plaza y edificios.
    for r in range(1, ROWS - 1):
        for c in range(1, COLS - 1):
            if grid[r][c] != "l" or hash01(c, r, 3) > .16:
                continue
            x, y = tile_center(c, r)
            if island_d(x, y) > .8 or y > H - 120:
                continue
            near = any(in_rect(x, y, (b[0] - 28, b[1] - 28, b[2] + 28, b[3] + 28)) for b in BUILDINGS.values())
            if near or on_path(x, y, half=40) or in_circle(x, y, (PLAZA[0], PLAZA[1], PLAZA[2] + 40)):
                continue
            if in_rect(x, y, (TRAIN[0] - 80, TRAIN[1] - 40, TRAIN[0] + 96, TRAIN[1] + 40)):
                continue
            if in_rect(x, y, (NAMEPLATE[0] - 70, NAMEPLATE[1] - 30, NAMEPLATE[0] + 70, NAMEPLATE[1] + 30)):
                continue
            if in_rect(x, y, (SPAWN[0] - 40, SPAWN[1] - 40, SPAWN[0] + 40, SPAWN[1] + 40)):
                continue
            grid[r][c] = "t"
    return grid


WALKABLE = set("lspd")


def build_walkmask(grid):
    mask = np.zeros((H, W), dtype=np.uint8)
    for r in range(ROWS):
        for c in range(COLS):
            if grid[r][c] in WALKABLE:
                mask[r * T:(r + 1) * T, c * T:(c + 1) * T] = 255
    return mask


# ---------- Sprites del juego (sólo assets existentes) ----------
TT = os.path.join(ROOT, "assets", "terrain-tiles")
ZA = os.path.join(ROOT, "assets", "world-maps", "zone-art")
MO = os.path.join(ROOT, "assets", "map-objects")
CUSTOM = os.path.join(MO, "custom")


def _load(path):
    return Image.open(path).convert("RGBA")


GRASS_T = [_load(os.path.join(TT, "grass-%d.png" % i)) for i in range(1, 5)]
SAND_T = [_load(os.path.join(TT, "sand-%d.png" % i)) for i in range(1, 5)]
STONE_T = [_load(os.path.join(TT, "stone-light-%d.png" % i)) for i in range(1, 4)]
# Agua lisa: región azul pura del atlas world_ds (map-objects-001).
WATER_T = _load(os.path.join(MO, "world_ds", "map-objects-001.png")).crop((0, 512, T, 512 + T))


def zart(name, scale=1, folder=ZA):
    im = _load(os.path.join(folder, name + ".png"))
    if scale != 1:
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    return im


def tile_from(textures, c, r, salt):
    """Recorte de 16x16 de una textura de 64 px; la textura cambia por bloque de 4x4 tiles."""
    src = textures[int(hash01(c // 4, r // 4, salt) * len(textures)) % len(textures)]
    ox = (c % 4) * T
    oy = (r % 4) * T
    return src.crop((ox, oy, ox + T, oy + T))


def new_layer():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def place(base, layer):
    base.alpha_composite(layer)


def sprite_at(base, sprite, x, y):
    layer = new_layer()
    layer.paste(sprite, (int(x), int(y)), sprite)
    place(base, layer)


def draw_ground(img, c, r, grid):
    k = grid[r][c]
    x0, y0 = c * T, r * T
    if k == "w":
        img.paste(WATER_T.convert("RGB"), (x0, y0))
    elif k in ("l", "t", "b"):
        img.paste(tile_from(GRASS_T, c, r, 5).convert("RGB"), (x0, y0))
    elif k in ("s", "d"):
        img.paste(tile_from(SAND_T, c, r, 7).convert("RGB"), (x0, y0))
    elif k in ("p", "f"):
        img.paste(tile_from(STONE_T, c, r, 13).convert("RGB"), (x0, y0))


def build_art(grid):
    img = Image.new("RGB", (W, H), WATER_T.convert("RGB").getpixel((0, 0)))
    for r in range(ROWS):
        for c in range(COLS):
            draw_ground(img, c, r, grid)
    base = img.convert("RGBA")

    # Muelle: tablones de puente del juego apilados sobre la franja del muelle.
    bridge = zart("bridge-planks", folder=CUSTOM)
    px0, py0, px1, py1 = PIER
    y = py0
    while y < py1:
        sprite_at(base, bridge, (px0 + px1) // 2 - bridge.width // 2, y)
        y += bridge.height

    # Decoración suelta (no bloquea): flores, pasto y piedras sobre pasto libre.
    flower = zart("flower-patch")
    tuft = zart("grass-tuft")
    rock = zart("field-rock")
    for r in range(ROWS):
        for c in range(COLS):
            if grid[r][c] != "l":
                continue
            x0, y0 = c * T, r * T
            near = any(b[0] - 24 <= x0 + 8 <= b[2] + 24 and b[1] - 24 <= y0 + 8 <= b[3] + 24
                       for b in BUILDINGS.values())
            if near:
                continue
            h = hash01(c, r, 31)
            if h > .93:
                sprite_at(base, rock, x0 - 8, y0 - 4)
            elif h > .84:
                sprite_at(base, flower, x0 - 6, y0 - 6)
            elif h > .76:
                sprite_at(base, tuft, x0 - 4, y0 - 4)

    # Bancos de la plaza (tablones del juego) y faroles (balizas del juego).
    dock = zart("dock-planks")
    for bx, by in [(PLAZA[0] - 64, PLAZA[1] + 72), (PLAZA[0] + 64, PLAZA[1] + 72)]:
        sprite_at(base, dock, bx - dock.width // 2, by - dock.height // 2)
    beacon = zart("data-beacon")
    for lx, ly in [(PLAZA[0] - 96, PLAZA[1] - 48), (PLAZA[0] + 96, PLAZA[1] - 48),
                   (PLAZA[0] - 96, PLAZA[1] + 48), (PLAZA[0] + 96, PLAZA[1] + 48)]:
        sprite_at(base, beacon, lx - beacon.width // 2, ly + 8 - beacon.height)

    # Árboles y casas en orden de profundidad (sprites del juego).
    trees = [zart("tree-meadow-1"), zart("tree-meadow-2"), zart("tree-meadow-3")]
    house_src = {"archivo": "house-meadow", "taller": "house-city", "estacion": "house-harbor"}
    objs = []
    for name, rect in BUILDINGS.items():
        objs.append((rect[3], "house", name, rect))
    for r in range(ROWS):
        for c in range(COLS):
            if grid[r][c] == "t":
                objs.append((r * T + T + 4, "tree", None, (c * T, r * T)))
    objs.sort(key=lambda o: o[0])
    for _, kind, name, data in objs:
        if kind == "tree":
            tx, ty = data
            spr = trees[int(hash01(tx, ty, 41) * 3)]
            sprite_at(base, spr, tx + T // 2 - spr.width // 2, ty + T - spr.height + 4)
        else:
            x0, y0, x1, y1 = data
            spr = zart(house_src[name], 2)
            sprite_at(base, spr, (x0 + x1) // 2 - spr.width // 2, y1 - spr.height + 8)

    # Cajas de suministro (sprite del juego) junto al Taller y al Archivo.
    crate = zart("supply-crate", folder=CUSTOM)
    for cx_, cy_ in [(BUILDINGS["taller"][0] - 20, BUILDINGS["taller"][3] + 14),
                     (BUILDINGS["archivo"][2] + 10, BUILDINGS["archivo"][3] + 8)]:
        sprite_at(base, crate, cx_, cy_)
    return base.convert("RGB")


def main():
    grid = build_tiles()
    mask = build_walkmask(grid)
    art = build_art(grid)
    mask_rgba = np.zeros((H, W, 4), dtype=np.uint8)
    for ch in range(3):
        mask_rgba[..., ch] = mask
    mask_rgba[..., 3] = 255
    world = os.path.join(ROOT, "assets", "world-maps")
    art.save(os.path.join(world, "nexo-central.png"), optimize=True)
    Image.fromarray(mask_rgba, "RGBA").save(os.path.join(world, "nexo-central-walkmask.png"), optimize=True)
    trees = sum(row.count("t") for row in grid)
    print("ok", art.size, "walkable %.1f%%" % (100 * (mask > 0).mean()), "trees", trees)


if __name__ == "__main__":
    main()
