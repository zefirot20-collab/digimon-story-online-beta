"""Build a coherent pixel-art prop and ground kit for the seven digital regions."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "world-maps" / "zone-art"
OUT.mkdir(parents=True, exist_ok=True)

PAL = {
    "meadow": {"outline":"#25372b","wall":"#b98555","wall_l":"#e0bd7a","wall_d":"#79533c","roof":"#398a78","roof_d":"#245d61","roof_l":"#74d1aa","accent":"#f2d27b","tree":"#32865b","tree_l":"#79cc75","tree_d":"#20543f"},
    "ruins": {"outline":"#202d39","wall":"#667c91","wall_l":"#a9c6c5","wall_d":"#3e5265","roof":"#526d80","roof_d":"#354858","roof_l":"#91b5b5","accent":"#66e1dc","tree":"#397b70","tree_l":"#79c4a4","tree_d":"#254d50"},
    "corrupt": {"outline":"#1b302c","wall":"#78654e","wall_l":"#b4a26b","wall_d":"#4c4a3a","roof":"#495f49","roof_d":"#2c4139","roof_l":"#83a45a","accent":"#b47bdb","tree":"#32664c","tree_l":"#72a954","tree_d":"#203c34"},
    "harbor": {"outline":"#20353b","wall":"#956d4d","wall_l":"#d4a56c","wall_d":"#614838","roof":"#347985","roof_d":"#285665","roof_l":"#75c9b5","accent":"#f3c86f","tree":"#31776c","tree_l":"#71b996","tree_d":"#1f4f4b"},
    "city": {"outline":"#252e3c","wall":"#8a8790","wall_l":"#c3bec2","wall_d":"#575963","roof":"#596e95","roof_d":"#374966","roof_l":"#9cadd1","accent":"#e99c83","tree":"#3d766b","tree_l":"#78b68a","tree_d":"#294e4b"},
}


def poly(d, pts, fill, outline=None):
    d.polygon(pts, fill=fill)
    if outline:
        d.line(pts + [pts[0]], fill=outline, width=1, joint="curve")


def house(kind):
    c = PAL[kind]
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((4, 49, 60, 61), fill="#14211c99")
    # raised timber or stone foundation and front wall
    d.rectangle((10, 28, 53, 53), fill=c["outline"])
    d.rectangle((12, 29, 51, 51), fill=c["wall"])
    d.rectangle((13, 30, 31, 50), fill=c["wall_l"])
    d.rectangle((32, 30, 50, 50), fill=c["wall"])
    d.rectangle((12, 49, 51, 53), fill=c["wall_d"])
    # roof with thick stepped eaves, central ridge, and pixel highlights
    poly(d, [(5, 29), (29, 7), (34, 7), (59, 28), (58, 38), (33, 25), (8, 40)], c["roof_d"], c["outline"])
    poly(d, [(8, 28), (29, 10), (31, 23), (11, 36)], c["roof"], c["outline"])
    poly(d, [(34, 10), (56, 28), (52, 36), (32, 23)], c["roof_l"], c["outline"])
    d.line((29, 10, 31, 23), fill=c["accent"], width=2)
    for n in range(3):
        yy = 17 + n * 5
        d.line((13 + n * 4, yy, 26, yy - 9), fill=c["roof_d"], width=1)
        d.line((35, yy - 8, 49 - n * 3, yy + 4), fill=c["roof"], width=1)
    # centered door, windows and small lit sign
    d.rectangle((27, 37, 37, 53), fill=c["outline"]); d.rectangle((29, 39, 35, 52), fill=c["wall_d"])
    d.rectangle((30, 40, 34, 47), fill="#193d47"); d.rectangle((32, 41, 34, 44), fill=c["accent"])
    d.rectangle((16, 35, 23, 42), fill=c["outline"]); d.rectangle((17, 36, 22, 41), fill="#316b72")
    d.rectangle((18, 37, 19, 39), fill="#b5fff0"); d.point((21, 40), fill=c["accent"])
    d.rectangle((41, 35, 48, 42), fill=c["outline"]); d.rectangle((42, 36, 47, 41), fill="#316b72")
    d.rectangle((43, 37, 44, 39), fill="#b5fff0"); d.point((46, 40), fill=c["accent"])
    # roof antenna: each zone has a distinct digital beacon
    d.rectangle((47, 10, 49, 18), fill=c["outline"]); d.rectangle((48, 9, 49, 15), fill=c["accent"])
    d.point((48, 7), fill="#fff4c8"); d.point((50, 8), fill=c["accent"])
    return im


def tree(kind, variant=0):
    c = PAL[kind]
    im = Image.new("RGBA", (48, 56), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((4, 44, 44, 54), fill="#13221c88")
    d.rectangle((21, 34, 27, 48), fill=c["wall_d"])
    # broad layered crown, asymmetric pixel silhouette
    layers = [(10,22,37,43),(5,17,30,39),(15,10,42,34),(8,7,33,29),(18,3,38,25)]
    shift = variant % 3 - 1
    for n,(x1,y1,x2,y2) in enumerate(layers):
        d.ellipse((x1+shift*n//2,y1,x2+shift*n//2,y2), fill=c["tree_d"] if n % 2 else c["tree"])
    for x,y in [(12,19),(20,13),(28,22),(17,27),(34,15),(27,31),(9,30)]:
        d.rectangle((x,y,x+5,y+4), fill=c["tree_l"])
    d.point((17,17), fill="#d7f49a"); d.point((34,25), fill=c["accent"])
    if kind == "corrupt":
        d.line((9,21,16,27), fill="#b77de4", width=2); d.point((15,26), fill="#ffe99b")
    if kind == "city":
        d.rectangle((23,9,25,11), fill="#f6d9a3"); d.point((19,6), fill=c["accent"])
    return im


def tuft():
    im=Image.new("RGBA",(24,20),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,14,22,19),fill="#1c302688")
    for pts,col in [([(7,15),(3,7),(8,12)],"#4c9c55"), ([(9,15),(8,3),(12,13)],"#8bd36b"), ([(12,15),(16,5),(14,14)],"#60b95f"), ([(15,15),(21,8),(16,14)],"#a4df72")]: poly(d,pts,col)
    d.point((8,5),fill="#d6f5a0"); return im


def flower():
    im=Image.new("RGBA",(28,24),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,18,26,23),fill="#18291e88")
    for x,y,col in [(7,12,"#f19a78"),(15,9,"#ecd06f"),(21,14,"#b8a1f1"),(11,18,"#ffdf9a")]:
        d.line((x,y+3,x,y+8),fill="#559453",width=2)
        for dx,dy in [(-2,0),(2,0),(0,-2),(0,2)]: d.rectangle((x+dx-1,y+dy-1,x+dx+1,y+dy+1),fill=col)
        d.point((x,y),fill="#fff0b7")
    return im


def rock():
    im=Image.new("RGBA",(32,24),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,16,30,23),fill="#13241c88")
    poly(d,[(3,17),(5,9),(11,5),(16,7),(20,3),(27,7),(30,15),(25,19),(8,20)],"#63766e","#35483f")
    poly(d,[(6,14),(8,9),(13,7),(17,9),(15,13)],"#aab3a0")
    d.line((8,9,13,7),fill="#d6d8ba",width=2);d.point((23,12),fill="#82968a");return im


def crystal():
    im=Image.new("RGBA",(32,48),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,38,30,46),fill="#13241c88")
    poly(d,[(8,39),(4,21),(9,9),(15,1),(23,12),(27,29),(21,40)],"#246f78","#173f4e")
    poly(d,[(9,34),(8,20),(14,5),(16,28),(19,38)],"#61c7bc")
    poly(d,[(17,27),(19,11),(23,15),(25,28),(21,35)],"#b0fff0")
    d.line((11,20,15,8),fill="#d7fff4",width=2);d.point((24,19),fill="#e9ffb1");return im


def beacon():
    im=Image.new("RGBA",(32,48),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,40,30,47),fill="#13241c88")
    d.rectangle((12,25,20,41),fill="#344a45");d.rectangle((14,28,18,39),fill="#6f8d71")
    poly(d,[(16,2),(27,20),(23,27),(9,27),(5,20)],"#4e9b87","#214c4f")
    poly(d,[(16,5),(16,23),(8,21)],"#bbffca")
    d.rectangle((12,16,20,21),fill="#ffe596");d.point((16,13),fill="#fff9cf")
    d.line((4,18,0,14),fill="#8af4df",width=2);d.line((27,18,31,14),fill="#8af4df",width=2)
    return im


def spore():
    im=Image.new("RGBA",(36,32),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,25,34,31),fill="#13241c88")
    d.rectangle((15,13,21,27),fill="#b9a77a");d.rectangle((13,20,23,25),fill="#75654f")
    poly(d,[(4,17),(7,8),(15,3),(24,5),(31,12),(33,18),(27,21),(9,21)],"#584967","#302e42")
    d.rectangle((8,12,12,15),fill="#92d787");d.rectangle((18,8,21,11),fill="#c3f48b");d.rectangle((25,14,29,17),fill="#efa4d2")
    d.point((14,7),fill="#f6d4fb");return im


def dock():
    im=Image.new("RGBA",(48,36),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,27,46,35),fill="#13241c88")
    d.rectangle((5,8,9,31),fill="#594532");d.rectangle((37,5,41,30),fill="#594532")
    d.rectangle((7,10,39,29),fill="#865e3f")
    for y in (12,17,22,27):
        d.line((8,y,38,y),fill="#d1a46d",width=2);d.point((11,y+1),fill="#694a35");d.point((35,y+1),fill="#694a35")
    d.rectangle((4,7,10,10),fill="#e2bd80");d.rectangle((36,4,42,7),fill="#e2bd80")
    return im


def ruin():
    im=Image.new("RGBA",(48,48),(0,0,0,0));d=ImageDraw.Draw(im)
    d.ellipse((2,38,46,47),fill="#13241c88")
    d.rectangle((7,18,40,40),fill="#344552");d.rectangle((11,12,19,38),fill="#84979a");d.rectangle((29,17,37,39),fill="#667e89")
    d.rectangle((6,9,22,16),fill="#a4b4a6");d.rectangle((26,13,42,20),fill="#92a9a4")
    d.rectangle((18,22,28,40),fill="#283946");d.rectangle((20,24,26,34),fill="#51c6c5")
    d.line((11,13,18,13),fill="#d4d8b6",width=2);d.point((35,21),fill="#d7e7b4");return im


def ground(kind, variant):
    im=Image.new("RGBA",(32,32),(0,0,0,0));d=ImageDraw.Draw(im)
    palettes={
      "meadow":[("#a0cb70","#65964d","#d5db8c"),("#92c66c","#5c914c","#c6d77c")],
      "ruins":[("#88949a","#606e78","#bec3b2"),("#7b8993","#566671","#a9b7af")],
      "corrupt":[("#6c8357","#425d46","#aaab67"),("#627c53","#3b5743","#9d9b61")],
      "harbor":[("#758f79","#4d706c","#b8aa78"),("#6d897b","#476765","#a69e73")],
      "city":[("#96999a","#6c7479","#c4b9a0"),("#858f96","#616d76","#b4b3a7")],
    }
    a,b,c=palettes[kind][variant%2]
    # Quiet, non-repeating-looking flecks with no seams at the tile edges.
    for x,y,col in [(4,5,a),(13,7,b),(23,4,c),(8,15,b),(19,12,a),(27,18,b),(4,25,c),(15,22,b),(24,27,a),(11,29,c)]:
        d.rectangle((x,y,x+1,y+1),fill=col)
    if kind in ("meadow","corrupt"):
        for x,y in [(6,10),(21,7),(28,23),(12,27)]:
            d.line((x,y,x-1,y-3),fill=a);d.line((x,y,x+2,y-2),fill=c)
    elif kind=="ruins":
        d.line((3,20,10,20),fill=b);d.line((21,2,25,2),fill=c)
    elif kind=="harbor":
        d.line((2,9,7,9),fill=c);d.line((20,30,27,30),fill=b)
    else:
        d.rectangle((2,3,6,3),fill=b);d.rectangle((25,10,29,10),fill=c)
    return im


def main():
    for kind in PAL:
        house(kind).save(OUT/f"house-{kind}.png", optimize=True)
        for variant in range(3): tree(kind,variant).save(OUT/f"tree-{kind}-{variant+1}.png", optimize=True)
        for variant in range(2): ground(kind,variant).save(OUT/f"ground-{kind}-{variant+1}.png", optimize=True)
    for name, image in {"grass-tuft":tuft(),"flower-patch":flower(),"field-rock":rock(),"signal-crystal":crystal(),"data-beacon":beacon(),"spore-cluster":spore(),"dock-planks":dock(),"broken-ruin":ruin()}.items():
        image.save(OUT/f"{name}.png", optimize=True)
    print(f"Pixel-art kit listo: {len(list(OUT.glob('*.png')))} sprites y tiles en {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
