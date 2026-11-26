"""Genera el Centro de Tamers (Nexo Central) desde cero: arte y máscara de colisión.

Arte y máscara salen de la MISMA geometría, así que no pueden desalinearse.
Coordenadas en píxeles locales del mapa (1152 x 576). En game.js, HUB_SCALE = 1.5
y las constantes HUB_* usan estos mismos valores (ver el bloque HUB_LAYOUT ahí).

Salida:
  assets/world-maps/nexo-central.png           arte completo (opaco)
  assets/world-maps/nexo-central-walkmask.png  R=255 caminable, 0 bloqueado

Uso:  python3 tools/generate_nexo_central.py
Requiere Pillow y numpy. Los tiles de suelo salen de assets/terrain-tiles/.
"""
import math
import os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1152, 576
CX, CY = 576, 300            # centro de la isla
RX, RY = 540, 250            # radio de la isla
PLAZA = (576, 300, 120)      # cx, cy, radio
FOUNTAIN = (576, 300, 26)

# Puntos de interés (locales). Deben coincidir con HUB_LAYOUT en game.js.
SPAWN = (576, 380)
TRAIN = (930, 232)
ARCHIVO_POI = (280, 345)
TALLER_POI = (840, 420)
IRIS = (576, 205)
TARO = (900, 430)
MIRA = (300, 372)
NARA = (255, 378)
NAMEPLATE = (576, 160)
MASARU_ROUTE = [(520, 240), (506, 252), (492, 264), (478, 276)]

BUILDINGS = {  # x0, y0, x1, y1 (bloqueados)
    "archivo": (215, 230, 345, 320),
    "taller": (780, 300, 900, 390),
    "estacion": (840, 160, 960, 212),
}
PATHS = [  # polilíneas de camino (ancho 36)
    [(456, 300), (380, 310), (296, 352)],
    [(696, 300), (760, 330), (840, 412)],
    [(660, 250), (760, 236), (930, 232)],
    [(576, 390), (576, 500)],
]
PIER = (548, 420, 604, 500)  # muelle sobre el agua (caminable)


def island_d(x, y):
    """Distancia normalizada al borde de la isla (1.0 = borde) con costa irregular."""
    ang = math.atan2((y - CY) / RY, (x - CX) / RX)
    edge = 1 + 0.035 * math.sin(7 * ang) + 0.02 * math.sin(13 * ang + 1)
    return math.hypot((x - CX) / RX, (y - CY) / RY) / edge


def on_path(x, y, half=18):
    for line in PATHS:
        for (ax, ay), (bx, by) in zip(line, line[1:]):
            dx, dy = bx - ax, by - ay
            t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
            if math.hypot(x - (ax + dx * t), y - (ay + dy * t)) <= half:
                return True
    return False


def in_rect(x, y, r):
    return r[0] <= x < r[2] and r[1] <= y < r[3]


def in_circle(x, y, c):
    return math.hypot(x - c[0], y - c[1]) <= c[2]


def hash01(x, y, salt=0):
    v = (x * 73856093) ^ (y * 19349663) ^ (salt * 83492791)
    v = (v ^ (v >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((v ^ (v >> 16)) & 0xFFFF) / 0xFFFF


def blocked_by_static(x, y):
    if any(in_rect(x, y, r) for r in BUILDINGS.values()):
        return True
    return in_circle(x, y, FOUNTAIN)


# Árboles: colocados sobre una rejilla con hash, lejos de caminos, plaza y edificios.
TREES = []
for gy in range(40, H - 40, 46):
    for gx in range(40, W - 40, 46):
        x = gx + (hash01(gx, gy, 1) - .5) * 22
        y = gy + (hash01(gx, gy, 2) - .5) * 22
        if island_d(x, y) > .86 or hash01(gx, gy, 3) > .62:
            continue
        if in_circle(x, y, (PLAZA[0], PLAZA[1], PLAZA[2] + 36)):
            continue
        if any(in_rect(x, y, (r[0] - 30, r[1] - 30, r[2] + 30, r[3] + 30)) for r in BUILDINGS.values()):
            continue
        if on_path(x, y, half=44) or in_rect(x, y, (PIER[0] - 30, PIER[1] - 30, PIER[2] + 30, PIER[3] + 30)):
            continue
        if in_rect(x, y, (TRAIN[0] - 60, TRAIN[1] - 40, TRAIN[0] + 90, TRAIN[1] + 40)):
            continue
        TREES.append((x, y))


def build_walkmask():
    mask = np.zeros((H, W), dtype=np.uint8)
    for y in range(H):
        for x in range(W):
            if in_rect(x, y, PIER):
                mask[y, x] = 255
                continue
            if island_d(x, y) >= .96:
                continue
            if blocked_by_static(x, y):
                continue
            mask[y, x] = 255
    for tx, ty in TREES:  # tronco: bloquea un círculo chico en la base
        yy, xx = np.ogrid[:H, :W]
        mask[(xx - tx) ** 2 + (yy - (ty + 8)) ** 2 <= 12 ** 2] = 0
    return mask


OUTLINE = (34, 26, 46)


def place(base, layer):
    """Dibuja una capa con contorno oscuro de 1 px, al estilo de los juegos de DS."""
    from PIL import ImageChops, ImageFilter
    alpha = layer.getchannel("A")
    ring = ImageChops.subtract(alpha.filter(ImageFilter.MaxFilter(3)), alpha)
    base.paste(OUTLINE, (0, 0), ring)
    base.paste(layer, (0, 0), layer)


def new_layer():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def shade_block(d, rect, light, mid, dark):
    """Bloque con sombreado en tres tonos (luz arriba-izquierda)."""
    x0, y0, x1, y1 = rect
    d.rectangle([x0, y0, x1, y1], fill=mid)
    d.rectangle([x0, y0, x1, y0 + 3], fill=light)
    d.rectangle([x0, y0, x0 + 3, y1], fill=light)
    d.rectangle([x1 - 3, y0, x1, y1], fill=dark)
    d.rectangle([x0, y1 - 3, x1, y1], fill=dark)


def build_art(mask):
    from PIL import ImageFilter  # noqa: F401  (usado por place)
    base = Image.new("RGB", (W, H), (38, 104, 186))
    px = base.load()
    for y in range(H):  # mar en bandas con crestas blancas, estilo DS
        band = (y // 6) % 3
        for x in range(W):
            d = island_d(x, y)
            if d < .96:
                continue
            if d < 1.0:
                px[x, y] = (255, 255, 255)
            elif d < 1.03:
                px[x, y] = (168, 226, 255)
            else:
                shade = (38, 104, 186) if band == 0 else (46, 122, 206) if band == 1 else (30, 88, 170)
                if (x + y // 6 * 5) % 23 == 0 and band == 1:
                    shade = (150, 214, 250)
                px[x, y] = shade

    tiles = {}
    for name in ["grass-1", "grass-2", "grass-3", "grass-4", "stone-light-1", "stone-light-2", "stone-light-3",
                 "sand-1", "sand-2", "sand-3", "sand-4"]:
        im = Image.open(os.path.join(ROOT, "assets", "terrain-tiles", name + ".png")).convert("RGB")
        tiles[name] = im.resize((32, 32), Image.NEAREST)
    # Pasto saturado y limpio (paleta DS): verde vivo con tufts oscuros.
    grass_base = [(96, 190, 84), (84, 176, 76), (110, 202, 96)]
    grass = []
    for k in ["grass-1", "grass-2", "grass-3", "grass-4"]:
        t = Image.blend(tiles[k], Image.new("RGB", (32, 32), (92, 178, 80)), .55)
        grass.append(t)
    stone = [tiles[k] for k in ["stone-light-1", "stone-light-2", "stone-light-3"]]
    sand = [tiles[k] for k in ["sand-1", "sand-2", "sand-3", "sand-4"]]

    for ty in range(0, H, 32):
        for tx in range(0, W, 32):
            cx, cy = tx + 16, ty + 16
            if island_d(cx, cy) >= .96 and not in_rect(cx, cy, PIER):
                continue
            h = int(hash01(tx, ty, 4) * 4)
            if in_circle(cx, cy, PLAZA):
                tile = stone[h % 3]
            elif on_path(cx, cy, half=20):
                tile = sand[h]
            else:
                # Pasto pixel a pixel con tufts de ruido: sin el mosaico de bloques.
                for yy in range(ty, ty + 32):
                    for xx in range(tx, tx + 32):
                        r = hash01(xx, yy, 11)
                        if r > .93:
                            base.putpixel((xx, yy), (52, 132, 60))
                        elif r < .07:
                            base.putpixel((xx, yy), (150, 226, 110))
                        else:
                            base.putpixel((xx, yy), grass_base[h % 3] if hash01(xx // 4, yy // 4, 12) > .5 else (86, 180, 78))
                continue
            base.paste(tile, (tx, ty))

    draw = ImageDraw.Draw(base)
    # Tufts de pasto oscuro y flores, en pixeles nítidos.
    for ty in range(0, H, 8):
        for tx in range(0, W, 8):
            if island_d(tx, ty) >= .94 or on_path(tx, ty, 22) or in_circle(tx, ty, (PLAZA[0], PLAZA[1], PLAZA[2] + 8)):
                continue
            h = hash01(tx, ty, 7)
            if h > .86:
                draw.line([(tx, ty + 2), (tx, ty)], fill=(52, 128, 58))
                draw.point((tx + 1, ty + 1), fill=(60, 140, 66))
            elif h < .03:
                c = (255, 110, 170) if hash01(tx, ty, 8) > .5 else (255, 214, 92)
                draw.rectangle([tx, ty, tx + 1, ty + 1], fill=c)

    # Caminos: borde marrón oscuro y relleno de arena, con franjas (DS).
    for line in PATHS:
        draw.line(line, fill=(150, 112, 70), width=40, joint="curve")
    for line in PATHS:
        draw.line(line, fill=(233, 205, 148), width=32, joint="curve")
    for line in PATHS:
        draw.line(line, fill=(214, 184, 126), width=4)  # huella central sutil

    # Plaza: juntas de baldosas.
    for yy in range(PLAZA[1] - PLAZA[2], PLAZA[1] + PLAZA[2], 18):
        for xx in range(PLAZA[0] - PLAZA[2], PLAZA[0] + PLAZA[2], 18):
            if in_circle(xx, yy, PLAZA):
                draw.line([(xx, yy), (xx + 17, yy)], fill=(160, 170, 182))
                draw.line([(xx, yy), (xx, yy + 17)], fill=(160, 170, 182))

    # Muelle de tablones con postes.
    x0, y0, x1, y1 = PIER
    draw.rectangle([x0, y0, x1, y1], fill=(170, 116, 66))
    for yy in range(y0, y1, 7):
        draw.line([(x0, yy), (x1, yy)], fill=(120, 80, 44))
    for xx in (x0 + 2, x1 - 3):
        draw.rectangle([xx, y1 - 2, xx + 2, y1 + 10], fill=(80, 54, 36))

    # Sombras proyectadas (sobre el suelo, antes de los objetos).
    shadow = new_layer()
    sd = ImageDraw.Draw(shadow)
    for r in BUILDINGS.values():
        sd.rectangle([r[0] + 8, r[1] + 10, r[2] + 10, r[3] + 10], fill=(20, 60, 30, 110))
    base.paste(Image.alpha_composite(base.convert("RGBA"), shadow).convert("RGB"))
    draw = ImageDraw.Draw(base)

    # Objetos en orden de profundidad (y inferior primero), con contorno.
    objects = []
    for name, r in BUILDINGS.items():
        objects.append((r[3], "house", name, r))
    for tx, ty in TREES:
        objects.append((ty + 12, "tree", None, (tx, ty)))
    objects.sort(key=lambda o: o[0])

    for _, kind, name, data in objects:
        layer = new_layer()
        ld = ImageDraw.Draw(layer)
        if kind == "tree":
            tx, ty = data
            ld.rectangle([tx + 7, ty + 6, tx + 12, ty + 16], fill=(120, 80, 46))
            ld.ellipse([tx - 12, ty - 22, tx + 24, ty + 14], fill=(44, 120, 58))
            ld.ellipse([tx - 10, ty - 24, tx + 18, ty + 4], fill=(70, 156, 74))
            ld.ellipse([tx - 4, ty - 22, tx + 8, ty - 12], fill=(140, 220, 120))
            ld.ellipse([tx + 6, ty + 4, tx + 22, ty + 14], fill=(30, 92, 46))
        else:
            x0, y0, x1, y1 = data
            walls = {"archivo": ((240, 232, 214), (250, 250, 240), (206, 196, 176)),
                     "taller": ((236, 214, 170), (255, 236, 196), (196, 166, 124)),
                     "estacion": ((104, 110, 148), (140, 146, 186), (74, 78, 112))}[name]
            roof = {"archivo": ((70, 118, 196), (96, 146, 220), (44, 76, 140)),
                    "taller": ((214, 110, 48), (242, 146, 74), (160, 74, 30)),
                    "estacion": ((136, 92, 186), (168, 124, 214), (96, 62, 140))}[name]
            shade_block(ld, (x0, y0 + 26, x1, y1), *walls)
            shade_block(ld, (x0 - 6, y0, x1 + 6, y0 + 30), *roof)
            for rx in range(x0 - 4, x1 + 4, 9):  # tejas
                ld.line([(rx, y0 + 4), (rx, y0 + 28)], fill=roof[2])
            for wx in range(x0 + 14, x1 - 22, 36):  # ventanas con marco
                ld.rectangle([wx - 2, y0 + 40, wx + 16, y0 + 62], fill=(40, 56, 80))
                ld.rectangle([wx, y0 + 42, wx + 14, y0 + 60], fill=(120, 226, 240))
                ld.rectangle([wx + 6, y0 + 42, wx + 8, y0 + 60], fill=(40, 56, 80))
                ld.line([(wx + 1, y0 + 44), (wx + 4, y0 + 44)], fill=(230, 255, 255))
            dx = (x0 + x1) // 2
            ld.rectangle([dx - 11, y1 - 30, dx + 11, y1], fill=(92, 58, 36))
            ld.rectangle([dx - 11, y1 - 30, dx + 11, y1 - 27], fill=(150, 100, 60))
            ld.rectangle([dx - 15, y1 - 34, dx + 15, y1 - 30], fill=roof[1])  # alero de la puerta
            ld.rectangle([x0, y1 - 6, x1, y1], fill=(120, 108, 92))
            if name == "estacion":
                ld.rectangle([x0 + 18, y0 + 6, x1 - 18, y0 + 20], fill=(255, 236, 170))
                ld.rectangle([x0 + 18, y0 + 6, x1 - 18, y0 + 8], fill=(200, 150, 60))
        place(base, layer)
    draw = ImageDraw.Draw(base)

    # Fuente de la plaza con borde de piedra y chorro.
    fx, fy, fr = FOUNTAIN
    draw.ellipse([fx - fr - 9, fy - fr - 9, fx + fr + 9, fy + fr + 9], fill=OUTLINE)
    draw.ellipse([fx - fr - 6, fy - fr - 6, fx + fr + 6, fy + fr + 6], fill=(210, 218, 228))
    draw.ellipse([fx - fr, fy - fr, fx + fr, fy + fr], fill=(60, 168, 226))
    draw.ellipse([fx - fr + 6, fy - fr + 6, fx + fr - 10, fy + fr - 12], fill=(110, 204, 240))
    draw.ellipse([fx - 10, fy - 12, fx - 4, fy - 6], fill=(230, 250, 255))
    draw.rectangle([fx - 2, fy - 6, fx + 2, fy + 2], fill=(230, 250, 255))
    # Farolas con halo.
    for lx, ly in [(PLAZA[0] - 96, PLAZA[1] - 40), (PLAZA[0] + 96, PLAZA[1] - 40),
                   (PLAZA[0] - 96, PLAZA[1] + 40), (PLAZA[0] + 96, PLAZA[1] + 40)]:
        draw.rectangle([lx - 1, ly - 10, lx + 1, ly + 4], fill=OUTLINE)
        draw.rectangle([lx - 3, ly - 14, lx + 3, ly - 9], fill=(255, 232, 130), outline=OUTLINE)
    # Bancos y cajas junto al Taller y al Archivo.
    for bx, by in [(PLAZA[0] - 60, PLAZA[1] + 70), (PLAZA[0] + 60, PLAZA[1] + 70)]:
        draw.rectangle([bx - 12, by, bx + 12, by + 5], fill=(170, 112, 60), outline=OUTLINE)
    for cx_, cy_ in [(BUILDINGS["taller"][0] - 14, BUILDINGS["taller"][3] + 14), (BUILDINGS["archivo"][2] + 10, BUILDINGS["archivo"][3] + 8)]:
        draw.rectangle([cx_, cy_, cx_ + 12, cy_ + 12], fill=(190, 136, 70), outline=OUTLINE)
        draw.line([(cx_, cy_ + 4), (cx_ + 12, cy_ + 4)], fill=(140, 96, 46))
    # Letrero del centro (texto se dibuja en el juego).
    nx, ny = NAMEPLATE
    draw.rectangle([nx - 56, ny - 18, nx + 56, ny - 4], fill=(31, 27, 40), outline=(196, 173, 255))

    return base


def main():
    mask = build_walkmask()
    art = build_art(mask)
    mask_rgba = np.zeros((H, W, 4), dtype=np.uint8)
    mask_rgba[..., 0] = mask
    mask_rgba[..., 1] = mask
    mask_rgba[..., 2] = mask
    mask_rgba[..., 3] = 255
    world = os.path.join(ROOT, "assets", "world-maps")
    art.save(os.path.join(world, "nexo-central.png"), optimize=True)
    Image.fromarray(mask_rgba, "RGBA").save(os.path.join(world, "nexo-central-walkmask.png"), optimize=True)
    print("ok", art.size, "walkable %.1f%%" % (100 * (mask > 0).mean()), "trees", len(TREES))


if __name__ == "__main__":
    main()
