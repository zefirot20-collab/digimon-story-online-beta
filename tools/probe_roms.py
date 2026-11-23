"""Perfila las ROMs locales: cabecera, tabla de archivos, extensiones y magics.

Uso:
    python tools/probe_roms.py [--json database/rom_profile.json]
"""
from __future__ import annotations

import argparse
import json
import struct
import sys
from collections import Counter, defaultdict
from pathlib import Path

import ndspy.rom

ROOT = Path(__file__).resolve().parent.parent

MAGICS = {
    b"NARC": "NARC",
    b"RGCN": "NCGR (tiles)",
    b"RLCN": "NCLR (paleta)",
    b"RCSN": "NSCR (mapa)",
    b"RECN": "NCER (celdas)",
    b"RNAN": "NANR (animacion)",
    b"RGBA": "RGBA (tiles 8bpp)",
    b"SDAT": "SDAT (audio)",
    b"SSEQ": "SSEQ (secuencia)",
    b"SBNK": "SBNK (banco)",
    b"SWAR": "SWAR (wave arc)",
    b"STRM": "STRM (stream)",
    b"SWAV": "SWAV (sample)",
    b"BMD0": "BMD0 (modelo)",
    b"BTX0": "BTX0 (textura)",
    b"NSBMD": "NSBMD (modelo)",
    b"NSBTX": "NSBTX (textura)",
    b"LZ77": "LZ77",
}


def read_magic(data: bytes) -> str:
    if len(data) < 4:
        return "short"
    for magic, name in MAGICS.items():
        if data[:4] == magic:
            return name
    b0 = data[0]
    kind = b0 & 0xF0
    if kind in (0x10, 0x20, 0x30):
        return f"compressed(type {kind >> 4}, ext {b0 & 0xF})"
    return "raw"


def header_info(rom_path: Path) -> dict:
    raw = rom_path.read_bytes()[:0x200]
    return {
        "title": raw[0:12].decode("ascii", "replace").rstrip("\0 "),
        "gameCode": raw[12:16].decode("ascii", "replace"),
        "makerCode": raw[16:18].decode("ascii", "replace"),
        "unitCode": raw[18],
        "encryptionSeed": struct.unpack_from("<H", raw, 0x1E)[0],
        "romSize": struct.unpack_from("<I", raw, 0x80)[0],
        "headerCrc": hex(struct.unpack_from("<H", raw, 0x15E)[0]),
    }


def probe(path: Path) -> dict:
    rom = ndspy.rom.NintendoDSRom.fromFile(str(path))
    names = rom.filenames
    entries = []
    ext_counter: Counter[str] = Counter()
    dir_counter: Counter[str] = Counter()
    magic_counter: Counter[str] = Counter()

    for file_id in range(len(rom.files)):
        data = rom.files[file_id]
        if data is None:
            continue
        try:
            name = names[file_id]
        except Exception:
            name = f"<unnamed {file_id}>"
        name = name.lstrip("/")
        ext = Path(name).suffix.lower() or "<sin ext>"
        ext_counter[ext] += 1
        dir_counter[str(Path(name).parent).split("/")[0]] += 1
        magic = read_magic(bytes(data[:4]))
        magic_counter[magic] += 1
        entries.append(
            {
                "id": file_id,
                "path": name,
                "size": len(data),
                "magic": magic,
            }
        )

    return {
        "file": path.name,
        "header": header_info(path),
        "fileCount": len(entries),
        "totalFileBytes": sum(e["size"] for e in entries),
        "extensions": dict(ext_counter.most_common()),
        "topDirs": dict(dir_counter.most_common(30)),
        "magics": dict(magic_counter.most_common()),
        "files": entries,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", default=str(ROOT / "database" / "rom_profile.json"))
    args = ap.parse_args()

    roms = sorted(ROOT.glob("*.nds"))
    if not roms:
        print("No se encontraron ROMs .nds")
        return 1

    profile = {"roms": []}
    for rom_path in roms:
        print(f"\n=== {rom_path.name} ===", flush=True)
        info = probe(rom_path)
        profile["roms"].append(info)
        h = info["header"]
        print(f"  titulo={h['title']!r} codigo={h['gameCode']} maker={h['makerCode']} unit={h['unitCode']}")
        print(f"  archivos={info['fileCount']} bytes={info['totalFileBytes']:,}")
        print("  extensiones:", ", ".join(f"{k}:{v}" for k, v in list(info["extensions"].items())[:14]))
        print("  dirs:", ", ".join(f"{k}:{v}" for k, v in list(info["topDirs"].items())[:10]))
        print("  magics:", ", ".join(f"{k}:{v}" for k, v in list(info["magics"].items())[:10]))

    out = Path(args.json)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(profile, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"\nPerfil escrito en {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
