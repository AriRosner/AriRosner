"""Pack the turn-* frames into one file per object for the site.

    pip install pillow
    python .github/profile/render/pack.py path/to/frames path/to/media

Layout: a little-endian uint32 count, that many uint32 sizes, then the WebP
pictures back to back. The page decodes only the few it needs at a time.
"""
import io
import struct
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

frames, media = Path(sys.argv[1]), Path(sys.argv[2])


def encode(path):
    out = io.BytesIO()
    Image.open(path).save(out, "WEBP", quality=72, alpha_quality=85, method=5)
    return out.getvalue()


for name in sorted({p.name[5:-8] for p in frames.glob("turn-*.png")}):
    with ThreadPoolExecutor(6) as pool:
        pictures = list(pool.map(encode, sorted(frames.glob(f"turn-{name}-*.png"))))
    head = struct.pack(f"<{len(pictures) + 1}I", len(pictures), *map(len, pictures))
    (media / f"{name}.turn").write_bytes(head + b"".join(pictures))
    print(name, len(pictures), "frames", (len(head) + sum(map(len, pictures))) // 1024, "KB")
