"""Een mascotte toevoegen aan PocketFold (vereist Pillow).
gebruik: python3 build/mascot_toevoegen.py ASSETMAP id "Naam" --run R.png --jump J.png (--slash S.png | --blast B.png --ball E.png)
         [--monster M.png] [--foejump H.png] [--foe "Naam monster"] [--foescale 1.1] [--lift plaat=a,b,c,d,e,f,g,h]
Elke plaat: 8 frames naast elkaar op een rij, transparant, allemaal met dezelfde celverhouding.
De mascotte, zijn energiebal (--ball) en het springende monster (--foejump) kijken naar rechts, het monster (--monster) naar links.
  --blast    in plaats van een slag: 1 stand, 2-4 opladen, 5-6 vuren, 7 loslaten, 8 terug
  --ball     de losse energiebal: 1-4 vliegen, 5-8 ontploffen
  --foejump  het monster springt zelf van blok naar blok: 1 hurken, 2-4 omhoog, 5 top, 6 omlaag, 7 landen, 8 staan
  --lift     zet losse frames zoveel bronpixels lager (of hoger, met een min) als de voeten in de plaat niet gelijk staan
Schrijft <id>-<plaat>.webp in ASSETMAP en zet het personage in src/mascots.json. Dezelfde id vervangt."""
import argparse, json, re, sys
from pathlib import Path
from PIL import Image, ImageChops

HIGH, GROUND = 216, 350 / 352        # celhoogte in de webp (3x de weergave) en waar de voeten in de cel staan
ap = argparse.ArgumentParser(usage=__doc__)
ap.add_argument('assets', type=Path); ap.add_argument('id'); ap.add_argument('name')
SHEETS = ('run', 'jump', 'slash', 'blast', 'ball', 'monster', 'foejump')
for s in SHEETS: ap.add_argument('--' + s)
ap.add_argument('--foe', default=''); ap.add_argument('--foescale', type=float, default=1); ap.add_argument('--lift', action='append', default=[])
a = ap.parse_args()
listing = Path(__file__).resolve().parent.parent / 'src/mascots.json'
cast = json.loads(listing.read_text())
if not a.assets.is_dir(): sys.exit(f'{a.assets} is geen map')
if not re.fullmatch(r'[a-z0-9]+', a.id) or a.id == 'pf': sys.exit('id: alleen kleine letters en cijfers, en niet "pf"')
if a.id == cast[0]['id']: sys.exit(f'{a.id} is de standaardmascotte')
if not a.run or not a.jump or bool(a.slash) == bool(a.blast) or bool(a.blast) != bool(a.ball): sys.exit('Nodig: --run, --jump en --slash, of --blast met --ball')
if a.foejump and not (a.monster and a.blast): sys.exit('--foejump hoort bij --monster en --blast')
lift = {k: [int(n) for n in v.split(',')] for k, v in (x.split('=') for x in a.lift)}

def solid(im): return im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox()
def feather(cell, side, share):      # een lichtstraal die in de bron bij de celrand is afgekapt loopt zacht uit
    w, h = cell.size; n = round(w * share); ramp = Image.new('L', (w, h), 255)
    for i in range(n): ramp.paste(round(255 * (i / n) ** 1.5), (w - 1 - i, 0, w - i, h) if side == 'r' else (i, 0, i + 1, h))
    cell.putalpha(ImageChops.multiply(cell.getchannel('A'), ramp)); return cell

cells, errors = {}, []
for sheet in SHEETS:
    path = getattr(a, sheet)
    if not path: continue
    im = Image.open(path).convert('RGBA'); w, h = im.size
    c = [im.crop((round(k * w / 8), 0, round((k + 1) * w / 8), h)) for k in range(8)]
    empty = [k + 1 for k, x in enumerate(c) if not solid(x)]
    if empty: errors.append(f'{sheet}: leeg frame {empty}'); continue
    if all(solid(x) == (0, 0, *x.size) for x in c): errors.append(f'{sheet}: achtergrond is niet transparant'); continue
    if h < 144: errors.append(f'{sheet}: {w}x{h} is te klein, minstens 144 hoog'); continue
    cells[sheet] = c
if errors: sys.exit('Niets toegevoegd.\n' + '\n'.join(errors))
ratio = max(x[0].width / x[0].height for x in cells.values())       # een smallere plaat krijgt lege randen
wide = round(HIGH * ratio)
for sheet, c in cells.items():
    h = c[0].height; move = lift.get(sheet, [0] * 8); scale = a.foescale if sheet == 'foejump' else 1
    low = max(solid(x)[3] + m for x, m in zip(c, move)) if sheet != 'ball' else 0
    out = Image.new('RGBA', (wide * 8, HIGH))
    for k, x in enumerate(c):
        b = solid(x)
        if b[2] == x.width or b[0] == 0:
            print(f'let op, {sheet}: frame {k + 1} loopt tot de celrand', '(rand verzacht)' if sheet == 'blast' else '')
            if sheet == 'blast' and b[2] == x.width: x = feather(x, 'r', 0.16)
        if sheet in ('blast', 'ball'): x = feather(feather(x, 'l', 0.03), 'r', 0.03)
        f = HIGH / h * scale; y = x.resize((round(x.width * f), round(h * f)), Image.LANCZOS)
        cell = Image.new('RGBA', (wide, HIGH))
        cell.paste(y, ((wide - y.width) // 2, round((GROUND * h - (low - move[k]) * scale) * HIGH / h) if sheet != 'ball' else 0))
        out.paste(cell, (k * wide, 0))
    out.save(a.assets / f'{a.id}-{sheet}.webp', quality=84 if sheet == 'ball' else 90, method=6)
    print(sheet, out.size, (a.assets / f'{a.id}-{sheet}.webp').stat().st_size // 1024, 'KB')
entry = {'id': a.id, 'name': a.name, 'files': a.id + '-', 'monster': bool(a.monster), 'w': round(ratio, 4)}
if a.blast: entry['blast'] = True
if a.foejump: entry['foejump'] = True
if a.foe: entry['foe'] = a.foe
cast = [entry if m['id'] == a.id else m for m in cast] if any(m['id'] == a.id for m in cast) else cast + [entry]
listing.write_text('[\n' + ',\n'.join(' ' + json.dumps(m, ensure_ascii=False) for m in cast) + '\n]\n')
print('Toegevoegd:', entry)
