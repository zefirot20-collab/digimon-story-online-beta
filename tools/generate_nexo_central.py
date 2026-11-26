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


# ---------- Dibujo de tiles ----------
def dither(img, x0, y0, x1, y1, col_a, col_b, salt):
    px = img.load()
    for y in range(y0, y1):
        for x in range(x0, x1):
            px[x, y] = col_a if hash01(x, y, salt) > .5 else col_b


def draw_water(img, c, r, grid):
    x0, y0 = c * T, r * T
    band = (y0 // 4) % 3
    col = WATER[band]
    d = ImageDraw.Draw(img)
    d.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], fill=col)
    for k in range(3):  # brillos de onda
        xx = x0 + (k * 6 + (r * 3) % 6) % (T - 3)
        d.line([(xx, y0 + 5 + k * 4), (xx + 2, y0 + 5 + k * 4)], fill=WATER[0] if band else (92, 160, 232))
    # Espuma en la costa.
    near_land = any(0 <= rr < ROWS and 0 <= cc < COLS and grid[rr][cc] in WALKABLE | {"t", "b"}
                    for rr in (r - 1, r, r + 1) for cc in (c - 1, c, c + 1))
    if near_land:
        d.rectangle([x0, y0, x0 + T - 1, y0 + 2], fill=SHORE)
        if hash01(c, r, 21) > .5:
            d.point([(x0 + 5, y0 + 6), (x0 + 10, y0 + 10)], fill=FOAM)


def draw_grass(img, c, r):
    x0, y0 = c * T, r * T
    base = GRASS[int(hash01(c, r, 1) * 3)]
    d = ImageDraw.Draw(img)
    d.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], fill=base)
    for k in range(7):  # manchas de ruido en píxeles
        px_, py_ = x0 + int(hash01(c, r, 30 + k) * (T - 1)), y0 + int(hash01(c, r, 40 + k) * (T - 1))
        d.point((px_, py_), fill=GRASS_DARK if k % 2 else GRASS_LIGHT)
    if hash01(c, r, 5) > .55:  # tuft en V
        tx, ty = x0 + 3 + int(hash01(c, r, 6) * 9), y0 + 4 + int(hash01(c, r, 7) * 8)
        d.point([(tx, ty), (tx + 2, ty), (tx + 1, ty - 1)], fill=GRASS_DARK)
    if hash01(c, r, 8) > .93:
        d.point((x0 + 8, y0 + 8), fill=(255, 214, 92) if hash01(c, r, 9) > .5 else (255, 120, 170))


def draw_sand(img, c, r, grid):
    x0, y0 = c * T, r * T
    d = ImageDraw.Draw(img)
    d.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], fill=SAND[int(hash01(c, r, 11) * 2)])
    for k in range(4):
        d.point((x0 + int(hash01(c, r, 12 + k) * 15), y0 + int(hash01(c, r, 20 + k) * 15)), fill=SAND_EDGE)
    # Borde de camino donde el vecino no es camino.
    for dc, dr, edge in [(-1, 0, [(x0, y0), (x0, y0 + T - 1)]), (1, 0, [(x0 + T - 1, y0), (x0 + T - 1, y0 + T - 1)]),
                         (0, -1, [(x0, y0), (x0 + T - 1, y0)]), (0, 1, [(x0, y0 + T - 1), (x0 + T - 1, y0 + T - 1)])]:
        rr, cc = r + dr, c + dc
        if 0 <= rr < ROWS and 0 <= cc < COLS and grid[rr][cc] not in ("s", "d", "p"):
            d.line(edge, fill=SAND_EDGE)


def draw_plaza(img, c, r):
    x0, y0 = c * T, r * T
    d = ImageDraw.Draw(img)
    d.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], fill=STONE[int(hash01(c, r, 13) * 3)])
    d.line([(x0, y0 + 7), (x0 + T - 1, y0 + 7)], fill=GROUT)
    d.line([(x0 + 7, y0), (x0 + 7, y0 + 7)], fill=GROUT)
    d.line([(x0 + 15, y0 + 8), (x0 + 15, y0 + 15)], fill=GROUT)
    d.line([(x0 + 8, y0 + 15), (x0 + 8, y0 + 15)], fill=GROUT)


def draw_pier(img, c, r):
    x0, y0 = c * T, r * T
    d = ImageDraw.Draw(img)
    d.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], fill=WOOD[(r // 1) % 2])
    d.line([(x0, y0 + 5), (x0 + T - 1, y0 + 5)], fill=WOOD_GAP)
    d.line([(x0, y0 + 11), (x0 + T - 1, y0 + 11)], fill=WOOD_GAP)
    d.line([(x0 + 7, y0), (x0 + 7, y0 + 4)], fill=WOOD_GAP)


def place(base, layer):
    """Contorno oscuro de 1 px alrededor de una capa, luego la capa encima."""
    alpha = layer.getchannel("A")
    ring = ImageChops.subtract(alpha.filter(ImageFilter.MaxFilter(3)), alpha)
    base.paste(OUTLINE, (0, 0), ring)
    base.paste(layer, (0, 0), layer)


def new_layer():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def draw_tree(layer, tx, ty):
    """Árbol de 32 px: tronco en el tile, copa de tres tonos con textura."""
    d = ImageDraw.Draw(layer)
    d.rectangle([tx + 6, ty + 8, tx + 9, ty + 15], fill=(120, 80, 46))
    cx, cy, rad = tx + 8, ty - 6, 13
    for yy in range(cy - rad, cy + rad + 1):
        for xx in range(cx - rad, cx + rad + 1):
            if (xx - cx) ** 2 + ((yy - cy) * 1.1) ** 2 > rad * rad:
                continue
            shade = 2 if (xx - cx) + (yy - cy) > 6 else 1 if (xx - cx) + (yy - cy) > -2 else 0
            if (xx - cx) + (yy - cy) < -9:
                shade = 0
            col = [(44, 120, 58), (62, 146, 70), (92, 182, 92)][shade]
            if hash01(xx, yy, 60) > .9:
                col = [(36, 100, 50), (120, 206, 110), (30, 90, 44)][int(hash01(xx, yy, 61) * 3)]
            d.point((xx, yy), fill=col)


def draw_house(layer, name, rect):
    x0, y0, x1, y1 = rect
    d = ImageDraw.Draw(layer)
    style = {
        "archivo": dict(wall=(240, 232, 214), wall2=(214, 204, 184), roof=(70, 118, 196), roof2=(48, 84, 150), trim=(44, 76, 140)),
        "taller": dict(wall=(236, 214, 170), wall2=(210, 186, 144), roof=(214, 110, 48), roof2=(164, 78, 32), trim=(150, 74, 30)),
        "estacion": dict(wall=(104, 110, 148), wall2=(84, 90, 126), roof=(136, 92, 186), roof2=(100, 64, 146), trim=(74, 52, 110)),
    }[name]
    roof_h = 40
    # Muro con tablas o planchas (dos tonos).
    for yy in range(y0 + roof_h, y1):
        col = style["wall"] if ((yy - y0) // 8) % 2 == 0 else style["wall2"]
        d.line([(x0, yy), (x1 - 1, yy)], fill=col)
    # Techo de tejas en filas alternadas.
    for yy in range(y0, y0 + roof_h):
        row = (yy - y0) // 6
        col = style["roof"] if row % 2 == 0 else style["roof2"]
        off = 0 if row % 2 == 0 else 5
        d.line([(x0 - 6, yy), (x1 + 5, yy)], fill=col)
        for xx in range(x0 - 6 + off, x1 + 6, 10):
            d.point((xx, yy), fill=style["trim"])
    d.rectangle([x0 - 6, y0 + roof_h - 3, x1 + 5, y0 + roof_h], fill=style["trim"])
    d.rectangle([x0 - 6, y0, x1 + 5, y0 + 1], fill=(255, 255, 255))
    # Ventanas con marco y reflejo.
    for wx in range(x0 + 16, x1 - 28, 40):
        wy = y0 + roof_h + 14
        d.rectangle([wx - 2, wy - 2, wx + 17, wy + 19], fill=style["trim"])
        d.rectangle([wx, wy, wx + 15, wy + 17], fill=(120, 226, 240))
        d.line([(wx + 7, wy), (wx + 7, wy + 17)], fill=style["trim"])
        d.line([(wx + 2, wy + 2), (wx + 5, wy + 2)], fill=(236, 255, 255))
    # Puerta con alero.
    dx = (x0 + x1) // 2
    d.rectangle([dx - 13, y1 - 36, dx + 13, y1], fill=(92, 58, 36))
    d.rectangle([dx - 13, y1 - 36, dx + 13, y1 - 33], fill=(150, 100, 60))
    d.rectangle([dx - 18, y1 - 40, dx + 18, y1 - 35], fill=style["roof"])
    d.line([(dx - 18, y1 - 40), (dx + 18, y1 - 40)], fill=(255, 255, 255))
    d.rectangle([x0 - 6, y1 - 4, x1 + 5, y1], fill=(120, 108, 92))


def draw_station_extras(layer):
    d = ImageDraw.Draw(layer)
    x0, y0, x1, y1 = BUILDINGS["estacion"]
    d.rectangle([x0 + 20, y0 + 4, x1 - 20, y0 + 22], fill=(255, 236, 170))
    d.line([(x0 + 20, y0 + 4), (x1 - 20, y0 + 4)], fill=(200, 150, 60))
    # Andén.
    d.rectangle([852, 212, 1004, 252], fill=(140, 143, 156))
    d.line([(852, 212), (1004, 212)], fill=(255, 211, 77))
    for xx in range(860, 1004, 24):
        d.line([(xx, 226), (xx, 252)], fill=(112, 114, 126))


def draw_fountain(img):
    fx, fy, fr = FOUNTAIN
    d = ImageDraw.Draw(img)
    d.ellipse([fx - fr - 8, fy - fr - 8, fx + fr + 8, fy + fr + 8], fill=OUTLINE)
    d.ellipse([fx - fr - 5, fy - fr - 5, fx + fr + 5, fy + fr + 5], fill=(210, 218, 228))
    d.ellipse([fx - fr, fy - fr, fx + fr, fy + fr], fill=(60, 168, 226))
    d.ellipse([fx - fr + 7, fy - fr + 7, fx + fr - 9, fy + fr - 11], fill=(120, 210, 242))
    d.rectangle([fx - 2, fy - 8, fx + 2, fy + 2], fill=(236, 252, 255))
    d.ellipse([fx - 7, fy - 10, fx + 7, fy - 6], fill=(236, 252, 255))


def build_art(grid):
    img = Image.new("RGB", (W, H), WATER[0])
    for r in range(ROWS):
        for c in range(COLS):
            k = grid[r][c]
            if k == "w":
                draw_water(img, c, r, grid)
            elif k in ("l", "t"):
                draw_grass(img, c, r)
            elif k == "s":
                draw_sand(img, c, r, grid)
            elif k == "p":
                draw_plaza(img, c, r)
            elif k == "d":
                draw_pier(img, c, r)
            elif k == "f":
                draw_plaza(img, c, r)
            elif k == "b":
                draw_grass(img, c, r)
    # Farolas y bancos de la plaza.
    d = ImageDraw.Draw(img)
    for lx, ly in [(PLAZA[0] - 96, PLAZA[1] - 48), (PLAZA[0] + 96, PLAZA[1] - 48),
                   (PLAZA[0] - 96, PLAZA[1] + 48), (PLAZA[0] + 96, PLAZA[1] + 48)]:
        d.rectangle([lx - 1, ly - 8, lx + 1, ly + 5], fill=OUTLINE)
        d.rectangle([lx - 3, ly - 12, lx + 3, ly - 7], fill=(255, 232, 130), outline=OUTLINE)
    for bx, by in [(PLAZA[0] - 64, PLAZA[1] + 72), (PLAZA[0] + 64, PLAZA[1] + 72)]:
        d.rectangle([bx - 12, by, bx + 12, by + 5], fill=(170, 112, 60), outline=OUTLINE)
    draw_fountain(img)

    # Sombras proyectadas.
    shadow = new_layer()
    sd = ImageDraw.Draw(shadow)
    for r_ in BUILDINGS.values():
        sd.rectangle([r_[0] + 8, r_[1] + 10, r_[2] + 10, r_[3] + 10], fill=(20, 60, 30, 120))
    img = Image.alpha_composite(img.convert("RGBA"), shadow).convert("RGB")

    # Objetos en orden de profundidad.
    objs = [(r_[3], "house", n, r_) for n, r_ in BUILDINGS.items()]
    for r in range(ROWS):
        for c in range(COLS):
            if grid[r][c] == "t":
                x, y = tile_center(c, r)
                objs.append((y + 8, "tree", None, (c * T, r * T)))
    objs.sort(key=lambda o: o[0])
    for _, kind, name, data in objs:
        layer = new_layer()
        if kind == "tree":
            draw_tree(layer, *data)
        else:
            draw_house(layer, name, data)
            if name == "estacion":
                draw_station_extras(layer)
        place(img, layer)
    d = ImageDraw.Draw(img)
    # Cajas junto al Taller y al Archivo.
    for cx_, cy_ in [(BUILDINGS["taller"][0] - 20, BUILDINGS["taller"][3] + 14),
                     (BUILDINGS["archivo"][2] + 10, BUILDINGS["archivo"][3] + 8)]:
        d.rectangle([cx_, cy_, cx_ + 13, cy_ + 13], fill=(190, 136, 70), outline=OUTLINE)
        d.line([(cx_, cy_ + 5), (cx_ + 13, cy_ + 5)], fill=(140, 96, 46))
    nx, ny = NAMEPLATE
    d.rectangle([nx - 56, ny - 18, nx + 56, ny - 4], fill=(31, 27, 40), outline=(196, 173, 255))
    return img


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
