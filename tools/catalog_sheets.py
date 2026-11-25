"""Index the extracted source sprite sheets and build a local browser gallery.

Run from the repository root with:
    uv run --with pillow python tools/catalog_sheets.py

This does not change or re-export any image. It only writes catalog.csv and
index.html under assets/sheets/ (which is intentionally excluded from Git).
"""
from __future__ import annotations

import csv
import hashlib
import html
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SHEETS = ROOT / "assets" / "sheets"
OUTPUT = SHEETS / "catalog.csv"
GALLERY = SHEETS / "index.html"


def category_for(path: Path) -> str:
    bank = path.parent.name
    if bank == "battle":
        return "Combate · hojas animadas"
    if bank == "field0":
        return "Campo · interfaz, personajes, iconos y objetos"
    if bank == "field1":
        return "Campo · efectos, personajes y piezas de entorno"
    return "Banco sin clasificar"


def main() -> None:
    rows: list[dict[str, str | int]] = []
    hashes: dict[str, list[str]] = {}
    files = sorted(p for p in SHEETS.glob("**/*.png") if p.is_file())
    for path in files:
        rel = path.relative_to(SHEETS).as_posix()
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        hashes.setdefault(digest, []).append(rel)
        with Image.open(path) as image:
            rgba = image.convert("RGBA")
            bbox = rgba.getchannel("A").getbbox()
            rows.append({
                "game": path.parts[-3] if len(path.parts) >= 3 else "",
                "bank": path.parent.name,
                "category": category_for(path),
                "file": path.name,
                "path": rel,
                "width": image.width,
                "height": image.height,
                "mode": image.mode,
                "alpha_bbox": str(bbox) if bbox else "empty",
                "bytes": path.stat().st_size,
                "sha256": digest,
            })

    with OUTPUT.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]) if rows else ["path"])
        writer.writeheader()
        writer.writerows(rows)

    cards = []
    for row in rows:
        path = html.escape(str(row["path"]), quote=True)
        label = html.escape(str(row["file"]))
        game = html.escape(str(row["game"]))
        bank = html.escape(str(row["bank"]))
        category = html.escape(str(row["category"]))
        rebuilt = f'../sheets_rebuilt/{game}/{label}'
        cards.append(
            f'<article class="asset" data-game="{game}" data-bank="{bank}" '
            f'data-search="{label.lower()} {game.lower()} {bank.lower()} {category.lower()}">'
            f'<div class="compare"><figure><a href="{path}" target="_blank" rel="noreferrer">'
            f'<img loading="lazy" src="{path}" alt=""></a><figcaption>FUENTE</figcaption></figure>'
            f'<figure><a href="{rebuilt}" target="_blank" rel="noreferrer">'
            f'<img loading="lazy" src="{rebuilt}" alt=""></a><figcaption>RECONSTRUIDA</figcaption></figure></div>'
            f'<strong>{label}</strong><small>{game} / {bank}</small></article>'
        )
    game_options = sorted({str(row["game"]) for row in rows})
    options = ''.join(f'<option value="{html.escape(name, quote=True)}">{html.escape(name)}</option>' for name in game_options)
    duplicate_count = sum(len(paths) - 1 for paths in hashes.values() if len(paths) > 1)
    page = f'''<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atlas local de sheets · Digimon Story</title><style>
*{{box-sizing:border-box}}body{{margin:0;background:#0d1512;color:#e0e9d2;font:14px system-ui,sans-serif}}header{{position:sticky;top:0;background:#101b17ee;backdrop-filter:blur(10px);padding:16px;z-index:1;border-bottom:1px solid #394b40}}h1{{font-size:20px;margin:0 0 8px}}p{{margin:0 0 12px;color:#aaba9e}}.filters{{display:flex;gap:8px;flex-wrap:wrap}}input,select{{background:#0b120f;color:inherit;border:1px solid #43574a;padding:9px;min-width:180px}}#count{{margin-left:auto;align-self:center;color:#bdcead}}main{{padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px}}.asset{{min-width:0;background:#15221c;border:1px solid #34463b;padding:8px;display:flex;flex-direction:column;gap:5px}}.compare{{display:grid;grid-template-columns:1fr 1fr;gap:4px}}figure{{margin:0;min-width:0}}.asset a{{height:128px;display:grid;place-items:center;background:#07100d;overflow:hidden}}img{{max-width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated}}figcaption{{color:#9eae9a;font-size:9px;padding:3px 0}}strong{{overflow-wrap:anywhere;font-size:12px}}small{{color:#9eae9a;font-size:10px}}.note{{padding:10px 16px;color:#b9c8b4}}
</style><header><h1>Atlas local de assets</h1><p>{len(rows):,} PNG · {duplicate_count:,} duplicados exactos adicionales detectados; las imágenes originales se conservan.</p><div class="filters"><input id="query" placeholder="Buscar nombre o banco"><select id="game"><option value="">Todos los juegos</option>{options}</select><select id="bank"><option value="">Todos los bancos</option><option>battle</option><option>field0</option><option>field1</option></select><span id="count"></span></div></header><main>{''.join(cards)}</main><script>
const q=document.querySelector('#query'),g=document.querySelector('#game'),b=document.querySelector('#bank'),cards=[...document.querySelectorAll('.asset')],count=document.querySelector('#count');function apply(){{let n=0;for(const c of cards){{const show=(!g.value||c.dataset.game===g.value)&&(!b.value||c.dataset.bank===b.value)&&(!q.value||c.dataset.search.includes(q.value.toLowerCase()));c.hidden=!show;if(show)n++}}count.textContent=n+' / '+cards.length+' assets'}}for(const x of[q,g,b])x.addEventListener('input',apply);apply();</script></html>'''
    GALLERY.write_text(page, encoding="utf-8")
    print(f"Catalogados {len(rows)} PNG en {OUTPUT}")
    print(f"Galería: {GALLERY}")
    print(f"Duplicados exactos adicionales: {duplicate_count}")


if __name__ == "__main__":
    main()
