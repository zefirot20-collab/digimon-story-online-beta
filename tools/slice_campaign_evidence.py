from pathlib import Path
import hashlib
import json

from PIL import Image


source_path = Path("assets/items/campaign-evidence-source.png")
manifest_path = Path("assets/items/spritecook-assets.json")
source = Image.open(source_path).convert("RGBA")
names = ["faro-record", "chronicle-cube", "tide-core", "mirror-fragment", "root-seed", "nexus-key"]
boxes = [(column * 42, row * 42, (column + 1) * 42, (row + 1) * 42)
         for row in range(2) for column in range(3)]
manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
source_hash = hashlib.sha256(source_path.read_bytes()).hexdigest()
asset_id = "0ac5b59f-e8d0-422b-97ae-80b5745d209d"
job_id = "f7275f68-3f08-48a3-84f4-2c79c9ef27d5"

manifest["assets"] = [entry for entry in manifest.get("assets", []) if entry.get("id") != asset_id]
manifest["assets"].append({
    "id": asset_id,
    "jobId": job_id,
    "file": str(source_path).replace("\\", "/"),
    "sha256": source_hash,
    "width": source.width,
    "height": source.height,
    "label": "Hoja de seis evidencias de campaña · SpriteCook",
})
manifest["sheets"] = [entry for entry in manifest.get("sheets", []) if entry.get("assetId") != asset_id]
manifest["sheets"].append({
    "tool": "SpriteCook",
    "projectId": "a041a620-f94b-42c3-868a-0098716725cc",
    "assetId": asset_id,
    "jobId": job_id,
    "file": str(source_path).replace("\\", "/"),
    "sha256": source_hash,
    "width": source.width,
    "height": source.height,
})
manifest["slices"] = [entry for entry in manifest.get("slices", []) if entry.get("itemId") not in names]

for name, box in zip(names, boxes):
    tile = source.crop(box)
    pixels = tile.load()
    for y in range(tile.height):
        for x in range(tile.width):
            red, green, blue, alpha = pixels[x, y]
            if (13 <= red <= 19 and 22 <= green <= 28 and 16 <= blue <= 24
                    and max(red, green, blue) - min(red, green, blue) <= 10):
                pixels[x, y] = (red, green, blue, 0)
    output_path = Path(f"assets/items/{name}.png")
    tile.save(output_path, optimize=True)
    manifest["slices"].append({
        "itemId": name,
        "file": str(output_path).replace("\\", "/"),
        "x": box[0], "y": box[1], "width": 42, "height": 42,
        "sha256": hashlib.sha256(output_path.read_bytes()).hexdigest(),
    })

manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

preview = Image.new("RGBA", (126, 84), (24, 33, 29, 255))
for index, name in enumerate(names):
    tile = Image.open(f"assets/items/{name}.png").convert("RGBA")
    preview.alpha_composite(tile, (index % 3 * 42, index // 3 * 42))
preview.save("campaign-evidence-preview.png")
print("Created six transparent campaign evidence icons and updated the SpriteCook manifest.")
