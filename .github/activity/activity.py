"""Draw the 'A year of shipping' strip from the public contribution calendar.

Standard library only, so the daily workflow needs no installs.
Run:  python3 .github/activity/activity.py   (GH_TOKEN only needed for the API fallback)
Writes assets/activity-dark.svg and assets/activity-light.svg.
"""
import datetime as dt
import json
import os
import re
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
USER = os.environ.get("PROFILE_USER", "AriRosner")

W, H, PAD = 1200, 380, 64
PALETTES = {
    "dark": dict(bg="#101010", line="#2A2A27", ink="#EEEAE1", muted="#8C887F",
                 faint="#1F1F1D", accent="#FF6A3D"),
    "light": dict(bg="#FAF8F3", line="#E3DED2", ink="#151513", muted="#6F6B63",
                  faint="#EFEBE2", accent="#D9481C"),
}

QUERY = """query($u: String!) { user(login: $u) { contributionsCollection {
  contributionCalendar { totalContributions
    weeks { contributionDays { date contributionCount } } } } } }"""


def fetch_public():
    """The calendar exactly as visitors see it on the profile page. The API's
    contributionCalendar can undercount it, so this is the primary source."""
    req = urllib.request.Request(
        f"https://github.com/users/{USER}/contributions",
        headers={"User-Agent": "Mozilla/5.0 (profile-activity)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        page = r.read().decode("utf-8")
    dates = dict((cid, d) for d, cid in re.findall(
        r'<td[^>]*data-date="(\d{4}-\d\d-\d\d)"[^>]*id="([^"]+)"', page))
    counts = {}
    for cid, tip in re.findall(r'<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)</tool-tip>', page):
        if cid in dates:
            m = re.match(r"\s*([\d,]+) contributions?", tip)
            counts[dates[cid]] = int(m.group(1).replace(",", "")) if m else 0
    if len(counts) < 300:
        raise ValueError(f"only {len(counts)} days parsed from the public page")
    weeks = {}
    for d, c in counts.items():
        day = dt.date.fromisoformat(d)
        sunday = day - dt.timedelta(days=(day.weekday() + 1) % 7)
        weeks.setdefault(sunday, []).append({"date": d, "contributionCount": c})
    return {"totalContributions": sum(counts.values()),
            "weeks": [{"contributionDays": sorted(weeks[k], key=lambda x: x["date"])}
                      for k in sorted(weeks)]}


def fetch():
    try:
        return fetch_public()
    except Exception as e:  # page markup changed or fetch failed: use the API
        print(f"public page unavailable ({e}); falling back to the API")
    body = json.dumps({"query": QUERY, "variables": {"u": USER}}).encode()
    req = urllib.request.Request(
        "https://api.github.com/graphql", data=body,
        headers={"Authorization": f"bearer {os.environ['GH_TOKEN']}",
                 "Content-Type": "application/json", "User-Agent": "profile-activity"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    if "errors" in data:
        raise SystemExit(f"GraphQL error: {data['errors']}")
    return data["data"]["user"]["contributionsCollection"]["contributionCalendar"]


def render(cal, pal, fonts):
    weeks = [(dt.date.fromisoformat(w["contributionDays"][0]["date"]),
              sum(d["contributionCount"] for d in w["contributionDays"]))
             for w in cal["weeks"] if w["contributionDays"]]
    total = cal["totalContributions"]
    # Show the current run of activity: drop everything before the last stretch
    # of 8+ empty weeks, keeping at least 16 weeks on screen.
    start, zeros = 0, 0
    for i, (_, c) in enumerate(weeks):
        zeros = zeros + 1 if c == 0 else 0
        if zeros >= 8:
            start = i
    weeks = weeks[min(start, max(len(weeks) - 16, 0)):]
    peak = max((c for _, c in weeks), default=1) or 1

    x0, x1 = 452, W - PAD
    base, top = 292, 150
    pitch = (x1 - x0) / len(weeks)
    bw = max(pitch * 0.58, 3)
    out = []
    for i, (start, count) in enumerate(weeks):
        cx = x0 + pitch * (i + 0.5)
        last = i == len(weeks) - 1
        if count == 0:
            out.append(f'<rect x="{cx - bw / 2:.1f}" y="{base - 2}" width="{bw:.1f}" '
                       f'height="2" fill="{pal["line"]}"/>')
            continue
        h = max((base - top) * count / peak, 4)
        fill = pal["accent"] if last else pal["ink"]
        out.append(f'<rect x="{cx - bw / 2:.1f}" y="{base - h:.1f}" width="{bw:.1f}" '
                   f'height="{h:.1f}" rx="{min(bw / 2, 3):.1f}" fill="{fill}"/>')
    # month labels where a new month starts (skip ones crowding the previous)
    last_x = -99
    for i, (start, _) in enumerate(weeks):
        if i and start.month == weeks[i - 1][0].month:
            continue
        x = x0 + pitch * i
        if x - last_x < 44 or x > x1 - 56:
            continue
        last_x = x
        out.append(f'<text x="{x:.1f}" y="{base + 30}" font-family="M" font-size="13" '
                   f'letter-spacing="1.2" fill="{pal["muted"]}">'
                   f'{start.strftime("%b").upper()}</text>')

    out.append(f'<text x="{x1:.1f}" y="{base + 30}" font-family="M" font-size="13" '
               f'letter-spacing="1.2" fill="{pal["accent"]}" text-anchor="end">NOW</text>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="t">
<title id="t">{total:,} contributions in the last year, most of them in private repositories.</title>
<!-- Fonts: Instrument Serif (c) 2022 The Instrument Serif Project Authors; JetBrains Mono (c) 2020 The JetBrains Mono Project Authors. Subsets embedded under the SIL Open Font License 1.1 (openfontlicense.org). -->
<style>{fonts}</style>
<rect x="0.5" y="0.5" width="{W - 1}" height="{H - 1}" rx="18" fill="{pal["bg"]}" stroke="{pal["line"]}"/>
<text x="{PAD}" y="80" font-family="M" font-size="16" letter-spacing="1.8" fill="{pal["muted"]}">WEEK BY WEEK</text>
<text x="{W - PAD}" y="80" font-family="M" font-size="16" letter-spacing="1.8" fill="{pal["muted"]}" text-anchor="end">UPDATED DAILY</text>
<line x1="{PAD}" y1="106" x2="{W - PAD}" y2="106" stroke="{pal["line"]}"/>
<text x="{PAD - 4}" y="236" font-family="D" font-size="112" letter-spacing="-2" fill="{pal["ink"]}">{total:,}</text>
<text x="{PAD}" y="280" font-family="DI" font-size="30" fill="{pal["muted"]}">contributions in the last year</text>
<text x="{PAD}" y="{base + 30}" font-family="M" font-size="13" letter-spacing="1.2" fill="{pal["muted"]}">MOSTLY IN PRIVATE REPOS</text>
<line x1="{x0}" y1="{base + 0.5}" x2="{x1}" y2="{base + 0.5}" stroke="{pal["line"]}"/>
{chr(10).join(out)}
</svg>
'''


def main():
    cal = fetch()
    fonts = (HERE / "fonts.css").read_text(encoding="utf-8")
    for theme, pal in PALETTES.items():
        p = ROOT / "assets" / f"activity-{theme}.svg"
        p.write_text(render(cal, pal, fonts), encoding="utf-8")
        print(f"wrote {p.relative_to(ROOT)} ({cal['totalContributions']:,} contributions)")


if __name__ == "__main__":
    main()
