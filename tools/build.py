"""Builds index.html: the «Chunnt bald» page for züri.app (Rundblick).

The page shows the 360° Rundblick from the Quaibrugg in the light of right now (Morge, Tag, Abig,
Nacht), the sun where it really stands over Zürich, and St. Peter's clock at the real time.
Skyline and colours come from the design repo (artwork/skylines/final): the Rundblick master and
its palettes per Liecht. No trackers, no cookies, no external requests.

Run: python3 tools/build.py
Fonts: tools/subset.sh writes the Latin WOFF subsets in fonts/ that the page loads.
"""
import gzip
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ART = Path("/Users/erikschnell/Dev/zurich-app-design/artwork/skylines/final")

svg = (ART / "rundblick.svg").read_text()
svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
inner = re.sub(r"^.*?<svg[^>]*>", "", svg, count=1, flags=re.S).rsplit("</svg>", 1)[0]
inner = re.sub(r">\s+<", "><", inner).strip()
inner = re.sub(r'\s(fill)="#[0-9A-Fa-f]{6,8}"', "", inner)  # colours come from the palette at runtime
inner = re.sub(r'd="[^"]*"', lambda m: re.sub(r"(\d+\.\d)\d+", r"\1", m.group(0)), inner)  # 1 decimal

pal = json.loads((ART / "palettes.json").read_text())
liechter = ["morge", "tag", "abig", "nacht"]
data = {
    "slots": {l: pal["by_liecht"][l] for l in liechter},
    "sky": {l: [[b["hex"], b["from"], b["to"]] for b in pal["sky"][l]] for l in liechter},
}

page = (ROOT / "tools" / "page.html").read_text()
page = page.replace("/*DATA*/", json.dumps(data, separators=(",", ":"))).replace("<!--RING-->", inner)
(ROOT / "index.html").write_text(page)

raw = page.encode()
fonts = sum(f.stat().st_size for f in (ROOT / "fonts").glob("*.woff"))
fav = (ROOT / "favicon.svg").stat().st_size
print(f"index.html {len(raw) // 1024} KB (gzip {len(gzip.compress(raw)) // 1024} KB) · fonts {fonts // 1024} KB · "
      f"total {(len(raw) + fonts + fav) // 1024} KB")
