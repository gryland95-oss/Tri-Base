"""Draw the Tri Base app icons: three slanted stripes (swim, bike, run) on the brand colour.

Run with: npm run icons   (needs Python 3 with Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
BG = (12, 91, 116)          # --accent
STRIPES = [(79, 176, 234), (239, 173, 60), (242, 114, 91)]  # swim, bike, run (bright variants)
SCALE = 4                   # draw large, then downsample for smooth edges


def draw(size: int, safe: float) -> Image.Image:
    """safe = share of the canvas the stripes may use (smaller for maskable icons)."""
    S = size * SCALE
    img = Image.new("RGB", (S, S), BG)
    d = ImageDraw.Draw(img)
    h = S * 0.46 * safe / 0.8
    w = h * 0.24
    gap = w * 0.55
    skew = h * 0.25
    total = 3 * w + 2 * gap + skew
    x0 = (S - total) / 2
    y0 = (S - h) / 2
    for i, col in enumerate(STRIPES):
        x = x0 + i * (w + gap)
        # parallelogram leaning right, like the header logo
        pts = [(x + skew, y0), (x + skew + w, y0), (x + w, y0 + h), (x, y0 + h)]
        d.polygon(pts, fill=col)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    draw(180, 0.8).save(OUT / "apple-touch-icon.png")
    draw(192, 0.8).save(OUT / "icon-192.png")
    draw(512, 0.8).save(OUT / "icon-512.png")
    draw(512, 0.6).save(OUT / "icon-maskable-512.png")
    draw(64, 0.85).save(OUT / "favicon.png")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
