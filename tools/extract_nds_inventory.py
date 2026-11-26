import glob
import json
import struct
from pathlib import Path


def ascii_string(data: bytes) -> str:
    return data.decode("ascii", "replace").rstrip("\0").strip()


def read_uint32(header: bytes, offset: int) -> int:
    return struct.unpack_from("<I", header, offset)[0]


def inspect_nds(path: str) -> dict:
    file = Path(path)
    with file.open("rb") as stream:
        header = stream.read(0x200)

    arm9_offset = read_uint32(header, 0x20)
    arm9_size = read_uint32(header, 0x2C)
    arm7_offset = read_uint32(header, 0x30)
    arm7_size = read_uint32(header, 0x3C)
    fat_offset = read_uint32(header, 0x48)
    fat_size = read_uint32(header, 0x4C)
    filename_offset = read_uint32(header, 0x40)
    filename_size = read_uint32(header, 0x44)

    return {
        "file": file.name,
        "bytes": file.stat().st_size,
        "title": ascii_string(header[0:12]),
        "gameCode": ascii_string(header[12:16]),
        "makerCode": ascii_string(header[16:18]),
        "arm9": {"offset": arm9_offset, "size": arm9_size},
        "arm7": {"offset": arm7_offset, "size": arm7_size},
        "fat": {"offset": fat_offset, "size": fat_size},
        "filenameTable": {"offset": filename_offset, "size": filename_size},
        "assetExtraction": "local spritesheets exported",
        "assetExportTool": "tools/extract_sprites.py",
        "assetExportLicenseStatus": "local prototype only; redistribution rights not established",
    }


def main() -> None:
    roms = [inspect_nds(path) for path in sorted(glob.glob("*.nds"))]
    output = {
        "tool": "nds-header-inventory",
        "purpose": "Document local ROM metadata and report sprite export status",
        "roms": roms,
    }
    Path("database").mkdir(exist_ok=True)
    Path("database/nds_inventory.json").write_text(
        json.dumps(output, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(json.dumps(output, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
