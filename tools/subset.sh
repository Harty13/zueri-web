#!/bin/zsh
# Subset the four OFL fonts to Latin (de-CH) and write WOFF next to the TTFs in ../fonts.
P=/Library/Frameworks/Python.framework/Versions/3.12/bin/python3.12
F=${0:A:h:h}/fonts
U="U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+201E,U+2022,U+2026,U+2039,U+203A,U+20AC,U+2192,U+00B7"
for f in BricolageGrotesque-Poster BricolageGrotesque-UI-SemiBold GeistMono-SemiBold Doto-Black; do
  $P -m fontTools.subset "$F/$f.ttf" --unicodes="$U" --flavor=woff --with-zopfli 2>/dev/null || \
  $P -m fontTools.subset "$F/$f.ttf" --unicodes="$U" --flavor=woff --layout-features='kern,liga,calt' --output-file="$F/$f.woff"
  [[ -f "$F/$f.subset.woff" ]] && mv "$F/$f.subset.woff" "$F/$f.woff"
done
ls -la $F/*.woff
