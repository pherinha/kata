# Gera os ícones-fonte do Kata. Uso: python3 scripts/make-icons.py [a|b|c] [--preview]
# Precisa de Pillow, fonttools e brotli (as fontes vêm de node_modules/@fontsource, após `npm install`).
import sys, os
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
S = 4
V, C, N, R = (94, 18, 36, 255), (246, 241, 230, 255), (26, 22, 18, 255), (228, 138, 155, 255)
INK, MUT, INKD, MUTD = (20, 17, 15, 255), (90, 81, 70, 255), (242, 235, 220, 255), (185, 174, 157, 255)
FONTS = {"lat": "eb-garamond-latin-500-italic", "gre": "eb-garamond-greek-400-italic"}
def font(key, px):
    out = f"scripts/.fonts/{FONTS[key]}.ttf"
    if not os.path.exists(out):
        f = TTFont(f"node_modules/@fontsource/eb-garamond/files/{FONTS[key]}.woff2"); f.flavor = None; f.save(out)
    return ImageFont.truetype(out, int(px))
def mark(v, size, fg, bg=None, scale=1.0, dy=0):
    im = Image.new("RGBA", (size * S, size * S), bg or (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    u, cx = size * S / 1024 * scale, size * S / 2; cy = cx + dy * size * S / 1024; hole = bg or (0, 0, 0, 0)
    if v == "a":   # fita marcadora com janela de recorte
        w, h, n = 270 * u, 470 * u, 105 * u; top = cy - h / 2
        d.polygon([(cx - w / 2, top), (cx + w / 2, top), (cx + w / 2, top + h), (cx, top + h - n), (cx - w / 2, top + h)], fill=fg)
        d.rounded_rectangle([cx - 70 * u, top + 105 * u, cx + 70 * u, top + 245 * u], radius=30 * u, fill=hole)
    elif v == "b":  # letra κ (de κατάπηγμα)
        f = font("gre", 1000 * u); b = d.textbbox((0, 0), "κ", font=f); d.text((cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2), "κ", font=f, fill=fg)
    else:           # alfinete
        hy = cy - 130 * u; d.polygon([(cx - 24 * u, hy), (cx + 24 * u, hy), (cx, hy + 470 * u)], fill=fg)
        d.ellipse([cx - 135 * u, hy - 135 * u, cx + 135 * u, hy + 135 * u], fill=fg); d.ellipse([cx - 48 * u, hy - 48 * u, cx + 48 * u, hy + 48 * u], fill=hole)
    return im.resize((size, size), Image.LANCZOS)
def splash(v, bg, fg, ink, mut):
    im = mark(v, 2732, fg, bg, scale=0.5, dy=-60); d = ImageDraw.Draw(im)
    for txt, key, px, col, y in (("Kata", "lat", 330, ink, 1470), ("κατάπηγμα", "gre", 120, mut, 1810)):
        f = font(key, px); w = d.textlength(txt, font=f); d.text(((2732 - w) / 2, y), txt, font=f, fill=col)
    return im
def apply(v):
    os.makedirs("assets", exist_ok=True); os.makedirs("src/assets/img", exist_ok=True)
    icon = mark(v, 1024, C, V); icon.save("assets/icon-only.png"); mark(v, 1024, C).save("assets/icon-foreground.png")
    Image.new("RGBA", (1024, 1024), V).save("assets/icon-background.png")
    splash(v, C, V, INK, MUT).save("assets/splash.png"); splash(v, N, R, INKD, MUTD).save("assets/splash-dark.png")
    for n in (192, 512): icon.resize((n, n), Image.LANCZOS).save(f"src/assets/img/icon-{n}.png")
def preview(path):
    W, H = 1260, 640; im = Image.new("RGB", (W, H), (236, 229, 214)); d = ImageDraw.Draw(im)
    lab = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 24); sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
    for i, (v, name) in enumerate((("a", "A. Fita com janela"), ("b", "B. Letra κ (escolhido)"), ("c", "C. Alfinete"))):
        x = 40 + i * 410; big = mark(v, 1024, C, V).resize((300, 300), Image.LANCZOS)
        m = Image.new("L", (300, 300), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 299, 299], radius=66, fill=255); im.paste(big, (x, 80), m)
        sm_i = mark(v, 1024, C, V).resize((96, 96), Image.LANCZOS); c = Image.new("L", (96, 96), 0); ImageDraw.Draw(c).ellipse([0, 0, 95, 95], fill=255); im.paste(sm_i, (x, 420), c)
        q = mark(v, 1024, C, V).resize((48, 48), Image.LANCZOS); r = Image.new("L", (48, 48), 0); ImageDraw.Draw(r).rounded_rectangle([0, 0, 47, 47], radius=11, fill=255); im.paste(q, (x + 130, 444), r)
        d.text((x, 30), name, font=lab, fill=(20, 17, 15)); d.text((x, 540), "96 px (redondo)   48 px", font=sm, fill=(90, 81, 70))
    im.save(path)
if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]; v = args[0] if args else "a"
    apply(v)
    if "--preview" in sys.argv: preview("assets/comparacao-icones.png")
