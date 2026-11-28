# züri.app

«Chunnt bald»-Seite für die Züri-App: de Rundblick vo de Quaibrugg im Liecht vo jetzt. Statisch, ohni Tracker, Cookies oder externi Aafroge.

- `tools/page.html` isch d Vorlag, `python3 tools/build.py` baut drus `index.html` (Rundblick-Master und Farbe us em Design-Repo, `artwork/skylines/final`).
- Liecht (Morge, Tag, Abig, Nacht), Sunnestand und St. Peters Uhr folged de Zürcher Ziit. D Stadt startet uf de Altstadt, schwankt nur liislig und laht sich 360° zieh.
- Vorschau-Parameter: `?t=16:40` (Ziit), `?liecht=abig`, `?x=588` (Startpunkt im Ring), `?still` (ohni Bewegig).
- Schrifte: Bricolage Grotesque, Geist Mono, Doto als Latin-WOFF-Subset (`tools/subset.sh`), SIL Open Font License (`fonts/OFL.txt`).
- Skyline: Date © OpenStreetMap-Mitwirkende (ODbL), Gelände © swisstopo.
