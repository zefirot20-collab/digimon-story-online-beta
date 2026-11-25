"""Build Dawn/Dusk species and battle data from the locally referenced game table.

The source table is the community reverse-engineering dataset documented in
database/DIGIMON_DATA_SOURCES.md. Source IDs 65+ map to battle sprite indexes
by named-species order, skipping rows marked Undecided (verified at Chicchimon
65/index 1 and Agumon 98/index 25).
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "database" / "base_digimon_source.txt"
GALLERY = ROOT / "database" / "digimon_gallery_source.wiki"
OUTPUT = ROOT / "database" / "digimon_catalog.json"

ELEMENTS = {
    "DRAGON": "Fuego", "AQUAN": "Agua", "BIRD": "Viento",
    "INSECTPLANT": "Planta", "MACHINE": "Acero", "DARK": "Oscuridad",
    "HOLY": "Luz", "BEAST": "Tierra", "UNDEFINED": "Nulo",
}
RESISTANCE_FIELDS = {
    "Luz": "LGT_RES", "Oscuridad": "DRK_RES", "Fuego": "FIR_RES",
    "Tierra": "ERT_RES", "Viento": "WND_RES", "Acero": "STL_RES",
    "Agua": "WTR_RES", "Eléctrico": "TND_RES",
}

MOVE_ELEMENTS = (
    ("Luz", ("holy", "light", "angel", "shine", "radiant")),
    ("Oscuridad", ("dark", "shadow", "nightmare", "demon", "devil", "black")),
    ("Fuego", ("fire", "flame", "heat", "pepper", "blaze", "inferno", "napalm", "burn")),
    ("Hielo", ("ice", "frost", "blizzard", "snow", "freeze")),
    ("Agua", ("water", "aqua", "bubble", "hydro", "ocean", "tide", "wave", "spit")),
    ("Eléctrico", ("thunder", "electric", "lightning", "bolt", "shock", "spark")),
    ("Viento", ("wind", "breeze", "gale", "air", "sonic")),
    ("Planta", ("leaf", "flower", "vine", "thorn", "pollen", "root", "seed")),
    ("Tierra", ("earth", "stone", "rock", "quake", "sand", "ground")),
    ("Acero", ("metal", "steel", "iron", "laser", "machine")),
)
ELEMENT_TECHNIQUES = {
    "Fuego": ["Brasa Relámpago", "Garra Ígnea", "Llamarada", "Estallido Carmesí"],
    "Agua": ["Burbuja", "Marea Cortante", "Chorro Acuático", "Oleaje Profundo"],
    "Planta": ["Semilla Veloz", "Látigo Verde", "Ráfaga de Polen", "Raíces Salvajes"],
    "Hielo": ["Fragmento Frío", "Colmillo Glacial", "Ventisca", "Prisión de Hielo"],
    "Viento": ["Ráfaga", "Corte de Aire", "Tornado", "Vendaval"],
    "Eléctrico": ["Chispa", "Garra Voltio", "Descarga", "Tormenta Eléctrica"],
    "Tierra": ["Piedra Veloz", "Golpe Sísmico", "Avalancha", "Falla Terrestre"],
    "Acero": ["Fragmento Metálico", "Corte de Acero", "Lluvia de Clavos", "Impacto Blindado"],
    "Luz": ["Destello", "Rayo Sagrado", "Lanza de Luz", "Prisma Radiante"],
    "Oscuridad": ["Sombra Errante", "Garra Oscura", "Esfera Umbría", "Noche Profunda"],
    "Nulo": ["Pulso Digital", "Onda de Datos", "Ráfaga Binaria", "Sobrecarga"],
}
DISPLAY_NAME_OVERRIDES = {
    "SnowGoburimn": "SnowGoburimon", "BomberNanimn": "BomberNanimon",
    "DKTyrannomn": "DarkTyrannomon", "Tsuchidarumn": "Tsuchidarumon",
    "ShogunGekomn": "ShogunGekomon", "MarineDevimn": "MarineDevimon",
    "METyrannomn": "MetalTyrannomon", "EXTyrannomn": "ExTyrannomon",
    "HEKabuterimn": "HerculesKabuterimon", "GigaSeadramn": "GigaSeadramon",
    "GallantmnCM": "Gallantmon Crimson Mode", "MegaGargomn": "MegaGargomon",
    "Armageddemn": "Armageddemon", "Cannondramn": "Cannondramon",
    "ZDMillenniumn": "ZeedMillenniummon", "CAGallantmn": "ChaosGallantmon",
    "Lucemon CM": "Lucemon Chaos Mode", "ARVeedramon": "AeroVeedramon",
    "BAN Leomon": "BanchoLeomon",
}

# Names in the game's data table are often abbreviated to fit fixed-width fields.
# These aliases map the gallery's official display names to those table names.
GALLERY_ALIASES = {
    "SnowGoburimon": "SnowGoburimn", "BomberNanimon": "BomberNanimn",
    "DKTyrannomon": "DKTyrannomn", "Tsuchidarumon": "Tsuchidarumn",
    "ShogunGekomon": "ShogunGekomn", "HerculesKabuterimon": "HEKabuterimn",
    "ToyAgumon (Black)": "ToyAgumonB", "PawnChessmon (Black)": "PwnChssmnB",
    "PawnChessmon (White)": "PwnChssmnW", "PlatinumSukamon": "PltSukamon",
    "DarkLizardmon": "DKLizardmon", "NiseDrimogemon": "NDrimogemon",
    "KaratsukiNumemon": "KaraNumemon", "SandYanmamon": "SYanmamon",
    "RedVegiemon": "RedVeggiemon", "Thunderballmon": "TDBallmon",
    "JungleMojyamon": "JMojyamon", "KnightChessmon (White)": "KChessmonWH",
    "KnightChessmon (Black)": "KChessmonB", "MetalMamemon": "MtlMamemon",
    "Megakabuterimon (Blue)": "MKabuterimon", "MegaSeadramon": "MSeadramon",
    "WarGarurumon (Black)": "WGarurumonB", "WarGarurumon (Blue)": "WGarurumon",
    "MegaKabuterimon (Red)": "MKabuterimnR", "MagnaAngemon": "MAngemon",
    "BlackRapidmon": "BRapidmon", "Marine Devimon": "MarineDevimn",
    "SuperStarmon": "SPStarmon", "BlackWarGrowlmon": "BWGrowlmon",
    "Whamon (Ultimate)": "Whamon", "MachGaogamon": "MGaogamon",
    "Lucemon Chaos Mode": "Lucemon CM", "MetalTyrannomon": "METyrannomn",
    "EXTyrannomon": "EXTyrannomn", "Vajiramon": "Vajramon",
    "AeroVeedramon": "ARVeedramon", "BishopChessmon": "BPChessmon",
    "RockChessmon": "RookChessmon", "Argomon Ultimate": "ArgomonUT",
    "HerculesKabuterimon": "HEKabuterimn", "MarineAngemon": "MA Angemon",
    "GigaSeadramon": "GigaSeadramn", "MetalGarurumon": "MGarurumon",
    "MachineDramon": "MachDramon", "VenomMyotismon": "VNMyotismon",
    "Imperialdramon Dragon Mode": "IPDramonDM", "Imperialdramon Fighter Mode": "IPDramonFM",
    "Imperialdramon Paladin Mode": "IPDramonPM", "Cherubimon (Good)": "CherubimonG",
    "Cherubimon (Evil)": "CherubimonE", "Gallantmon Crimson Mode": "GallantmnCM",
    "Mega Gargomon": "MegaGargomn", "Armageddemon": "Armageddemn",
    "MaloMyotismon": "MMyotismon", "Imperialdramon Dragon Mode (Black)": "IPDramonDB",
    "PrinceMamemon": "PrMamemon", "Black SaintGargomon": "BSGargomon",
    "Cannondramon": "Cannondramn", "Bantyo Leomon": "BAN Leomon",
    "ZeedMillenniummon": "ZDMillenniumn", "Ghoulmon (Black)": "GhoulmonB",
    "Chaos Gallantmon": "CAGallantmn", "MetalSeadramon": "MESeadramon",
    "BlackWarGreymon": "BW Greymon", "Skull Mammothmon": "SMammothmon",
    "GrandisKuwagamon": "GKuwagamon", "Moon=Millenniummon": "MMillenniummn",
    "ShineGreymon": "SN Greymon", "MirageGaogamon": "MRGaogamon",
    "JumboGamemon": "JumboGamemn", "QueenChessmon": "QUChessmon",
    "Chronomon Holy Mode": "ChronomonHM", "Shine Greymon Burst Mode": "SGreymonBM",
    "Shine Greymon Ruin Mode": "SGreymonRM", "MirageGaogamon Burst Mode": "MGaogamnBM",
    "Ravemon Burst Mode": "Ravemon BM", "DotShineGreymon": "DSGreymon",
    "DotMirageGaogamon": "DMGaogamon", "Beelzemon Blast Mode": "BeelzemonBM",
    "Rosemon Burst Mode": "Rosemon BM", "Argomon Mega": "ArgomonMG",
}


def normalize_name(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())


def move_element(name: str, family_element: str) -> str:
    lowered = name.lower().replace(" ", "")
    for element, words in MOVE_ELEMENTS:
        if any(word in lowered for word in words):
            return element
    return family_element


def main() -> None:
    lines = SOURCE.read_text(encoding="utf-8-sig").splitlines()
    headers = re.split(r"\s{2,}", lines[0].strip())
    rows_by_name = {}
    bad_rows = []
    for line_no, line in enumerate(lines[2:], start=3):
        if not line.strip():
            continue
        fields = re.split(r"\s{2,}", line.strip())
        if len(fields) != len(headers):
            bad_rows.append({"line": line_no, "columns": len(fields)})
            continue
        row = dict(zip(headers, fields))
        try:
            source_id = int(row["ID"])
        except (KeyError, ValueError):
            continue
        if not 65 <= source_id <= 500 or row.get("Name", "").lower() == "undecided":
            continue
        rows_by_name[normalize_name(row["Name"])] = row

    wiki = GALLERY.read_text(encoding="utf-8")
    numbered_section = wiki.split("===ABC===", 1)[0]
    # Strip nested wiki markup before extracting the gallery's 397 numbered names.
    numbered_section = numbered_section.replace("{{=}}", "=")
    gallery_names = re.findall(r"\*\{\{h\|([^{}]+)\}\}", numbered_section)
    species = []
    unmatched = []
    for gallery_index, gallery_name in enumerate(gallery_names, start=1):
        source_name = GALLERY_ALIASES.get(gallery_name, gallery_name)
        row = rows_by_name.get(normalize_name(source_name))
        if not row:
            unmatched.append(gallery_name)
            continue
        element = ELEMENTS.get(row.get("SPECIES", "").upper(), "Nulo")
        resists = {name: int(row[key]) for name, key in RESISTANCE_FIELDS.items() if row.get(key, "").isdigit()}
        ordered = sorted(resists.items(), key=lambda item: item[1])
        # The ROM's learnset can include cross-element skills (e.g. a light
        # species with water spit moves). For this beta combat set, keep the
        # displayed affinity and damage modifier coherent with the species.
        moves = [
            {"name": name, "element": element, "role": "signature" if index == 0 else "learned"}
            for index, name in enumerate(ELEMENT_TECHNIQUES[element])
        ]
        species.append({
            "id": f"dwds-{int(row['ID']):03d}", "name": gallery_name,
            "sourceName": row["Name"], "sourceId": int(row["ID"]),
            "sourceIndex": gallery_index, "game": ["digimon_world_dawn", "digimon_world_dusk"],
            "family": row["SPECIES"], "element": element,
            "stats": {key.lower(): int(row[key]) for key in ("HP", "MP", "ATK", "DEF", "SPI", "SPD")},
            "aptitude": int(row["APT"]),
            "resistances": resists,
            "weakElement": ordered[0][0] if ordered else "Nulo",
            "resistElement": ordered[-1][0] if ordered else element,
            "attacks": moves,
        })
    if unmatched:
        raise ValueError(f"Species without a matched base-data row ({len(unmatched)}): {unmatched}")
    if len(gallery_names) != 397 or len(species) != 397:
        raise ValueError(f"Expected 397 gallery records, found {len(gallery_names)} names and {len(species)} matches")
    catalog = {"version": 2, "source": "Digimon World Dawn/Dusk numbered Digimon Gallery + reverse-engineered base data", "species": species,
               "unparsedRows": bad_rows}
    OUTPUT.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Especies emparejadas con galería: {len(species)}; filas no parseadas: {len(bad_rows)}; salida: {OUTPUT}")


if __name__ == "__main__":
    main()
