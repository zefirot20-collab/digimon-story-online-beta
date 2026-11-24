"""Gráficos 2D de Nitro (Nintendo DS): NCGR, NCLR, NSCR, NCER y NANR.

Disposición observada en los Digimon Story (verificada contra los datos):

NCGR (tiles)::

    Sección 'RAHC': height, width, formato, mapping, flags, tamaño y offset
    de los datos. El offset de píxeles es relativo al inicio del contenedor CHAR.

NCLR (paleta)::

    0x10 'TTLP'   0x14 tamano del bloque
    0x18 u32 formato   0x1C u32 reservado
    0x28 inicio de los colores BGR555 (hasta el final del bloque)

NSCR (mapa de tiles)::

    0x10 'NRCS'   0x14 tamano del bloque
    0x18 u16 ancho en px   0x1A u16 alto en px
    0x20 u32 tamano de los datos   0x24 inicio del mapa (u16 por tile)

Los nombres de los ficheros van con el magic invertido ('NCGR' -> 'RGCN'),
que es lo habitual en los ficheros de NITRO.
"""
from __future__ import annotations

import struct
from dataclasses import dataclass, field
from typing import List, Optional, Sequence, Tuple

from PIL import Image

__all__ = [
    "NCGR",
    "NCLR",
    "NSCR",
    "NCER",
    "NANR",
    "is_ncgr",
    "is_nclr",
    "is_nscr",
    "is_ncer",
    "is_nanr",
    "read_ncgr",
    "read_nclr",
    "read_nscr",
    "read_ncer",
    "read_nanr",
    "render_tiles",
    "render_tilesheet",
    "render_nscr",
    "tile_to_pixels",
]


# --------------------------------------------------------------------------- #
# Utilidades
# --------------------------------------------------------------------------- #
def _u16(data: bytes, off: int) -> int:
    return struct.unpack_from("<H", data, off)[0]


def _u32(data: bytes, off: int) -> int:
    return struct.unpack_from("<I", data, off)[0]


def bgr555_to_rgba(value: int) -> Tuple[int, int, int, int]:
    """Convierte un color BGR555 de NDS a RGBA8888."""
    r = (value & 0x1F) << 3
    g = ((value >> 5) & 0x1F) << 3
    b = ((value >> 10) & 0x1F) << 3
    # DS usa 5 bits por canal: replicamos los bits altos para llegar a 8.
    r |= r >> 5
    g |= g >> 5
    b |= b >> 5
    return (r, g, b, 0 if value == 0 else 255)


def is_ncgr(data: bytes) -> bool:
    return len(data) >= 0x20 and data[:4] == b"RGCN"


def is_nclr(data: bytes) -> bool:
    return len(data) >= 0x18 and data[:4] == b"RLCN"


def is_nscr(data: bytes) -> bool:
    return len(data) >= 0x24 and data[:4] == b"RCSN"


def is_ncer(data: bytes) -> bool:
    return len(data) >= 0x30 and data[:4] == b"RECN"


def is_nanr(data: bytes) -> bool:
    return len(data) >= 0x30 and data[:4] == b"RNAN"


# --------------------------------------------------------------------------- #
# NCGR
# --------------------------------------------------------------------------- #
@dataclass
class NCGR:
    bpp: int
    tiles: List[bytes]
    raw: bytes = field(repr=False, default=b"")
    tile_index_scale: int = 2
    tile_index_divisor: int = 1

    @property
    def tile_count(self) -> int:
        return len(self.tiles)


def read_ncgr(data: bytes) -> NCGR:
    if not is_ncgr(data):
        raise ValueError("no es un NCGR")
    section = data.find(b"RAHC", 0x10)
    if section < 0 or section + 0x20 > len(data):
        raise ValueError("NCGR sin sección CHAR válida")
    body = section + 8
    color_format = _u32(data, body + 4)
    bpp = 4 if color_format == 3 else 8 if color_format == 4 else 0
    if not bpp:
        raise ValueError(f"formato NCGR no soportado: {color_format}")
    data_size = _u32(data, body + 0x10)
    data_offset = _u32(data, body + 0x14)
    mapping_type_1 = _u16(data, body + 0x0A)
    start = body + data_offset
    if data_offset < 0x18 or start > len(data):
        raise ValueError("offset de píxeles CHAR fuera del NCGR")
    end = min(len(data), start + data_size) if data_size else len(data)
    tile_bytes = 32 if bpp == 4 else 64
    payload = data[start:end]
    tiles = [
        payload[i : i + tile_bytes]
        for i in range(0, len(payload) - tile_bytes + 1, tile_bytes)
    ]
    # OAM names are mapping units for the regular 1D banks (0x20/0x30).
    # Banks with mapping type 0 use the compact 8bpp tile index convention
    # observed in Dawn/Dusk larvae: each parsed NCGR tile covers two names.
    tile_index_scale = 4 if mapping_type_1 >= 0x30 else 2
    tile_index_divisor = 2 if mapping_type_1 == 0 else 1
    return NCGR(bpp=bpp, tiles=tiles, raw=data, tile_index_scale=tile_index_scale,
                tile_index_divisor=tile_index_divisor)


# --------------------------------------------------------------------------- #
# NCLR
# --------------------------------------------------------------------------- #
@dataclass
class NCLR:
    colors: List[Tuple[int, int, int, int]]
    raw: bytes = field(repr=False, default=b"")

    @property
    def count(self) -> int:
        return len(self.colors)


def read_nclr(data: bytes, palette_offset: Optional[int] = None) -> NCLR:
    """Lee una o varias paletas.

    ``palette_offset`` es relativo al inicio del fichero. Algunos NCLR de los
    juegos traen varias paletas concatenadas en el mismo bloque 'TTLP'.
    """
    if not is_nclr(data):
        raise ValueError("no es un NCLR")
    section = data.find(b"TTLP", 0x10)
    if section < 0 or section + 0x18 > len(data):
        raise ValueError("NCLR sin sección PLTT válida")
    body = section + 8
    data_size = _u32(data, body + 8)
    data_offset = _u32(data, body + 12)
    start = body + data_offset if palette_offset is None else palette_offset
    if start > len(data):
        raise ValueError("offset de paleta fuera del NCLR")
    end = min(len(data), start + data_size) if data_size else len(data)
    colors = [bgr555_to_rgba(_u16(data, i)) for i in range(start, end - 1, 2)]
    return NCLR(colors=colors, raw=data)


# --------------------------------------------------------------------------- #
# NSCR
# --------------------------------------------------------------------------- #
@dataclass
class NSCR:
    width_px: int
    height_px: int
    entries: List[int]
    raw: bytes = field(repr=False, default=b"")

    @property
    def tiles_wide(self) -> int:
        return self.width_px // 8

    @property
    def tiles_high(self) -> int:
        return self.height_px // 8


def read_nscr(data: bytes) -> NSCR:
    if not is_nscr(data):
        raise ValueError("no es un NSCR")
    width = _u16(data, 0x18)
    height = _u16(data, 0x1A)
    start = 0x24
    payload = data[start:]
    count = len(payload) // 2
    entries = list(struct.unpack_from(f"<{count}H", payload, 0)) if count else []
    if width == 0 or height == 0:
        # Fallback: asumimos un ancho de 32 tiles.
        tiles = len(entries)
        width = 256
        height = max(8, (tiles // 32) * 8)
    return NSCR(width_px=width, height_px=height, entries=entries, raw=data)


# --------------------------------------------------------------------------- #
# Render
# --------------------------------------------------------------------------- #
def tile_to_pixels(tile: bytes, bpp: int) -> List[List[int]]:
    """Devuelve una matriz 8x8 de índices de paleta."""
    rows: List[List[int]] = []
    if bpp == 4:
        for y in range(8):
            base = y * 4
            row = []
            for x in range(4):
                byte = tile[base + x] if base + x < len(tile) else 0
                row.append(byte & 0x0F)
                row.append(byte >> 4)
            rows.append(row)
    else:
        for y in range(8):
            base = y * 8
            rows.append([tile[base + x] if base + x < len(tile) else 0 for x in range(8)])
    return rows


def render_tiles(
    ncgr: NCGR,
    nclr: NCLR,
    columns: int = 16,
    palette_index: int = 0,
    colors_per_palette: int = 16,
    background: Optional[Tuple[int, int, int, int]] = None,
) -> Image.Image:
    """Coloca los tiles en una rejilla para poder inspeccionarlos."""
    count = max(1, ncgr.tile_count)
    columns = max(1, min(columns, count))
    rows = (count + columns - 1) // columns
    img = Image.new("RGBA", (columns * 8, rows * 8), background or (0, 0, 0, 0))
    pixels = img.load()
    offset = palette_index * colors_per_palette
    for i, tile in enumerate(ncgr.tiles):
        cx = (i % columns) * 8
        cy = (i // columns) * 8
        matrix = tile_to_pixels(tile, ncgr.bpp)
        for y, row in enumerate(matrix):
            for x, index in enumerate(row):
                ci = offset + index
                if index == 0:
                    continue
                color = nclr.colors[ci] if ci < len(nclr.colors) else (255, 0, 255, 255)
                pixels[cx + x, cy + y] = color
    return img


def render_nscr(
    nscr: NSCR,
    ncgr: NCGR,
    nclr: NCLR,
    colors_per_palette: int = 16,
    background: Tuple[int, int, int, int] = (0, 0, 0, 255),
) -> Image.Image:
    """Compone un mapa de tiles completo."""
    width = max(8, nscr.width_px)
    height = max(8, nscr.height_px)
    img = Image.new("RGBA", (width, height), background)
    pixels = img.load()
    tw = nscr.tiles_wide or 1
    for idx, entry in enumerate(nscr.entries):
        tile_index = entry & 0x03FF
        hflip = bool(entry & 0x0400)
        vflip = bool(entry & 0x0800)
        pal = (entry >> 12) & 0x0F
        if tile_index >= ncgr.tile_count:
            continue
        matrix = tile_to_pixels(ncgr.tiles[tile_index], ncgr.bpp)
        if hflip:
            matrix = [row[::-1] for row in matrix]
        if vflip:
            matrix = matrix[::-1]
        cx = (idx % tw) * 8
        cy = (idx // tw) * 8
        if cx >= width or cy >= height:
            break
        base = pal * colors_per_palette
        for y, row in enumerate(matrix):
            for x, index in enumerate(row):
                if index == 0:
                    continue
                ci = base + index
                color = nclr.colors[ci] if ci < len(nclr.colors) else (255, 0, 255, 255)
                if cx + x < width and cy + y < height:
                    pixels[cx + x, cy + y] = color
    return img


# --------------------------------------------------------------------------- #
# Render de celdas (sprites OAM)
# --------------------------------------------------------------------------- #
def cell_bounds(cell: Cell) -> Tuple[int, int, int, int]:
    """Caja envolvente de una celda en coordenadas de pantalla."""
    if not cell.objects:
        return (0, 0, 8, 8)
    x0 = min(o.x for o in cell.objects)
    y0 = min(o.y for o in cell.objects)
    x1 = max(o.x + o.width for o in cell.objects)
    y1 = max(o.y + o.height for o in cell.objects)
    return (x0, y0, max(8, x1 - x0), max(8, y1 - y0))


def draw_cell(
    cell: Cell,
    ncgr: NCGR,
    nclr: NCLR,
    canvas: Image.Image,
    origin: Tuple[int, int] = (0, 0),
    colors_per_palette: int = 16,
    tile_order: str = "row",
    tile_index_scale: int | None = None,
    tile_index_divisor: int | None = None,
) -> None:
    """Dibuja una celda sobre un canvas RGBA existente.

    Los Digimon usan mapeo 1D: los tiles dentro de un objeto están en orden de
    filas (``ty * tiles_w + tx``). El factor para convertir nombres OAM de
    8bpp a tiles NCGR de 64 bytes sale del campo mappingType1 del NCGR.
    """
    pixels = canvas.load()
    cw, ch = canvas.size
    bx, by = origin
    for obj in cell.objects:
        obj_w, obj_h = obj.dimensions
        tiles_w = max(1, obj_w // 8)
        tiles_h = max(1, obj_h // 8)
        is_8bpp = bool(obj.color_depth)
        base = obj.palette * colors_per_palette if not is_8bpp else 0
        index_scale = tile_index_scale if tile_index_scale is not None else ncgr.tile_index_scale
        index_divisor = tile_index_divisor if tile_index_divisor is not None else ncgr.tile_index_divisor
        if is_8bpp and index_divisor > 1:
            first_tile = obj.tile_index // index_divisor
        else:
            first_tile = obj.tile_index * (index_scale if is_8bpp else 1)
        # Matriz completa del objeto (obj_w x obj_h) con índices de paleta.
        matrix_rows: List[List[int]] = [[0] * obj_w for _ in range(obj_h)]
        for ty in range(tiles_h):
            for tx in range(tiles_w):
                if tile_order == "col":
                    index = first_tile + tx * tiles_h + ty
                else:
                    index = first_tile + ty * tiles_w + tx
                if index >= ncgr.tile_count:
                    continue
                tile = tile_to_pixels(ncgr.tiles[index], ncgr.bpp)
                for y in range(8):
                    dst_y = ty * 8 + y
                    if dst_y >= obj_h:
                        continue
                    row = matrix_rows[dst_y]
                    for x in range(8):
                        dst_x = tx * 8 + x
                        if dst_x < obj_w:
                            row[dst_x] = tile[y][x]
        if obj.hflip:
            matrix_rows = [row[::-1] for row in matrix_rows]
        if obj.vflip:
            matrix_rows = matrix_rows[::-1]
        for y, row in enumerate(matrix_rows):
            py = by + obj.y + y
            if py < 0 or py >= ch:
                continue
            for x, value in enumerate(row):
                if value == 0:
                    continue
                px = bx + obj.x + x
                if px < 0 or px >= cw:
                    continue
                ci = base + value
                color = nclr.colors[ci] if ci < len(nclr.colors) else (255, 0, 255, 255)
                pixels[px, py] = color


def render_cell(
    cell: Cell,
    ncgr: NCGR,
    nclr: NCLR,
    colors_per_palette: int = 16,
    pad: int = 0,
) -> Image.Image:
    """Renderiza una celda recortada a su caja envolvente."""
    x0, y0, w, h = cell_bounds(cell)
    img = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    draw_cell(cell, ncgr, nclr, img, (pad - x0, pad - y0), colors_per_palette)
    return img


def render_cells_sheet(
    ncer: NCER,
    ncgr: NCGR,
    nclr: NCLR,
    columns: int = 8,
    cell_size: int = 64,
    colors_per_palette: int = 16,
    scale: int = 1,
    tile_order: str = "row",
    tile_index_scale: int | None = None,
    tile_index_divisor: int | None = None,
) -> Image.Image:
    """Rejilla de celdas con un único ancla compartida para todo el banco.

    Los offsets OAM son relativos al origen de la celda. Recortar y centrar cada
    pose de forma independiente desplaza los Digimon durante la animación; se
    calcula una caja común y se dibujan todas las poses con la misma traslación.
    """
    count = max(1, len(ncer.cells))
    columns = max(1, min(columns, count))
    bounds = [cell_bounds(cell) for cell in ncer.cells if cell.objects]
    if bounds:
        x0 = min(bound[0] for bound in bounds)
        y0 = min(bound[1] for bound in bounds)
        x1 = max(bound[0] + bound[2] for bound in bounds)
        y1 = max(bound[1] + bound[3] for bound in bounds)
        frame_size = max(cell_size, x1 - x0, y1 - y0)
        origin = ((frame_size - (x1 - x0)) // 2 - x0,
                  (frame_size - (y1 - y0)) // 2 - y0)
    else:
        frame_size = cell_size
        origin = (frame_size // 2, frame_size // 2)
    rows = (count + columns - 1) // columns
    img = Image.new("RGBA", (columns * frame_size, rows * frame_size), (0, 0, 0, 0))
    for i, cell in enumerate(ncer.cells):
        frame = Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))
        draw_cell(cell, ncgr, nclr, frame, origin, colors_per_palette, tile_order,
                  tile_index_scale, tile_index_divisor)
        img.alpha_composite(frame, ((i % columns) * frame_size, (i // columns) * frame_size))
    if scale != 1:
        img = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
    return img

@dataclass
class CellObject:
    """Una pieza de un frame: qué tile dibujar y dónde."""

    tile_index: int
    x: int
    y: int
    hflip: bool = False
    vflip: bool = False
    palette: int = 0
    double_size: bool = False
    rotation: int = 0
    affine: bool = False
    mosaic: bool = False
    priority: int = 0
    shape: int = 0
    size: int = 0
    color_depth: int = 0

    #: (ancho, alto) en píxeles de cada forma y tamaño de OAM.
    SIZES = {
        0: [(8, 8), (16, 16), (32, 32), (64, 64)],      # cuadrado
        1: [(16, 8), (32, 8), (32, 16), (64, 32)],      # horizontal
        2: [(8, 16), (8, 32), (16, 32), (32, 64)],      # vertical
    }

    @property
    def dimensions(self) -> Tuple[int, int]:
        try:
            return self.SIZES[self.shape][self.size]
        except (KeyError, IndexError):
            return (8, 8)

    @property
    def width(self) -> int:
        return self.dimensions[0]

    @property
    def height(self) -> int:
        return self.dimensions[1]


@dataclass
class Cell:
    width: int
    height: int
    objects: List[CellObject]


@dataclass
class NCER:
    cells: List[Cell]
    labels: List[str] = field(default_factory=list)
    raw: bytes = field(repr=False, default=b"")


def _s16(value: int) -> int:
    return value - 0x10000 if value & 0x8000 else value


def read_ncer(data: bytes) -> NCER:
    """Lee un banco de celdas (bloque 'KBEC').

    En estos juegos el bloque usa una tabla de 8 bytes por celda
    (``u16 numObjetos``, ``u16 ?``, ``u32 offset``) y un *pool* de objetos
    compartido que empieza justo después de la tabla. Los offsets son relativos
    al inicio de ese pool.
    """
    if not is_ncer(data):
        raise ValueError("no es un NCER")

    cells: List[Cell] = []
    labels: List[str] = []
    pos = 0x10
    while pos + 8 <= len(data):
        magic = data[pos : pos + 4]
        size = _u32(data, pos + 4)
        body = pos + 8
        if magic == b"KBEC":
            cell_count = _u16(data, body) if body + 2 <= len(data) else 0
            use_bounds = bool(_u16(data, body + 2) & 1) if body + 4 <= len(data) else False
            table_off = _u32(data, body + 4) if body + 8 <= len(data) else 0x18
            table = body + (table_off or 0x18)
            cell_entry_size = 16 if use_bounds else 8
            pool = table + cell_count * cell_entry_size
            for i in range(cell_count):
                entry = table + i * cell_entry_size
                if entry + cell_entry_size > len(data):
                    break
                obj_count = _u16(data, entry)
                obj_off = _u32(data, entry + 4)
                cell = _parse_cell(data, pool + obj_off, obj_count)
                cells.append(cell)
        elif magic == b"LBAL":
            labels = _parse_labels(data, body, max(0, size - 8))
        if size <= 8:
            break
        pos += size
    return NCER(cells=cells, labels=labels, raw=data)


def _parse_cell(data: bytes, start: int, obj_count: int) -> Cell:
    objects: List[CellObject] = []
    p = start
    for _ in range(obj_count):
        if p + 6 > len(data):
            break
        attr0, attr1, attr2 = struct.unpack_from("<HHH", data, p)
        p += 6
        # attr0: bits 0-7 Y, bit 8 afin, bit 9 doble tamano, bits 10-11 modo,
        #        bit 12 mosaico, bit 13 profundidad, bits 14-15 forma
        # attr1: bits 0-8 X, bit 12 H flip, bit 13 V flip, bits 14-15 tamano
        # attr2: bits 0-9 tile, bits 10-11 prioridad, bits 12-15 paleta
        if attr0 & 0x0100:
            # Los objetos afines llevan una matriz extra de 4 u16.
            p += 8
        y = attr0 & 0x00FF
        if y > 127:
            y -= 256
        x = attr1 & 0x01FF
        if x > 255:
            x -= 512
        objects.append(
            CellObject(
                tile_index=attr2 & 0x03FF,
                x=x,
                y=y,
                hflip=bool(attr1 & 0x1000),
                vflip=bool(attr1 & 0x2000),
                palette=(attr2 >> 12) & 0x0F,
                double_size=bool(attr0 & 0x0200),
                affine=bool(attr0 & 0x0100),
                priority=(attr2 >> 10) & 0x03,
                shape=(attr0 >> 14) & 0x03,
                size=(attr1 >> 14) & 0x03,
                color_depth=(attr0 >> 13) & 0x01,
            )
        )
    return Cell(width=0, height=0, objects=objects)


def _parse_labels(data: bytes, start: int, size: int) -> List[str]:
    """Etiquetas del bloque LBAL: cadenas ASCII terminadas en 0."""
    end = min(len(data), start + size)
    labels: List[str] = []
    p = start
    # Los 4 primeros bytes son reservados; después vienen cadenas acabadas en 0.
    while p < end:
        if 32 <= data[p] < 127:
            q = p
            while q < end and data[q] != 0:
                q += 1
            text = data[p:q].decode("ascii", "replace")
            if text:
                labels.append(text)
            p = q + 1
        else:
            p += 1
    return labels


@dataclass
class AnimationFrame:
    cell_index: int
    duration: int
    hflip: bool = False
    vflip: bool = False


@dataclass
class Animation:
    name: str
    frames: List[AnimationFrame]
    loop_mode: int = 2


@dataclass
class NANR:
    animations: List[Animation]
    cell_data: List[int] = field(default_factory=list)
    raw: bytes = field(repr=False, default=b"")


def read_nanr(data: bytes) -> NANR:
    """Lee los bancos NANR/KNBA y el subconjunto de escenas UATA/FNTA.

    Un banco de animaciones contiene dos flujos:

    * 'UATA'/'ATAD' -> escenas: series de pares (indice de celda, duracion)
      con un bit de fin al final.
    * 'FNTA' -> resultados: por cada animacion, (tipo, numFrames, inicio).
    """
    if not is_nanr(data):
        raise ValueError("no es un NANR")

    scene_start = scene_end = 0
    frame_start = frame_end = 0
    anim_count = 0
    scenes: List[List[Tuple[int, int]]] = []
    result_table: List[Tuple[int, int, int]] = []
    bank_body = bank_end = 0
    labels_body = labels_end = 0

    pos = 0x10
    while pos + 8 <= len(data):
        magic = data[pos : pos + 4]
        size = _u32(data, pos + 4)
        body = pos + 8
        if magic in (b"KNBA", b"ABNK"):
            anim_count = _u16(data, body)
            bank_body, bank_end = body, min(len(data), pos + size)
        elif magic == b"LBAL":
            labels_body, labels_end = body, min(len(data), pos + size)
        elif magic == b"ATAD":
            scene_start, scene_end = body, min(len(data), pos + size)
        elif magic == b"FNTA":
            frame_start, frame_end = body, min(len(data), pos + size)
        if size <= 8:
            break
        pos += size

    # Nitro chunk IDs are little-endian reversed (KNBA is ABNK). This layout
    # is the one used by the Digimon battle banks: 16-byte sequences, 8-byte
    # duration records, then cell-index properties.
    if bank_body and bank_body + 0x18 <= bank_end:
        sequence_count = _u16(data, bank_body)
        frame_count = _u16(data, bank_body + 2)
        sequence_offset = _u32(data, bank_body + 4)
        frames_offset = _u32(data, bank_body + 8)
        properties_offset = _u32(data, bank_body + 12)
        sequence_base = bank_body + sequence_offset
        frame_base = bank_body + frames_offset
        properties_base = bank_body + properties_offset
        labels: List[str] = []
        if labels_body and labels_body + sequence_count * 4 <= labels_end:
            label_area = labels_body + sequence_count * 4
            for index in range(sequence_count):
                string_at = label_area + _u32(data, labels_body + index * 4)
                string_end = data.find(b"\0", string_at, labels_end)
                if string_at < labels_end and string_end >= 0:
                    labels.append(data[string_at:string_end].decode("ascii", "replace"))
                else:
                    labels.append(f"anim{index}")

        animations: List[Animation] = []
        for sequence_index in range(sequence_count):
            sequence_at = sequence_base + sequence_index * 16
            if sequence_at + 16 > bank_end:
                break
            count = _u32(data, sequence_at)
            animation_type = _u16(data, sequence_at + 4)
            loop_mode = _u32(data, sequence_at + 8)
            first_frame = _u32(data, sequence_at + 12)
            frames: List[AnimationFrame] = []
            for frame_index in range(count):
                frame_at = frame_base + first_frame + frame_index * 8
                if frame_at + 8 > bank_end:
                    break
                property_at = properties_base + _u32(data, frame_at)
                duration = _u16(data, frame_at + 4)
                if property_at + 2 > bank_end:
                    break
                cell_index = _u16(data, property_at)
                frames.append(AnimationFrame(cell_index=cell_index, duration=max(1, duration)))
            if frames:
                name = labels[sequence_index] if sequence_index < len(labels) else f"anim{sequence_index}"
                animations.append(Animation(name=name, frames=frames, loop_mode=loop_mode))
        return NANR(animations=animations, raw=data)

    # Escenas: u16 indice de celda, u16 duracion; bit 0xFFFF marca el final.
    p = scene_start
    current: List[Tuple[int, int]] = []
    while p + 4 <= scene_end:
        cell, dur = struct.unpack_from("<HH", data, p)
        p += 4
        if cell == 0xFFFF:
            if current:
                scenes.append(current)
            current = []
            continue
        current.append((cell, dur))
        # El bit 0x8000 del indice indica el último frame de la secuencia.
    if current:
        scenes.append(current)

    # Tabla de resultados: u8 tipo, u8 numFrames, u16 indice de escena,
    # repetida por cada animacion y terminada en 0xFFFF.
    p = frame_start
    while p + 4 <= frame_end:
        ftype, nframes, idx = struct.unpack_from("<BBH", data, p)
        p += 4
        if ftype == 0xFF:
            break
        result_table.append((ftype, nframes, idx))

    animations: List[Animation] = []
    for i, (ftype, nframes, idx) in enumerate(result_table):
        frames: List[AnimationFrame] = []
        scene = scenes[idx] if idx < len(scenes) else []
        for cell_index, duration in scene:
            frames.append(
                AnimationFrame(cell_index=cell_index & 0x7FFF, duration=duration)
            )
        animations.append(Animation(name=f"anim{i}", frames=frames))
    return NANR(animations=animations, raw=data)
