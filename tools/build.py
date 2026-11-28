"""Builds index.html: the «Chunnt bald» page for züri.app.

Skyline and colours come from the design repo (artwork/skylines/final): the Quaibrugg-Nord
master and its palettes per Liecht (morge, tag, abig, nacht). The page picks the Liecht for the
time in Zürich and sets St. Peter's clock to it. No trackers, no cookies, no external requests.

Run: python3 tools/build.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ART = Path("/Users/erikschnell/Dev/zurich-app-design/artwork/skylines/final")

svg = (ART / "quaibruecke-nord.svg").read_text()
svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
svg = re.sub(r'<svg [^>]*>', '<svg id="sky" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 314" '
             'preserveAspectRatio="xMidYMax slice" aria-hidden="true">', svg, count=1)
svg = re.sub(r">\s+<", "><", svg).strip()

pal = json.loads((ART / "palettes.json").read_text())
liechter = ["morge", "tag", "abig", "nacht"]
data = {
    "slots": {l: pal["by_liecht"][l] for l in liechter},
    "sky": {l: [[b["hex"], b["from"], b["to"]] for b in pal["sky"][l]] for l in liechter},
}

page = (ROOT / "tools" / "page.html").read_text()
page = page.replace("/*DATA*/", json.dumps(data, separators=(",", ":")))
page = page.replace("<!--SKYLINE-->", svg)
(ROOT / "index.html").write_text(page)
print(f"index.html {len(page) // 1024} KB")
