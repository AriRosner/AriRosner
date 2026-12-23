"""Draw the profile panels: intro, link buttons, system, work and stack.

Run this by hand after changing the design (the daily workflow only runs
activity.py):

    pip install fonttools brotli uharfbuzz
    python .github/profile/build.py path/to/fonts

The fonts folder holds two variable fonts from github.com/google/fonts, both
under the SIL Open Font License: Anybody.ttf (ofl/anybody) and Hanken.ttf
(ofl/hankengrotesk). Text is drawn as outlines, so the SVGs embed no fonts.

The 3D pictures come from render/ (see its README) and sit in art/ as WebP.
"""
import base64
import io
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent.parent / "assets"
FONTS = Path(sys.argv[1])

# Every panel is solid and shares BG, so the README reads as one dark page in
# either GitHub theme. Keep prefers-color-scheme out of the README's <source>
# tags: when a visitor picks a theme by hand, GitHub rewrites those to match at
# any width, which would break the phone versions chosen by (max-width).
BG, WHITE, SOFT, SKY = "#060913", "#FFFFFF", "#A9BEEA", "#7CC8FF"
COBALT, QUIET = "#0057FF", "#14224A"

_faces = {n: hb.Face(hb.Blob.from_file_path(str(FONTS / f"{n}.ttf"))) for n in ("Anybody", "Hanken")}


class Text:
    """A run of text as an outline. Position by its left edge and baseline."""

    def __init__(self, s, font, size, wght, wdth=100, track=0):
        f = hb.Font(_faces[font])
        f.set_variations({"wght": wght, "wdth": wdth} if font == "Anybody" else {"wght": wght})
        buf = hb.Buffer()
        buf.add_str(s)
        buf.guess_segment_properties()
        hb.shape(f, buf, {"kern": True, "liga": True})
        self.k = size / _faces[font].upem
        self.font, self.glyphs, x = f, [], 0
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            self.glyphs.append((info.codepoint, x + pos.x_offset))
            x += pos.x_advance + track / self.k
        box = BoundsPen(None)
        self._draw(box, 1, 0, 0)
        self.x0, self.y0, self.x1, self.y1 = (v * self.k for v in box.bounds)
        self.width = self.x1 - self.x0

    def _draw(self, pen, k, dx, dy):
        for gid, gx in self.glyphs:
            self.font.draw_glyph_with_pen(gid, TransformPen(pen, (k, 0, 0, -k if dy or dx or k != 1 else 1, dx + gx * k, dy)))

    def path(self, x, y, fill):
        pen = SVGPathPen(None, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        self._draw(pen, self.k, x - self.x0, y)
        return f'<path fill="{fill}" d="{pen.getCommands()}"/>'


def fit_width(s, size, wght, target):
    """Set a word to an exact measure using the font's width axis."""
    lo, hi = 50.0, 150.0
    for _ in range(24):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if Text(s, "Anybody", size, wght, mid).width < target else (lo, mid)
    return Text(s, "Anybody", size, wght, lo)


def svg(w, h, title, body, style=""):
    # preserveAspectRatio="none" fills the last fraction of a pixel, so stacked
    # panels meet without a hairline.
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="none" role="img" aria-labelledby="t">\n'
            f'<title id="t">{title}</title>\n{f"<style>{style}</style>" if style else ""}\n{body}\n</svg>\n')


def panel(name, small, h, title, body):
    w = 640 if small else 1200
    art = f'<rect width="{w}" height="{h}" fill="{BG}"/>\n{body}'
    (ASSETS / f"{name}{'-small' if small else ''}.svg").write_text(svg(w, h, title, art), encoding="utf-8")


def lines(rows, font, size, lead, x, y, room, fill, **axes):
    """Stack lines of text from the first baseline, checking each one fits."""
    out = []
    for i, row in enumerate(rows):
        t = Text(row, font, size, **axes)
        assert t.width <= room, f"{row!r} is {t.width:.0f} wide, room for {room:.0f}"
        out.append(t.path(x, y + i * lead, fill))
    return "".join(out)


def intro(small):
    if small:
        head = ["I started out", "building things for", "myself. Now I build", "them with a team."]
        text = ["I’m Ari, CTO at MOZART&CO. in New York.", "I lead the work of turning ideas into products", "people rely on every day, and I put AI on the",
                "busywork so people can focus on the", "human part."]
        body = (lines(head, "Anybody", 56, 60, 32, 72, 576, WHITE, wght=800, wdth=88)
                + lines(text, "Hanken", 26, 38, 32, 316, 576, SOFT, wght=440))
        h = 510
    else:
        head = ["I started out building things for myself.", "Now I build them with a team."]
        text = ["I’m Ari, CTO at MOZART&CO. in New York. I lead the work of turning ideas into",
                "products people rely on every day, and I put AI on the busywork so people can", "focus on the human part."]
        body = (lines(head, "Anybody", 58, 66, 64, 84, 1072, WHITE, wght=800, wdth=82)
                + lines(text, "Hanken", 29, 43, 64, 222, 1072, SOFT, wght=440))
        h = 350
    panel("intro", small, h, "I started out building things for myself. Now I build them with a team.", body)


# The three links tile one strip; the README sets each picture to its share.
LINKS = [("project", "Start a project", .42), ("email", "Email me", .29), ("linkedin", "LinkedIn", .29)]


def links(small):
    w, h, edge, gap, bh, size, r = (640, 100, 32, 14, 76, 25, 14) if small else (1200, 116, 64, 20, 84, 27, 16)
    for i, (name, label, share) in enumerate(LINKS):
        W = w * share
        x0, x1 = edge if i == 0 else gap / 2, W - (edge if i == len(LINKS) - 1 else gap / 2)
        t = Text(label, "Hanken", size, 650)
        body = (f'<rect width="{W:g}" height="{h}" fill="{BG}"/>'
                f'<rect x="{x0:g}" width="{x1 - x0:g}" height="{bh}" rx="{r}" fill="{QUIET if i else COBALT}"/>'
                + t.path((x0 + x1 - t.width) / 2, bh / 2 + size * .33, WHITE))
        (ASSETS / f"link-{name}{'-small' if small else ''}.svg").write_text(svg(f"{W:g}", h, label, body), encoding="utf-8")


def system(small):
    """The heading above the animated system.webp."""
    if small:
        body = (lines(["Full-scale", "custom software"], "Anybody", 74, 74, 32, 108, 576, WHITE, wght=820, wdth=74)
                + lines(["One system built around a business: apps,", "AI agents, workflows, integrations and", "the data underneath."], "Hanken", 27, 39, 32, 240, 576, SOFT, wght=440))
        h = 350
    else:
        body = (lines(["Full-scale custom software"], "Anybody", 88, 88, 64, 126, 1072, WHITE, wght=820, wdth=76)
                + lines(["One system built around a business: apps, AI agents, workflows,", "integrations and the data underneath."], "Hanken", 30, 43, 64, 194, 1072, SOFT, wght=440))
        h = 262
    panel("system-title", small, h, "Full-scale custom software", body)


WORK = [
    ("agents", "ai", ["AI agents"], ["They read, sort, draft and answer.", "A person makes the decisions."]),
    ("workflows", "workflow", ["Workflows"], ["The steps a team repeats by hand,", "running on their own."]),
    ("integrations", "hub", ["Integrations"], ["Tools that share information, so", "nobody copies between them."]),
    ("apps", "phone", ["Apps"], ["Web, iPhone and Android apps", "that people open every morning."]),
]


def work(small):
    for i, (name, art, head, text) in enumerate(WORK):
        data = base64.b64encode((HERE / "art" / f"{art}.webp").read_bytes()).decode()
        if small:
            size, x, px, py, side, y, h = 84, 32, 120, 0, 400, 456, 456 + 84 * len(head) + 60
            room, lead, step = 576, 84, 27
        else:
            left = i % 2 == 0
            size, side, h = 100, 500, 480
            px, py = (40, -26) if left else (660, -26)
            x, room, lead, step = (600, 540, 80, 30) if left else (64, 620, 80, 30)
            y = 240 - (len(head) - 1) * 40 - 18
        glow = (f'<radialGradient id="g"><stop stop-color="#0A3BD0" stop-opacity=".55"/><stop offset=".5" stop-color="#0A2FA8" stop-opacity=".2"/>'
                f'<stop offset="1" stop-color="#0A2FA8" stop-opacity="0"/></radialGradient>'
                f'<circle cx="{px + side / 2:g}" cy="{py + side / 2:g}" r="{min(side / 2, h / 2):g}" fill="url(#g)"/>')
        wdth = next(w for w in range(92, 50, -1) if all(Text(t, "Anybody", size, 820, w).width <= room for t in head))
        body = (glow + f'<image x="{px}" y="{py}" width="{side}" height="{side}" href="data:image/webp;base64,{data}"/>'
                + lines(head, "Anybody", size, lead, x, y, room, WHITE, wght=820, wdth=wdth)
                + lines(text, "Hanken", step, step * 1.42, x, y + lead * (len(head) - 1) + step * 1.95, room, SOFT, wght=440))
        panel(f"work-{name}", small, h, " ".join(head) + ". " + " ".join(text), body)


STACK = {
    False: [["TypeScript", "React", "Next.js"], ["Supabase", "Postgres", "Cloudflare"], ["Kotlin", "iOS", "Python"], ["LLM agents", "MCP"]],
    True: [["TypeScript", "React"], ["Next.js", "Supabase"], ["Postgres", "Cloudflare"], ["Kotlin", "iOS", "Python"], ["LLM agents", "MCP"]],
}


def stack(small):
    """A wall of names. The width axis sets every row to the same measure."""
    x, measure, size, lead, top, head = (32, 576, 78, 78, 178, 47) if small else (64, 1072, 112, 108, 232, 50)
    gap = size * .3
    out = [Text("What I build with", "Anybody", head, 780, 104).path(x, 62 if small else 92, WHITE)]
    for i, row in enumerate(STACK[small]):
        lo, hi = 50.0, 150.0
        for _ in range(24):
            mid = (lo + hi) / 2
            wide = sum(Text(n, "Anybody", size, 820, mid).width for n in row) + gap * (len(row) - 1)
            lo, hi = (mid, hi) if wide < measure else (lo, mid)
        assert 50.5 < lo < 149.5, f"{row} can't reach the measure"
        at = x
        for j, n in enumerate(row):
            t = Text(n, "Anybody", size, 820, lo)
            out.append(t.path(at, top + i * lead, ["#3D8BFF", WHITE][(i + j) % 2]))  # colour separates the names
            at += t.width + gap
    panel("stack", small, top + (len(STACK[small]) - 1) * lead + (56 if small else 72), "What I build with", "".join(out))


def activity_fonts():
    """Subset fonts for activity.py, which draws live numbers without fontTools."""
    css = []
    for fam, src, loc, text in (
        ("A", "Anybody", {"wght": 780, "wdth": 104}, "0123456789, contributions in the last year"),
        ("H", "Hanken", {"wght": 460}, "Most of them in private repositories. Updated daily. This week JanFebMarAprMayJunJulAugSepOctNovDec"),
    ):
        f = instantiateVariableFont(TTFont(FONTS / f"{src}.ttf"), loc)
        s = subset.Subsetter(subset.Options(layout_features=["kern"], hinting=False))
        s.populate(text=text)
        s.subset(f)
        f.flavor, buf = "woff2", io.BytesIO()
        f.save(buf)
        css.append(f"@font-face{{font-family:{fam};src:url(data:font/woff2;base64,{base64.b64encode(buf.getvalue()).decode()}) format('woff2')}}")
    (HERE / "fonts.css").write_text("".join(css), encoding="utf-8")


if __name__ == "__main__":
    for small in (False, True):
        intro(small)
        links(small)
        system(small)
        work(small)
        stack(small)
    activity_fonts()
