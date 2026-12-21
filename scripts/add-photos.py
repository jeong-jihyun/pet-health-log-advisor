"""상품 사진 넣기: python scripts/add-photos.py p58=사진.png p78=사진.png:100-1536
800x800 webp로 public/products에 저장하고 PHOTO_IDS에 번호를 추가한다.
:왼쪽-오른쪽 을 붙이면 그 가로 범위를 모두 살리고, 모자란 위아래 배경은 흐리게 늘려 채운다."""
import re, sys
from PIL import Image, ImageFilter, ImageOps

SRC = "src/lib/products.ts"
code = open(SRC, encoding="utf-8").read()
ids = re.findall(r'p\d+', re.search(r"PHOTO_IDS = \[(.*?)\]", code).group(1))
for arg in sys.argv[1:]:
    pid, path = arg.split("=", 1)
    assert f'P("{pid}"' in code, f"없는 상품 번호: {pid}"
    m = re.search(r":(\d+)-(\d+)$", path)
    im = Image.open(path[: m.start()] if m else path).convert("RGB")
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
    ImageOps.fit(im, (800, 800), Image.LANCZOS).save(f"public/products/{pid}.webp", quality=82, method=6)
    if pid not in ids:
        ids.append(pid)
new = ", ".join(f'"{i}"' for i in ids)
code = re.sub(r"PHOTO_IDS = \[.*?\]", lambda _: f"PHOTO_IDS = [{new}]", code)
open(SRC, "w", encoding="utf-8").write(code)
print("사진 상품", len(ids), "개")
