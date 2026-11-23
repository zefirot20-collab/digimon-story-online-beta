"""Exporta hojas animables de los bancos gráficos Nitro de todas las ROM NDS locales.

Requiere: uv run --python 3.15 --with ndspy --with pillow python tools/extract_sprites.py
Genera PNG por personaje y un manifiesto que consume el cliente web.
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

import ndspy.rom
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from dsx import compression as comp, containers as cont, nitro2d as g2  # noqa: E402

OUT = ROOT / "assets" / "sheets_rebuilt"
MANIFEST_PATH = ROOT / "assets" / "sprite-manifest.json"
FRAME_SIZE = 128
SHEET_COLUMNS = 4
EXPORT_ERRORS: Counter[str] = Counter()
ERROR_EXAMPLES: dict[str, str] = {}


def slug(value: str) -> str:
    value = re.sub(r"\[[^]]*\]|\([^)]*\)", "", value)
    value = re.sub(r"[^a-zA-Z0-9]+", "_", value).strip("_").lower()
    return value[:24] or "game"


def decode(data: bytes) -> bytes:
    return comp.try_decompress(data) or data


def normalize_resource(data: bytes, magic: bytes) -> bytes:
    """Algunas entradas PAK v2 llevan longitud y byte centinela delante del Nitro."""
    data = decode(data)
    offset = data.find(magic, 0, 16)
    if offset < 0:
        raise ValueError(f"no contiene {magic.decode('ascii', 'replace')}")
    return data[offset:]


def file_paths(rom) -> list[str]:
    if not hasattr(rom, "_dso_file_paths"):
        rom._dso_file_paths = []
        for index in range(len(rom.files)):
            try:
                rom._dso_file_paths.append(rom.filenames.filenameOf(index) or "")
            except (IndexError, ValueError):
                rom._dso_file_paths.append("")
    return rom._dso_file_paths


def get_named_file(rom, filename: str) -> bytes | None:
    target = filename.replace("\\", "/").lower()
    for index, name in enumerate(file_paths(rom)):
        if name and name.replace("\\", "/").lower() == target:
            try:
                return bytes(rom.files[index])
            except Exception:
                return None
    return None


def read_packages(rom, names: dict[str, str]) -> dict[str, list[bytes]] | None:
    packages = {}
    for kind, filename in names.items():
        raw = get_named_file(rom, filename)
        if raw is None:
            return None
        pak = cont.parse_pak(decode(raw))
        packages[kind] = [decode(entry.data) for entry in pak.entries]
    return packages


def animation_manifest(nanr: g2.NANR, cell_count: int) -> dict:
    animations = {}
    for index, animation in enumerate(nanr.animations):
        frames = [frame.cell_index for frame in animation.frames if frame.cell_index < cell_count]
        durations = [max(1, frame.duration) * (1000 / 60) for frame in animation.frames if frame.cell_index < cell_count]
        if frames:
            animations[animation.name or f"anim{index}"] = {
                "frames": frames,
                "durations": durations,
                "fps": 8,
                "loopMode": animation.loop_mode,
                "loop": animation.loop_mode in (2, 4),
                "pingPong": animation.loop_mode == 4,
            }
    if not animations and cell_count:
        # Sin secuencia NANR no hay base para deducir que las primeras celdas
        # sean fotogramas consecutivos. Mantener una pose evita mezclar piezas
        # o animaciones distintas como si fueran un ciclo.
        animations["idle"] = {"frames": [0], "durations": [1000], "fps": 1, "loop": True}
    return animations


def export_one(game: str, kind: str, index: int, ncgr_data: bytes, nclr_data: bytes,
               ncer_data: bytes, nanr_data: bytes) -> dict | None:
    try:
        ncgr = g2.read_ncgr(normalize_resource(ncgr_data, b"RGCN"))
        nclr = g2.read_nclr(normalize_resource(nclr_data, b"RLCN"))
        ncer = g2.read_ncer(normalize_resource(ncer_data, b"RECN"))
        nanr = g2.read_nanr(normalize_resource(nanr_data, b"RNAN"))
        if not ncer.cells:
            EXPORT_ERRORS["empty cell bank"] += 1
            return None
        sheet = g2.render_cells_sheet(
            ncer, ncgr, nclr, columns=SHEET_COLUMNS, cell_size=FRAME_SIZE
        )
        if sheet.getchannel("A").getbbox() is None:
            EXPORT_ERRORS["transparent cell bank"] += 1
            return None
        relpath = Path(game) / f"{kind}_{index:04d}.png"
        target = OUT / relpath
        target.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(target, optimize=True)
        frame_size = sheet.width // min(SHEET_COLUMNS, len(ncer.cells))
        sprite_id = f"{game}_{kind}_{index:04d}"
        return {
            "id": sprite_id,
            "src": f"sheets_rebuilt/{relpath.as_posix()}",
            "frameWidth": frame_size,
            "frameHeight": frame_size,
            "columns": sheet.width // frame_size,
            "sourceIndex": index,
            "sourceBank": kind,
            "animations": animation_manifest(nanr, len(ncer.cells)),
        }
    except Exception as exc:  # Some banks include non-visual or variant records.
        reason = f"{type(exc).__name__}: {str(exc)[:100]}"
        EXPORT_ERRORS[reason] += 1
        ERROR_EXAMPLES.setdefault(reason, f"{game}/{kind}/{index}")
        return None


def export_parallel_packages(rom, game: str, names: dict[str, str], kind: str) -> list[dict]:
    packages = read_packages(rom, names)
    if packages is None:
        return []
    count = min(len(items) for items in packages.values())
    output = []
    for index in range(count):
        entry = export_one(
            game, kind, index,
            packages["ncgr"][index], packages["nclr"][index],
            packages["ncer"][index], packages["nanr"][index],
        )
        if entry:
            output.append(entry)
        if index and index % 250 == 0:
            print(f"  {game}/{kind}: {index}/{count}", flush=True)
    return output


def export_battle_groups(rom, game: str, filename: str) -> list[dict]:
    raw = get_named_file(rom, filename)
    if raw is None:
        return []
    pak = cont.parse_pak(decode(raw))
    output = []
    # These games store each Digimon as five adjacent Nitro resources:
    # NCGR, NCLR, NCER, NANR, plus one auxiliary entry.
    for index in range(max(0, (len(pak.entries) - 1) // 5)):
        base = 1 + index * 5
        if base + 3 >= len(pak.entries):
            break
        records = [decode(pak.entries[base + offset].data) for offset in range(4)]
        entry = export_one(game, "battle", index, *records)
        if entry:
            output.append(entry)
        if index and index % 50 == 0:
            print(f"  {game}/battle: {index}", flush=True)
    return output


def export_numbered_files(rom, game: str) -> list[dict]:
    """Digimon World DS stores the same four Nitro resources as numbered files."""
    output = []
    for index in range(2000):
        parts = [get_named_file(rom, f"dat/BTCHR/{index}.{ext}") for ext in ("c", "p", "l", "n")]
        if not any(parts):
            if index > 250:
                break
            continue
        if any(part is None for part in parts):
            continue
        entry = export_one(game, "battle", index, *(decode(part) for part in parts))
        if entry:
            output.append(entry)
    return output


def main() -> None:
    rom_paths = sorted(ROOT.glob("*.nds"))
    manifest = {}
    for rom_path in rom_paths:
        game = slug(rom_path.stem)
        print(f"Exportando {rom_path.name}", flush=True)
        try:
            rom = ndspy.rom.NintendoDSRom.fromFile(str(rom_path))
        except Exception as exc:
            print(f"  no se pudo abrir: {exc}", file=sys.stderr)
            continue

        names = file_paths(rom)
        if any(name and name.lower().endswith("/btchr.pak") for name in names):
            paths = [n for n in names if n and n.lower().endswith("/btchr.pak")]
            if paths:
                manifest.update({entry["id"]: entry for entry in export_battle_groups(rom, game, paths[0])})
        if any(name and name.lower().startswith("dat/btchr/") for name in names):
            manifest.update({entry["id"]: entry for entry in export_numbered_files(rom, game)})

        archive_sets = (
            {
                "ncgr": "dat/SPR_CHR.PAK", "nclr": "dat/SPR_PAL.PAK",
                "ncer": "dat/SPR_CEL.PAK", "nanr": "dat/SPR_ANM.PAK",
            },
            {
                "ncgr": "SPR_NCGR.PAK", "nclr": "SPR_NCLR.PAK",
                "ncer": "SPR_NCER.PAK", "nanr": "SPR_NANR.PAK",
            },
        )
        for bank, names in enumerate(archive_sets):
            entries = export_parallel_packages(rom, game, names, f"field{bank}")
            manifest.update({entry["id"]: entry for entry in entries})

    MANIFEST_PATH.write_text(
        json.dumps({"sprites": manifest}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"Exportadas {len(manifest)} hojas en {OUT}")
    print(f"Manifiesto: {MANIFEST_PATH}")
    if EXPORT_ERRORS:
        print("Registros omitidos (agrupados por causa):")
        for reason, count in EXPORT_ERRORS.most_common(12):
            print(f"  {count}: {reason} [ejemplo {ERROR_EXAMPLES.get(reason, '-') }]")


if __name__ == "__main__":
    main()
