"""Centro de Tamers (Nexo Central) armado sobre un mapa existente del juego.

Base: assets/world-maps/field-bosque-raices-ground.png y su máscara caminable.
Se agregan sólo sprites existentes del juego (casas de zone-art, cajas y balizas
de map-objects/custom). Cada edificio se ubica sobre pasto no caminable, frente a
un camino, y su huella se bloquea en la máscara. Las puertas (puntos de interés)
quedan sobre el camino, así el jugador siempre puede llegar a ellas.

Salida:
  assets/world-maps/nexo-central.png           arte (2560 x 1792)
  assets/world-maps/nexo-central-walkmask.png  R=255 caminable, 0 bloqueado

Uso: python3 tools/build_nexo_from_field.py  (requiere Pillow y numpy)
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORLD = os.path.join(ROOT, "assets", "world-maps")
ZA = os.path.join(WORLD, "zone-art")
CUSTOM = os.path.join(ROOT, "assets", "map-objects", "custom")

BASE_ART = os.path.join(WORLD, "field-bosque-raices-ground.png")
BASE_MASK = os.path.join(WORLD, "field-bosque-raices-walkmask.png")

# Puntos de interés en px del mapa (sobre camino caminable). Deben coincidir con game.js.
SPAWN = (2008, 580)
NAMEPLATE = (2048, 360)
# Lugares deseados de cada edificio; la puerta se calcula justo debajo de su huella.
BUILDING_WANTS = {"archivo": (1090, 280), "taller": (1900, 800), "estacion": (2220, 300)}
NPC_IRIS = (1200, 300)
NPC_MIRA = (632, 704)
NPC_NARA = (600, 780)
NPC_TARO = (1828, 812)
MASARU_ROUTE = [(1240, 600), (1200, 600), (1120, 640), (1056, 680)]

HOUSE_SIZE = (128, 128)        # casa de zone-art a escala 2
HOUSE_FOOT = (128, 64)         # huella bloqueada (parte inferior)


def load_rgba(path):
    return Image.open(path).convert("RGBA")


def find_building(walk, want, foot_w, foot_h):
    """Huella no caminable cerca de `want`, con un camino justo debajo (la puerta).

    Devuelve (huella, puerta). La puerta es el primer píxel caminable debajo de la
    huella, en la columna central, así la casa queda pegada a su camino.
    """
    H, W = walk.shape
    best = None
    for y0 in range(0, H - foot_h, 4):
        for x0 in range(0, W - foot_w, 4):
            cost = abs(x0 + foot_w // 2 - want[0]) + abs(y0 + foot_h // 2 - want[1])
            if best is not None and cost >= best[0]:
                continue
            if walk[y0:y0 + foot_h, x0:x0 + foot_w].any():
                continue
            cx = x0 + foot_w // 2
            y1 = y0 + foot_h
            col = walk[y1:y1 + 48, cx]
            if not col.any():
                continue
            door_y = y1 + int(np.argmax(col))
            best = (cost, (x0, y0, x0 + foot_w, y1), (cx, door_y + 4))
    return None if best is None else (best[1], best[2])


def paste_sprite(base, sprite, x, y):
    base.alpha_composite(sprite, (int(x), int(y)))


def main():
    art = load_rgba(BASE_ART)
    mask_img = load_rgba(BASE_MASK)
    walk = np.asarray(mask_img)[..., 0] > 0
    W, H = art.size

    house = load_rgba(os.path.join(ZA, "house-meadow.png")).resize((HOUSE_SIZE[0], HOUSE_SIZE[1]), Image.NEAREST)
    house_city = load_rgba(os.path.join(ZA, "house-city.png")).resize((HOUSE_SIZE[0], HOUSE_SIZE[1]), Image.NEAREST)
    house_harbor = load_rgba(os.path.join(ZA, "house-harbor.png")).resize((HOUSE_SIZE[0], HOUSE_SIZE[1]), Image.NEAREST)
    crate = load_rgba(os.path.join(CUSTOM, "supply-crate.png"))
    beacon = load_rgba(os.path.join(ZA, "data-beacon.png"))

    buildings = [
        ("archivo", BUILDING_WANTS["archivo"], house),
        ("taller", BUILDING_WANTS["taller"], house_city),
        ("estacion", BUILDING_WANTS["estacion"], house_harbor),
    ]
    blocked = {}
    doors = {}
    for name, want, sprite in buildings:
        found = find_building(walk, want, HOUSE_FOOT[0], HOUSE_FOOT[1])
        if found is None:
            raise SystemExit("sin lugar para %s cerca de %s" % (name, want))
        fp, door = found
        x0, y0, x1, y1 = fp
        paste_sprite(art, sprite, x0 + HOUSE_FOOT[0] // 2 - HOUSE_SIZE[0] // 2, y1 - HOUSE_SIZE[1] + 8)
        blocked[name] = fp
        doors[name] = door
        print(name, "huella", fp, "puerta", door)

    # Cajas junto a la casa del Archivo y el Taller; baliza junto al centro.
    for name in ("archivo", "taller"):
        fp = blocked[name]
        paste_sprite(art, crate, fp[2] + 6, fp[3] - crate.height)
    paste_sprite(art, beacon, SPAWN[0] - beacon.width // 2 - 40, SPAWN[1] - beacon.height)

    m = np.asarray(mask_img).copy()
    for x0, y0, x1, y1 in blocked.values():
        m[y0:y1, x0:x1, :3] = 0
    m[..., 3] = 255

    print("PUERTAS", doors)
    art.convert("RGB").save(os.path.join(WORLD, "nexo-central.png"), optimize=True)
    Image.fromarray(m, "RGBA").save(os.path.join(WORLD, "nexo-central-walkmask.png"), optimize=True)
    print("ok", art.size, "walkable %.1f%%" % (100 * (m[..., 0] > 0).mean()))


if __name__ == "__main__":
    main()
