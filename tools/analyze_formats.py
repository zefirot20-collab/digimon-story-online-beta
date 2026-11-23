"""Analiza la estructura real de las ROMs: contenedores, compresión y formatos.

Genera ``database/format_report.json`` y un resumen por consola.

Uso:
    python tools/analyze_formats.py [--rom NOMBRE] [--limit N]
"""
from __future__ import annotations

import argparse
import json
import struct
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import ndspy.rom

from dsx import compression as comp
from dsx import containers as cont

ROOT = Path(__file__).resolve().parent.parent

MAGIC_NAMES = {
    b"RGCN": "NCGR",
    b"RLCN": "NCLR",
    b"RCSN": "NSCR",
    b"RECN": "NCER",
    b"RNAN": "NANR",
    b"RGBA": "RGBA",
    b"NFTR": "NFTR",
    b"BMD0": "BMD0",
    b"BTX0": "BTX0",
    b"NARC": "NARC",
    b"SDAT": "SDAT",
    b"SSEQ": "SSEQ",
    b"SBNK": "SBNK",
    b"SWAR": "SWAR",
    b"STRM": "STRM",
    b"SWAV": "SWAV",
}


def magic_of(data: bytes) -> str:
    if len(data) < 4:
        return "corto"
    name = MAGIC_NAMES.get(data[:4])
    if name:
        return name
    if data[:4] == b"\x24\xff\xae\x51":
        return "LZ11-nitro"
    if data[0] == 0x30 and data[1] == 0x50:
        return "NFTR?"
    return "desconocido"


def describe(data: bytes, depth: int = 0) -> dict:
    """Describe un blob: compresión, contenedor y formato interno."""
    info: dict = {"size": len(data), "magic": magic_of(data)}
    if not data:
        info["kind"] = "vacio"
        return info

    dec = comp.try_decompress(data)
    if dec is not None:
        info["compression"] = comp.compression_kind(data)
        info["kind"] = "comprimido"
        inner = describe(dec, depth + 1)
        inner["size"] = len(dec)
        info["inner"] = inner
        return info

    if cont.is_pak(data):
        pak = cont.parse_pak(data)
        info["kind"] = f"PAKv{pak.version}"
        inner_magics: Counter[str] = Counter()
        inner_kinds: Counter[str] = Counter()
        for entry in pak.entries:
            e = describe(entry.data, depth + 1)
            inner_magics[e["inner"]["magic"] if e["kind"] == "comprimido" else e["magic"]] += 1
            inner_kinds[e["kind"]] += 1
        info["entries"] = len(pak)
        info["entryKinds"] = dict(inner_kinds)
        info["entryMagics"] = dict(inner_magics.most_common())
        return info

    info["kind"] = "crudo"
    return info


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--rom", default=None, help="solo este archivo de ROM")
    ap.add_argument("--limit", type=int, default=0, help="procesar solo N archivos")
    ap.add_argument("--json", default=str(ROOT / "database" / "format_report.json"))
    args = ap.parse_args()

    roms = sorted(ROOT.glob("*.nds"))
    if args.rom:
        roms = [r for r in roms if args.rom.lower() in r.name.lower()]

    report = {"roms": []}
    for rom_path in roms:
        print(f"\n=== {rom_path.name} ===", flush=True)
        rom = ndspy.rom.NintendoDSRom.fromFile(str(rom_path))
        names = rom.filenames
        entries = []
        kind_counter: Counter[str] = Counter()
        ext_kind: dict[str, Counter[str]] = defaultdict(Counter)
        dir_kind: dict[str, Counter[str]] = defaultdict(Counter)
        inner_by_dir: dict[str, Counter[str]] = defaultdict(Counter)

        total = len(rom.files)
        for fid in range(total):
            if args.limit and len(entries) >= args.limit:
                break
            data = rom.files[fid]
            if data is None:
                continue
            try:
                name = names[fid].lstrip("/")
            except (KeyError, IndexError):
                name = f"_sinnombre/{fid:05d}"
            data = bytes(data)
            d = describe(data)
            d["path"] = name
            entries.append(d)
            kind_counter[d["kind"]] += 1
            ext = Path(name).suffix.lower() or "<sin>"
            ext_kind[ext][d["kind"]] += 1
            top = name.split("/")[0]
            dir_kind[top][d["kind"]] += 1
            inner = d
            while inner.get("kind") == "comprimido" and "inner" in inner:
                inner = inner["inner"]
            if d["kind"] != "crudo":
                inner_by_dir[top][inner["magic"]] += 1

        print("  tipos:", dict(kind_counter))
        for top in sorted(dir_kind):
            print(f"  {top:12s} {dict(dir_kind[top])}")
        print("  formatos internos por carpeta:")
        for top in sorted(inner_by_dir):
            print(f"    {top:12s} {dict(inner_by_dir[top].most_common(8))}")

        report["roms"].append(
            {
                "file": rom_path.name,
                "summary": {k: dict(v) for k, v in dir_kind.items()},
                "entries": entries,
            }
        )

    out = Path(args.json)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"\nInforme escrito en {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
