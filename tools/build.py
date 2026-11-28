"""Builds index.html: the «Chunnt bald» page for züri.app (Rundblick).

The page shows the 360° Rundblick from the Quaibrugg in the light of right now (Morge, Tag, Abig,
Nacht), the sun where it really stands over Zürich, and St. Peter's clock at the real time.
Skyline and colours come from the design repo (artwork/skylines/final): the Rundblick master and
its palettes per Liecht. The tram is the app's Flexity (tools/tram.py). No trackers, no cookies, no external requests.

Run: python3 tools/build.py
Fonts: tools/subset.sh writes the Latin WOFF subsets in fonts/ that the page loads.
"""
import gzip
import json
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import tram  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ART = Path("/Users/erikschnell/Dev/zurich-app-design/artwork/skylines/final")

svg = (ART / "rundblick.svg").read_text()
svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
inner = re.sub(r"^.*?<svg[^>]*>", "", svg, count=1, flags=re.S).rsplit("</svg>", 1)[0]
inner = re.sub(r">\s+<", "><", inner).strip()
inner = re.sub(r'\s(fill)="#[0-9A-Fa-f]{6,8}"', "", inner)  # colours come from the palette at runtime
inner = re.sub(r'd="[^"]*"', lambda m: re.sub(r"(\d+\.\d)\d+", r"\1", m.group(0)), inner)  # 1 decimal
# The master's two little parked trams give way to the app's Flexity, which glides along the Limmatquai.
n_old = len(re.findall(r'<path data-slot="tram-[a-z]+"[^>]*/>', inner))
inner = re.sub(r'<path data-slot="tram-[a-z]+"[^>]*/>', "", inner)
inner, n_bow = re.subn(r'<path data-slot="near" d="M(?:315 283\.5|1117\.2 282\.5)L[^"]*"/>', "", inner)
assert n_old == 6 and n_bow == 2, (n_old, n_bow)

pal = json.loads((ART / "palettes.json").read_text())
liechter = ["morge", "tag", "abig", "nacht"]
data = {
    "slots": {l: pal["by_liecht"][l] for l in liechter},
    "sky": {l: [[b["hex"], b["from"], b["to"]] for b in pal["sky"][l]] for l in liechter},
}

page = (ROOT / "tools" / "page.html").read_text()
page = page.replace("/*DATA*/", json.dumps(data, separators=(",", ":"))).replace("<!--RING-->", inner).replace("<!--TRAM-->", tram.svg_defs())
(ROOT / "index.html").write_text(page)

raw = page.encode()
fonts = sum(f.stat().st_size for f in (ROOT / "fonts").glob("*.woff"))
fav = (ROOT / "favicon.svg").stat().st_size
print(f"index.html {len(raw) // 1024} KB (gzip {len(gzip.compress(raw)) // 1024} KB) · fonts {fonts // 1024} KB · "
      f"total {(len(raw) + fonts + fav) // 1024} KB")
