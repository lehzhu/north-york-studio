# python3 tools/letters.py   The lettering, cut down to what's on the page: site/letters/*.woff2. It needs fonttools, and the whole fonts:
#   pip install fonttools brotli
#   npm i --no-save @fontsource-variable/archivo @fontsource/{alfa-slab-one,anton,besley,grenze-gotisch,michroma,overpass,racing-sans-one,special-elite,yellowtail,young-serif}
#
# Every name on the plaza's sign has a typeface to itself, so each file is the few letters of that name (Overpass 900 is also the Save
# button), small enough to travel inside the stylesheet. So the names never turn up late, or in the wrong type. The typewriter, and the
# sign's Overpass, are also used for everything else on the page, and that can come a moment later. If a name changes in
# site/content.js, change it here and run this.
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; FONTS = ROOT / 'node_modules/@fontsource'; OUT = ROOT / 'site/letters'
NAMES = 'Skate Curl Shuffle Magic Desert Ranger Gym Wiz Reviews Leon'; PLAIN = ''.join(map(chr, range(0x20, 0x7f))) + '°’é–'; TYPED = ''.join(sorted(set(NAMES) - {' '})); REST = ''.join(c for c in PLAIN if c not in TYPED)
def cut(out, source, text, pin=None):
    font = TTFont(source, recalcTimestamp=False)
    if pin: font = instantiateVariableFont(font, pin)
    o = subset.Options(); o.layout_features = ['kern', 'liga', 'mark', 'mkmk', 'ccmp', 'locl', 'calt']; o.hinting = text in (PLAIN, REST); o.desubroutinize = True; o.name_IDs = [0, 1, 2, 13, 14]; o.notdef_outline = True; o.flavor = 'woff2'
    s = subset.Subsetter(o); s.populate(text=text); s.subset(font); font.flavor = 'woff2'; font.save(OUT / f'{out}.woff2'); print(f'{out:18} {(OUT / f"{out}.woff2").stat().st_size:6}  {text if len(text) < 30 else str(len(text)) + " characters"}')
def face(name, which): return FONTS / name / 'files' / f'{name}-latin-{which}-normal.woff2'

OUT.mkdir(exist_ok=True)
cut('skate', ROOT / 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2', 'SKATE', {'wght': 900, 'wdth': 125})
for name, font, weight, text in [('curl', 'besley', 800, 'Curl'), ('shuffle', 'alfa-slab-one', 400, 'Shuffle'), ('magic', 'grenze-gotisch', 700, 'Magic'), ('desert', 'overpass', 900, 'DesertSave'), ('ranger', 'michroma', 400, 'Ranger'), ('gym', 'anton', 400, 'GYM'), ('wiz', 'racing-sans-one', 400, 'Wiz'), ('reviews', 'young-serif', 400, 'Reviews'), ('leon', 'yellowtail', 400, 'Leon')]: cut(name, face(font, weight), text)
cut('overpass-600', face('overpass', 600), PLAIN)
cut('typed-names', face('special-elite', 400), TYPED); cut('typed-rest', face('special-elite', 400), REST)
