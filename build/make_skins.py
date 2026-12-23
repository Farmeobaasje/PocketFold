"""The skins to WebP, a small preview, and the console pictures for the heroes and the slider.
usage: build/make_skins.py SKINDIR OUTDIR [PORTRETDIR]   (SKINDIR has gb/ gbc/ nes/ snes/ ds/ 3ds/ with the PNG files named in skins.json)
PNG files that are not there are skipped, so you can convert one new skin at a time.
Stops when a skin has another size than 1990 x 2048, or when its screen area is not black."""
import json, sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(here, '../src/skins/skins.json'), encoding='utf-8'))
src, out = sys.argv[1], sys.argv[2]
MAP = {'gb': 'gb-gbc', 'nds': 'ds'}  # folders of the portrait skins
DIR = {'nds': 'ds'}  # folder and file name of the Fold skins
def play_picture(w, h):
    """The synthwave picture that the other console pictures show too."""
    im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im); hor = int(h * .58)
    for y in range(hor):
        t = y / hor; d.line([0, y, w, y], fill=(int(13 + 62 * t), int(8 + 24 * t), int(48 + 90 * t)))
    r = int(h * .3); cx = w // 2
    for y in range(hor - r, hor):
        half = int((r * r - (hor - y) ** 2) ** .5); t = (y - hor + r) / r
        if int(t * 14) % 3 == 2 and t > .45: continue
        d.line([cx - half, y, cx + half, y], fill=(int(95 + 160 * t), int(242 - 160 * t), 255 - int(30 * t)))
    d.rectangle([0, hor, w, h], fill=(20, 10, 51))
    for i in range(-12, 13): d.line([cx + i * w * .015, hor, cx + i * w * .14, h], fill=(91, 60, 196), width=3)
    for k in range(1, 8): y = hor + (h - hor) * (k / 7) ** 1.7; d.line([0, y, w, y], fill=(91, 60, 196), width=3)
    d.rectangle([0, hor - 3, w, hor + 3], fill=(255, 79, 216))
    return im
def one(job):
    kind, s = job
    im = Image.open(os.path.join(src, DIR.get(kind, kind), s['file'])).convert('RGB')
    assert im.size == (1990, 2048), (s['file'], im.size)
    x0, y0, x1, y1 = s.get('screen', D['base']['all']['screen'])
    cx = (x0 + x1) // 2; hw = min((x1 - x0) // 2, s.get('half', 500))
    hi = max(m for _, m in im.crop((cx - hw, y0, cx + hw, y1)).getextrema())
    if kind in ('nds', '3ds'): hi = max(hi, *(m for _, m in im.crop((535, 1267, 1454, 1841)).getextrema()))  # touch screen
    assert hi < 40, (s['file'], 'screen area is not black', hi)
    name = os.path.join(out, f"{DIR.get(kind, kind)}-{s['id']}")
    im.save(name + '.webp', quality=86, method=5)
    im.resize((360, 370), Image.LANCZOS).save(name + '-mini.webp', quality=82, method=6)
    if HERO.get(kind) == s['id']:
        big = im.copy(); big.paste(play_picture(x1 - x0, y1 - y0), (x0, y0))
        if s['id'] == 'smw':  # Mario flies in front of the screen: keep him there
            keep = im.crop((1300, y0, 1700, 262)); m = keep.convert('L').point(lambda v: 255 if v > 24 else 0); big.paste(keep, (1300, y0), m)
        m = Image.new('L', (1990, 2048), 0); ImageDraw.Draw(m).rounded_rectangle([3, 3, 1986, 2044], 100, fill=255)
        big.putalpha(m); big.resize((583, 600), Image.LANCZOS).save(os.path.join(out, f'pf-console-{kind}.webp'), quality=88, method=6)
    return name
jobs = [(k, s) for k, l in D['skins'].items() for s in l if os.path.exists(os.path.join(src, DIR.get(k, k), s['file']))]  # SKINDIR '-': only the portrait skins
HERO = {}  # the first skin is also the picture of that console on the home page; DS and 3DS have their own
for k, s in jobs:
    if k not in ('nds', '3ds'): HERO.setdefault(k, s['id'])
with ThreadPoolExecutor(4) as ex:
    for n in ex.map(one, jobs): print(os.path.basename(n), os.path.getsize(n + '.webp') // 1024, 'KB')
# Portretskins. PORTRETDIR is de map "Portret mode Skins"; alle platen delen hetzelfde formaat.
def portret(job):
    kind, s = job; m = {**D['portret']['maten']['alle'], **D['portret']['maten'][kind]}
    im = Image.open(os.path.join(sys.argv[3], MAP.get(kind, kind), s['file'])).convert('RGB')
    assert im.size == (m['w'], m['h']), (s['file'], im.size)
    for x0, y0, x1, y1 in filter(None, (m['scherm'], m.get('touch'))):
        hi = max(v for _, v in im.crop((x0 + 20, y0 + 20, x1 - 20, y1 - 20)).getextrema())
        assert hi < 40, (s['file'], 'screen area is not black', hi)
    name = os.path.join(out, f"{kind}-portret-{s['id']}")
    im.save(name + '.webp', quality=86, method=5); im.resize((360, 640), Image.LANCZOS).save(name + '-mini.webp', quality=82, method=6)
    return name
if len(sys.argv) > 3:
    for n in map(portret, [(k, s) for k, l in D['portret'].items() if k != 'maten' for s in l if os.path.exists(os.path.join(sys.argv[3], MAP.get(k, k), s['file']))]): print(os.path.basename(n), os.path.getsize(n + '.webp') // 1024, 'KB')
