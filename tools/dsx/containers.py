"""Contenedores propios de los Digimon Story de NDS.

Se han identificado dos variantes de archivo ``.PAK``:

**PAK v1** (Digimon World DS, Dawn, Dusk)::

    u32  cantidad
    { u32 offset; u32 tamano } * cantidad
    ...datos...

El bit 31 de ``tamano`` aparece en la mayoría de entradas; el tamaño real es
``tamano & 0x7FFFFFFF``.

**PAK v2** (Lost Evolution, Super Xros Wars)::

    u32  cantidad
    char[4] version ("2.01")
    u32  reservado
    u32  reservado
    { u32 offset; u32 tamano_desc; u32 tamano_comp; u32 flags } * cantidad
    ...datos...

``tamano_comp`` es lo que ocupa la entrada en disco y ``tamano_desc`` lo que
ocupa una vez descomprimida (coinciden si no está comprimida).
"""
from __future__ import annotations

import struct
from dataclasses import dataclass, field
from typing import Iterator, List, Optional

__all__ = ["PakEntry", "Pak", "is_pak", "parse_pak", "PakV2", "parse_pak_v2"]


@dataclass
class PakEntry:
    index: int
    offset: int
    size: int
    stored_size: int
    flags: int
    data: bytes = b""

    @property
    def compressed_flag(self) -> bool:
        return bool(self.flags & 0x80000000)


@dataclass
class Pak:
    version: int  # 1 o 2
    entries: List[PakEntry] = field(default_factory=list)
    header_size: int = 0

    def __len__(self) -> int:
        return len(self.entries)

    def __iter__(self) -> Iterator[PakEntry]:
        return iter(self.entries)


def _looks_like_v1(data: bytes) -> Optional[int]:
    if len(data) < 8:
        return None
    count = struct.unpack_from("<I", data, 0)[0]
    if not (0 < count <= 200_000):
        return None
    header = 4 + count * 8
    if header > len(data):
        return None
    first_off = struct.unpack_from("<I", data, 4)[0]
    if first_off != header:
        return None
    prev_end = header
    for i in range(count):
        off, size = struct.unpack_from("<II", data, 4 + i * 8)
        size &= 0x7FFFFFFF
        if off < header or off + size > len(data):
            return None
        prev_end = max(prev_end, off + size)
    return count


def _looks_like_v2(data: bytes) -> Optional[int]:
    if len(data) < 16 or data[4:8] != b"2.01":
        return None
    count = struct.unpack_from("<I", data, 0)[0]
    if not (0 < count <= 200_000):
        return None
    header = 16 + count * 16
    if header > len(data):
        return None
    first_off = struct.unpack_from("<I", data, 16)[0]
    if first_off != header:
        return None
    for i in range(count):
        off, _desc, comp, _flags = struct.unpack_from("<IIII", data, 16 + i * 16)
        if off < header or off + comp > len(data):
            return None
    return count


def is_pak(data: bytes) -> bool:
    return _looks_like_v2(data) is not None or _looks_like_v1(data) is not None


def parse_pak(data: bytes) -> Pak:
    """Parsea un PAK v1 o v2 y devuelve sus entradas con los datos ya cortados."""
    count = _looks_like_v2(data)
    if count is not None:
        pak = Pak(version=2, header_size=16 + count * 16)
        for i in range(count):
            off, desc, comp, flags = struct.unpack_from("<IIII", data, 16 + i * 16)
            pak.entries.append(
                PakEntry(i, off, desc, comp, flags, data[off : off + comp])
            )
        return pak

    count = _looks_like_v1(data)
    if count is not None:
        pak = Pak(version=1, header_size=4 + count * 8)
        for i in range(count):
            off, size = struct.unpack_from("<II", data, 4 + i * 8)
            flags = size & 0x80000000
            size &= 0x7FFFFFFF
            pak.entries.append(PakEntry(i, off, size, size, flags, data[off : off + size]))
        return pak

    raise ValueError("el archivo no es un PAK de Digimon Story")


# Alias explícitos para quien prefiera la nomenclatura por versión.
def parse_pak_v1(data: bytes) -> Pak:
    count = _looks_like_v1(data)
    if count is None:
        raise ValueError("no es un PAK v1")
    pak = Pak(version=1, header_size=4 + count * 8)
    for i in range(count):
        off, size = struct.unpack_from("<II", data, 4 + i * 8)
        flags = size & 0x80000000
        size &= 0x7FFFFFFF
        pak.entries.append(PakEntry(i, off, size, size, flags, data[off : off + size]))
    return pak


def parse_pak_v2(data: bytes) -> Pak:
    if _looks_like_v2(data) is None:
        raise ValueError("no es un PAK v2")
    return parse_pak(data)
