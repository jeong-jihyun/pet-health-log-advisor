"""상품 사진 넣기: python scripts/add-photos.py p58=사진.png p78=사진.png:100-1536
800x800 webp로 public/products에 저장하고 PHOTO_IDS에 번호를 추가한다.
:왼쪽-오른쪽 을 붙이면 그 가로 범위를 모두 살리고, 모자란 위아래 배경은 흐리게 늘려 채운다.
--match 를 붙이면 배경 색과 밝기를 p1 사진(크림색)에 맞춘다."""
import math, re, sys
from PIL import Image, ImageFilter, ImageOps

SRC = "src/lib/products.ts"
code = open(SRC, encoding="utf-8").read()
ids = re.findall(r'p\d+', re.search(r"PHOTO_IDS = \[(.*?)\]", code).group(1))
match = "--match" in sys.argv


def wall(im):
    """사진 위쪽 벽의 대표 색(R, G, B)"""
    strip = im.crop((0, 0, im.width, im.height // 12)).resize((64, 8))
    return [sorted(c.tobytes())[256] for c in strip.split()]


def match_tone(im):
    lut = []
    for have, want in zip(wall(im), wall(Image.open("public/products/p1.webp").convert("RGB"))):
        # 상품 색이 바래지 않게 차이의 일부만 맞춘다
        want = have + (want - have) * (0.4 if want > have else 0.75)
        g = math.log(want / 255) / math.log(have / 255)
        # 어두우면 곡선으로 밝게(하이라이트 유지), 밝으면 비율로 낮춘다
        lut += [round(255 * (v / 255) ** g) if want > have else round(v * want / have) for v in range(256)]
    return im.point(lut)


for arg in [a for a in sys.argv[1:] if a != "--match"]:
    pid, path = arg.split("=", 1)
    assert f'P("{pid}"' in code, f"없는 상품 번호: {pid}"
    m = re.search(r":(\d+)-(\d+)$", path)
    im = Image.open(path[: m.start()] if m else path).convert("RGB")
    if match:
        im = match_tone(im)
    if m:
        im = im.crop((int(m[1]), 0, int(m[2]), im.height))
    if m and im.width > im.height:
        w, h = im.size
        top = (w - h) // 2
        bottom = w - h - top
        bg = Image.new("RGB", (w, w))
        bg.paste(ImageOps.flip(im.crop((0, 0, w, top))), (0, 0))
        bg.paste(im, (0, top))
        bg.paste(ImageOps.flip(im.crop((0, h - bottom, w, h))), (0, top + h))
        bg = bg.filter(ImageFilter.GaussianBlur(45))
        mask = Image.new("L", (w, w), 0)
        mask.paste(255, (0, top + 30, w, top + h - 30))
        # 가로 끝까지 선명하게, 위아래 경계만 부드럽게
        wide = Image.new("L", (w + 200, w), 0)
        wide.paste(255, (0, top + 30, w + 200, top + h - 30))
        mask = wide.filter(ImageFilter.GaussianBlur(12)).crop((100, 0, w + 100, w))
        fg = Image.new("RGB", (w, w))
        fg.paste(im, (0, top))
        im = Image.composite(fg, bg, mask)
    im = ImageOps.fit(im, (800, 800), Image.LANCZOS)
    im.save(f"public/products/{pid}.webp", quality=82, method=6)
    im.save(f"public/products/og/{pid}.jpg", quality=82)  # 공유 미리보기용
    if pid not in ids:
        ids.append(pid)
new = ", ".join(f'"{i}"' for i in ids)
code = re.sub(r"PHOTO_IDS = \[.*?\]", lambda _: f"PHOTO_IDS = [{new}]", code)
open(SRC, "w", encoding="utf-8").write(code)
print("사진 상품", len(ids), "개")
