"""Descompresores de los formatos de compresión de Nitro (Nintendo DS).

Formatos soportados (cabecera de 1 byte: nibble alto = tipo, nibble bajo = variante):

* ``0x10`` LZ10 / LZSS (tamaño u24)
* ``0x11`` LZ11 (tamaño u32)
* ``0x20``/``0x24``/``0x28`` Huffman (tamaño u24; si es 0 se lee un u32 después)
* ``0x30`` RLE (tamaño u24; si es 0 se lee un u32 después)

La implementación sigue la especificación recogida en DSDecmp
(https://github.com/Barubary/dsdecmp, Formats/Nitro) y GBATEK.

Todas las funciones validan el resultado: si el flujo no produce exactamente el
tamaño indicado en la cabecera levantamos ``DecompressError``. Eso permite usar
``try_decompress`` como *detector* fiable: un archivo que empieza por 0x20 pero
es en realidad datos sin comprimir casi nunca supera la validación.
"""
from __future__ import annotations

import struct
from typing import Optional

__all__ = [
    "DecompressError",
    "compression_kind",
    "decompress",
    "try_decompress",
    "lz10_decompress",
    "lz11_decompress",
    "huffman_decompress",
    "rle_decompress",
]


class DecompressError(ValueError):
    """El flujo no es válido o no produce el tamaño declarado."""


def compression_kind(data: bytes) -> Optional[str]:
    """Devuelve el nombre del formato según la cabecera, o ``None``."""
    if not data:
        return None
    kind = data[0] & 0xF0
    if kind == 0x10:
        return "LZ10" if (data[0] & 0x0F) == 0 else f"LZ1{data[0] & 0x0F}"
    if kind == 0x20:
        return "Huffman"
    if kind == 0x30:
        return "RLE"
    return None


def _u24(data: bytes, offset: int) -> int:
    return data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16)


def _header_size(data: bytes) -> tuple[int, int]:
    """Devuelve (tamaño_descomprimido, offset_del_flujo) de una cabecera Nitro."""
    if len(data) < 4:
        raise DecompressError("cabecera incompleta")
    size = _u24(data, 1)
    pos = 4
    if size == 0:
        if len(data) < 8:
            raise DecompressError("cabecera extendida incompleta")
        size = struct.unpack_from("<I", data, 4)[0]
        pos = 8
    return size, pos


# --------------------------------------------------------------------------- #
# LZ10 / LZSS
# --------------------------------------------------------------------------- #
def lz10_decompress(data: bytes) -> bytes:
    if not data or (data[0] & 0xF0) != 0x10:
        raise DecompressError("no es LZ10")
    size, pos = _header_size(data)
    out = bytearray()
    flags = 0
    bits = 0
    n = len(data)
    try:
        while len(out) < size:
            if bits == 0:
                flags = data[pos]
                pos += 1
                bits = 8
            bits -= 1
            if flags & (0x80 >> (7 - bits)):
                out.append(data[pos])
                pos += 1
            else:
                b0 = data[pos]
                b1 = data[pos + 1]
                pos += 2
                length = (b0 >> 4) + 3
                disp = ((b0 & 0x0F) << 8) | b1
                start = len(out) - disp - 1
                if start < 0:
                    raise DecompressError("referencia LZ10 fuera de rango")
                for _ in range(length):
                    out.append(out[start])
                    start += 1
    except IndexError as exc:
        raise DecompressError("flujo LZ10 truncado") from exc
    if len(out) != size:
        raise DecompressError("tamaño LZ10 incorrecto")
    return bytes(out)


# --------------------------------------------------------------------------- #
# LZ11
# --------------------------------------------------------------------------- #
def lz11_decompress(data: bytes) -> bytes:
    if not data or (data[0] & 0xF0) != 0x10 or (data[0] & 0x0F) != 1:
        raise DecompressError("no es LZ11")
    if len(data) < 5:
        raise DecompressError("cabecera LZ11 incompleta")
    size = struct.unpack_from("<I", data, 1)[0]
    pos = 5
    out = bytearray()
    flags = 0
    bits = 0
    n = len(data)
    try:
        while len(out) < size:
            if bits == 0:
                flags = data[pos]
                pos += 1
                bits = 8
            bits -= 1
            if flags & (0x80 >> (7 - bits)):
                out.append(data[pos])
                pos += 1
                continue
            b0 = data[pos]
            indicator = b0 >> 4
            if indicator == 0:
                b1, b2 = data[pos + 1], data[pos + 2]
                pos += 3
                length = (((b0 & 0x0F) << 4) | (b1 >> 4)) + 0x11
                disp = ((b1 & 0x0F) << 8) | b2
            elif indicator == 1:
                b1, b2, b3 = data[pos + 1], data[pos + 2], data[pos + 3]
                pos += 4
                length = (((b0 & 0x0F) << 12) | (b1 << 4) | (b2 >> 4)) + 0x111
                disp = ((b2 & 0x0F) << 8) | b3
            else:
                b1 = data[pos + 1]
                pos += 2
                length = indicator + 1
                disp = ((b0 & 0x0F) << 8) | b1
            start = len(out) - disp - 1
            if start < 0:
                raise DecompressError("referencia LZ11 fuera de rango")
            for _ in range(length):
                out.append(out[start])
                start += 1
    except IndexError as exc:
        raise DecompressError("flujo LZ11 truncado") from exc
    if len(out) != size:
        raise DecompressError("tamaño LZ11 incorrecto")
    return bytes(out)


# --------------------------------------------------------------------------- #
# Huffman
# --------------------------------------------------------------------------- #
def huffman_decompress(data: bytes) -> bytes:
    """Huffman de Nitro (bloques de 4 u 8 bits).

    Tabla de árbol: cada nodo es un byte.
      * bit7 -> el hijo 0 es dato; bit6 -> el hijo 1 es dato
      * bits 0-5 -> desplazamiento: hijo0 en ``(addr & ~1) + offset*2 + 2``,
        hijo1 en la dirección siguiente.
    """
    if not data or (data[0] & 0xF0) != 0x20:
        raise DecompressError("no es Huffman")
    block_bits = data[0] & 0x0F
    # Las variantes conocidas son 4 (0x24) y 8 (0x28). En algunos juegos la
    # cabecera es 0x20 y el flujo resultante es de 8 bits.
    if block_bits == 4:
        block_bits = 4
    else:
        block_bits = 8

    size, pos = _header_size(data)
    if pos >= len(data):
        raise DecompressError("árbol Huffman ausente")
    tree_size_raw = data[pos]
    pos += 1
    tree_start = pos
    tree_len = (tree_size_raw + 1) * 2
    if tree_start + tree_len > len(data):
        raise DecompressError("árbol Huffman fuera del archivo")

    # Dirección del hijo 0 de un nodo: se redondea a par y se suma el
    # desplazamiento; el hijo 1 ocupa el byte siguiente.
    def child_addr(addr: int, offset: int) -> int:
        return (addr & ~1) + offset * 2 + 2

    out = bytearray()
    # Decodificación
    bitstream = tree_start + tree_len
    if bitstream >= len(data):
        raise DecompressError("bitstream Huffman ausente")

    word = 0
    bits_left = 0
    byte_pos = bitstream
    half = -1
    guard = 0
    limit = size * 8 + 64  # cada byte necesita al menos 1 bit
    while len(out) < size:
        guard += 1
        if guard > limit:
            raise DecompressError("bucle Huffman infinito")
        addr = tree_start
        while True:
            if addr >= tree_start + tree_len or addr >= len(data):
                raise DecompressError("nodo Huffman fuera del árbol")
            node = data[addr]
            if bits_left == 0:
                if byte_pos + 4 > len(data):
                    raise DecompressError("bitstream Huffman truncado")
                word = struct.unpack_from(">I", data, byte_pos)[0]
                byte_pos += 4
                bits_left = 32
            bits_left -= 1
            base = child_addr(addr, node & 0x3F)
            if base + 1 >= len(data):
                raise DecompressError("nodo Huffman fuera del archivo")
            if word & (1 << bits_left):
                # hijo 1: el byte de datos está en base+1 si el flag está activo
                if node & 0x40:
                    value = data[base + 1]
                    break
                addr = base + 1
            else:
                if node & 0x80:
                    value = data[base]
                    break
                addr = base
        if block_bits == 4:
            value &= 0x0F
            if half < 0:
                half = value << 4
            else:
                out.append(half | value)
                half = -1
        else:
            out.append(value & 0xFF)
    if len(out) != size:
        raise DecompressError("tamaño Huffman incorrecto")
    return bytes(out)


# --------------------------------------------------------------------------- #
# RLE
# --------------------------------------------------------------------------- #
def rle_decompress(data: bytes) -> bytes:
    if not data or (data[0] & 0xF0) != 0x30:
        raise DecompressError("no es RLE")
    size, pos = _header_size(data)
    out = bytearray()
    n = len(data)
    while len(out) < size:
        if pos >= n:
            raise DecompressError("flujo RLE truncado")
        flag = data[pos]
        pos += 1
        if flag & 0x80:
            length = (flag & 0x7F) + 3
            if pos >= n:
                raise DecompressError("flujo RLE truncado")
            value = data[pos]
            pos += 1
            if len(out) + length > size:
                raise DecompressError("RLE se pasa del tamaño declarado")
            out += bytes([value]) * length
        else:
            length = (flag & 0x7F) + 1
            if pos + length > n:
                raise DecompressError("flujo RLE truncado")
            out += data[pos : pos + length]
            pos += length
    if len(out) != size:
        raise DecompressError("tamaño RLE incorrecto")
    return bytes(out)


# --------------------------------------------------------------------------- #
# API pública
# --------------------------------------------------------------------------- #
_DECODERS = {
    0x10: lz10_decompress,
    0x11: lz11_decompress,
    0x20: huffman_decompress,
    0x24: huffman_decompress,
    0x28: huffman_decompress,
    0x30: rle_decompress,
}


def decompress(data: bytes) -> bytes:
    """Descomprime usando el tipo indicado por el primer byte."""
    if not data:
        raise DecompressError("flujo vacío")
    decoder = _DECODERS.get(data[0])
    if decoder is None:
        raise DecompressError(f"tipo de compresión desconocido 0x{data[0]:02X}")
    return decoder(data)


def try_decompress(data: bytes) -> Optional[bytes]:
    """Intenta descomprimir; devuelve ``None`` si no es un flujo comprimido válido."""
    if not data or data[0] not in _DECODERS:
        return None
    try:
        out = decompress(data)
    except (DecompressError, struct.error):
        return None
    # Un flujo comprimido nunca debería crecer de forma absurda ni quedarse en nada.
    if not out:
        return None
    return out
