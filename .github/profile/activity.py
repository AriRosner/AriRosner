"""Draw the contribution skyline from the public contribution calendar.

Standard library only, so the daily workflow needs no installs.
Run:  python3 .github/profile/activity.py   (GH_TOKEN only needed for the API fallback)
Writes assets/activity.svg and the phone-sized assets/activity-small.svg.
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

BG = "#060913"  # every README panel shares this, so they read as one dark page
# Tower colours from quiet days to the busiest: (top, front, side)
RAMP = [("#1B3FA8", "#12297A", "#0B1B54"), ("#1F63EE", "#1546B4", "#0D2F80"),
        ("#3D8BFF", "#2160D6", "#15439E"), ("#7CC8FF", "#3F8BE0", "#2664B4"),
        ("#FFFFFF", "#A9CCF8", "#6E9FE0")]
EMPTY = "#0F1938"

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


def recent_weeks(cal, most):
    """The current run of activity: everything after the last stretch of 8+
    empty weeks, at least 16 weeks and at most `most`."""
    weeks = [[(dt.date.fromisoformat(d["date"]), d["contributionCount"]) for d in w["contributionDays"]]
             for w in cal["weeks"] if w["contributionDays"]]
    start, zeros = 0, 0
    for i, w in enumerate(weeks):
        zeros = zeros + 1 if not any(c for _, c in w) else 0
        if zeros >= 8:
            start = i + 1
    return weeks[max(min(start, len(weeks) - 16), len(weeks) - most, 0):]


def render(cal, fonts, small):
    """One tower per day, weeks running left to right."""
    total = cal["totalContributions"]
    if small:
        W, most, left, top, ax, ay, bx, by, tall = 640, 18, 104, 300, 26.5, 4.6, -11, 13, 150
        head, size, note, label = ["%s contributions" % f"{total:,}", "in the last year"], 47, 27, 24
    else:
        W, most, left, top, ax, ay, bx, by, tall = 1200, 32, 168, 330, 0, 5.2, -14.5, 15.5, 190
        head, size, note, label = ["%s contributions in the last year" % f"{total:,}"], 50, 28, 22
    weeks = recent_weeks(cal, most)
    n = len(weeks)
    ax = (W - left - (32 if small else 64)) / n
    peak = max((c for w in weeks for _, c in w), default=1) or 1
    H = round(top + n * ay + 7 * by + label + (54 if small else 72))
    x0 = 32 if small else 64

    def at(w, d, up=0.0):
        return f"{left + w * ax + d * bx:.1f},{top + w * ay + d * by - up:.1f}"

    out, months, last = [], [], None
    for w, days in enumerate(weeks):
        cells = []
        for day, count in days:
            d = (day.weekday() + 1) % 7
            a, b, e, f = w + .09, w + .91, d + .09, d + .91
            if not count:
                cells.append(f'<path class="e" d="M{at(a, e)}L{at(b, e)}L{at(b, f)}L{at(a, f)}Z"/>')
                continue
            share = (count / peak) ** .62  # keeps ordinary days visible beside the busiest
            up, k = 6 + tall * share, min(int(share * 5), 4)
            cells.append(f'<path class="s{k}" d="M{at(b, e, up)}L{at(b, f, up)}L{at(b, f)}L{at(b, e)}Z"/>'
                         f'<path class="f{k}" d="M{at(a, f, up)}L{at(b, f, up)}L{at(b, f)}L{at(a, f)}Z"/>'
                         f'<path class="t{k}" d="M{at(a, e, up)}L{at(b, e, up)}L{at(b, f, up)}L{at(a, f, up)}Z"/>')
        out.append(f'<g style="animation-delay:{w * 35}ms">{"".join(cells)}</g>')
        month = days[-1][0].month
        if month != last and w < n - 2 and (not months or w - months[-1][0] > 2):
            months.append((w, days[-1][0].strftime("%b")))
        last = month
    for w, name in months:
        x, y = left + w * ax + 7 * bx, top + w * ay + 7 * by + label + 12
        out.append(f'<text x="{x:.1f}" y="{y:.1f}" font-family="H,sans-serif" font-size="{label}" fill="#8FA9DC">{name}</text>')
    css = "".join(f".t{i}{{fill:{t}}}.f{i}{{fill:{f}}}.s{i}{{fill:{s}}}" for i, (t, f, s) in enumerate(RAMP))
    css += (f".e{{fill:{EMPTY}}}g{{animation:up .7s cubic-bezier(.2,.8,.2,1) backwards}}"
            "@keyframes up{from{opacity:0;transform:translateY(26px)}}@media(prefers-reduced-motion:reduce){g{animation:none}}")
    y, title = (62 if small else 92), []
    for line in head:
        title.append(f'<text x="{x0}" y="{y}" font-family="A,sans-serif" font-size="{size}" fill="#fff">{line}</text>')
        y += round(size * 1.08)
    title.append(f'<text x="{x0}" y="{y - (8 if small else 12)}" font-family="H,sans-serif" font-size="{note}" fill="#A9BEEA">'
                 "Most of them in private repositories.</text>")
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="img" aria-labelledby="t">
<title id="t">{total:,} contributions in the last year, most of them in private repositories.</title>
<!-- Subsets of Anybody and Hanken Grotesk, embedded under the SIL Open Font License 1.1 (openfontlicense.org). -->
<style>{fonts}{css}</style>
<rect width="{W}" height="{H}" fill="{BG}"/>
{chr(10).join(title)}
{chr(10).join(out)}
</svg>
'''


def main():
    cal = fetch()
    fonts = (HERE / "fonts.css").read_text(encoding="utf-8")
    for name, small in (("activity.svg", False), ("activity-small.svg", True)):
        (ROOT / "assets" / name).write_text(render(cal, fonts, small), encoding="utf-8")
        print(f"wrote assets/{name} ({cal['totalContributions']:,} contributions)")


if __name__ == "__main__":
    main()
