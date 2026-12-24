"""Builds the complete site in dist/.  usage: python3 build/build.py
site/   static files, in the same folders as on the server
extra/  not in git: emulator cores and your own artwork, in the same folders as site/ (see engines/README.md)
src/    parts that are combined here into prefs123.mjs, studio10.mjs and handheld123.mjs"""
from pathlib import Path
import json, os, shutil
root=Path(__file__).resolve().parent.parent
os.chdir(root/'src')
extra=root/'extra'
mascots=next(p for p in (extra/'mascots.json',Path('mascots.json')) if p.exists())

# ---- voorkeuren, menu en Skins-pagina
# Alleen skins waarvan de plaat er is, in site/ of extra/. Heeft een console er geen, dan blijft de hele lijst staan.
skins=json.loads(Path('skins/skins.json').read_text())
def present(files,entries):
 there=[x for x in entries if any((p/f"foldgba-private/app-v8/src/pf123/{files}-{x['id']}.webp").exists() for p in (extra,root/'site'))]
 return there or entries
skins['skins']={k:present('ds' if k=='nds' else k,v) for k,v in skins['skins'].items()}
skins['portret']={k:v if k=='maten' else present(k+'-portret',v) for k,v in skins['portret'].items()}
# id en naam van elke skin per console, voor de Skins-pagina
names={k:[[x['id'],x['name']] for x in v] for k,v in skins['skins'].items()}
# 10.23: portretskins voor telefoons zonder vouwscherm
portret=skins['portret']
s=Path('base/preferences.js').read_text()
s=s[:s.index(' #pf105-nav{')]+s[s.index(' #pf105-off{'):]
s=s.replace(' `;document.head.append(style);',Path('common.css').read_text()+Path('hud.css').read_text()+Path('skins-page.css').read_text()+Path('portret.css').read_text()+' `;document.head.append(style);')
s=s[:s.index("  const btn=document.createElement")]+s[s.index("  const dialog=document.createElement"):]
s=s.replace('btn.onclick=show=', 'show=')
a="systems={gba:'GBA',psp:'PSP',vita:'PS Vita'}"
assert s.count(a)==1
s=s.replace(a,"systems={gb:'GB',gbc:'GBC',gba:'GBA',nes:'NES',snes:'SNES',nds:'DS','3ds':'3DS',psp:'PSP',vita:'PS Vita'}")
# De Skins-pagina geldt sinds 10.19 voor alle consoles en blijft dus staan als alleen GBA uit staat.
a=",html[data-pf105-off=yes] #tab-skin-shop,html[data-pf105-off=yes] #skin-shop"
assert s.count(a)==1;s=s.replace(a,"")
a="if(hide&&!studio&&document.getElementById('tab-skin-shop')?.getAttribute('aria-pressed')==='true')document.getElementById('tab-settings')?.click();"
assert s.count(a)==1;s=s.replace(a,"")
s=s[:s.index('  const nav=document.createElement')]+s[s.index('  show=()=>{document'):]
s=s.replace('  show=()=>{document','  if(shelf)shelf.prepend(off);\n  show=()=>{document')
s=s[:s.index(' function links(){')]+Path('logic.js').read_text().replace('MARKUP',json.dumps(Path('nav.html').read_text(),ensure_ascii=False))+s[s.index(' function update(){'):]
s=s.replace('if(!studio)new MutationObserver(ms=>','new MutationObserver(ms=>').replace('PocketFold 10.5','PocketFold 10.26')
s=s.replace(" update();\n new MutationObserver",Path("feedback.js").read_text()+(Path("hud.js").read_text().replace("SKINS_PAGE",(Path("portret.js").read_text()+Path("skins-page.js").read_text()).replace("PORTRET_LIST",json.dumps(portret,ensure_ascii=False)).replace("SKIN_NAMES",json.dumps(names,ensure_ascii=False)))+Path("hud111.js").read_text()+Path("ster.js").read_text()).replace("MASCOT_LIST",json.dumps(json.loads(mascots.read_text()),ensure_ascii=False)).replace("I18N_DICT",json.dumps({r[0]:r[1:] for r in (l.split("\t") for l in Path("studio-i18n.tsv").read_text().split("\n") if l)},ensure_ascii=False))+" update();\n new MutationObserver")
assert "buzz-" in s
preferences=(Path("screen.js").read_text()+Path("plaat.js").read_text()+"(function(){\n"+Path("vibration.js").read_text()+s+"\n})();\n"+Path("mascot.js").read_text())

# ---- speler voor PSP en Vita, en de module voor GB t/m 3DS
def portret_for(kinds):
 return {'maten':{k:v for k,v in portret['maten'].items() if k=='alle' or k in kinds},**{k:portret[k] for k in kinds}}
s=Path('base/player.mjs').read_text().replace('PocketFold 10.4','PocketFold 10.26').replace('metric("PocketFold", "10.4")','metric("PocketFold", "10.26")')
i=s.index('function adjust()');j=s.index('addEventListener("resize", adjust);',i)
s=s[:i]+Path('adjust.js').read_text().replace('PORTRET_LIST',json.dumps(portret_for(('psp','vita')),ensure_ascii=False))+s[j:]
shell="""
// PocketFold 10.26. The three authenticated player routes share a single shell.
for(const sheet of document.styleSheets) sheet.disabled=true;
const pfStyle=document.createElement('style');
pfStyle.textContent=CSSCODE;
document.head.append(pfStyle);
const pfTemplate=document.createElement('template');
pfTemplate.innerHTML=HTMLCODE;
document.body.replaceChildren(pfTemplate.content);
document.body.className=kind;
$('labBox').hidden=kind!=='lab';
if(kind==='lab')$('home').hidden=true;
const pfHand=["nds","3ds","gb","gbc","nes","snes"].includes(kind);
if(pfHand)import(new URL("../api.php?route=file&name=src/handheld123.mjs",location.href)).then(m=>m.start(kind)).catch(e=>{const s=$("status");s.textContent=String(e?.message||e);s.classList.add("error")});
""".replace('CSSCODE',json.dumps(Path('ui.css').read_text(),ensure_ascii=False)).replace('HTMLCODE',json.dumps(Path('ui.html').read_text(),ensure_ascii=False))
s=s.replace('["vita", "psp", "lab"].find','["vita", "psp", "lab", "nds", "3ds", "gb", "gbc", "nes", "snes"].find')
assert '"nds", "3ds"' in s
s=s.replace('const vita = kind === "vita";','const vita = kind === "vita";\n'+Path('screen.js').read_text()+Path('plaat.js').read_text()+shell)
# 10.13+: de PSP/Vita/Lab-speler draait niet op de DS- en 3DS-pagina's.
anchor='document\n  .querySelector(\'nav a[href="?\' + kind + \'"]\')'
assert s.count(anchor)==1,'anchor'
s=s.replace(anchor,'if(!pfHand){\n'+anchor)
s=s.replace('let frameCount = 0,','if(vita)$("mode").value="fold";\nlet frameCount = 0,')
t='document.title = "PocketFold 10.26 · " + (vita ? "PS Vita" : kind.toUpperCase());'
assert s.count(t)==1,'title'
s=s.replace(t,'document.title = "PocketFold 10.26 · " + (vita ? "PS Vita" : kind === "nds" ? "DS" : kind.toUpperCase());')
s=s.replace('el.firstChild.style.transform','el.firstElementChild.style.transform')
i=s.index('  for (const el of document.querySelectorAll("[data-b],.stick"))')
j=s.index('  if (touch)',i)
s=Path("vibration.js").read_text()+s[:i]+Path("move.js").read_text()+s[j:]
s=s.replace("if (v.b) buttons.add(v.b);","if(v.dirs) v.dirs.forEach(b=>buttons.add(b)); else if (v.b) buttons.add(v.b);")
s=s.replace("touch(fingers.get(id), phase, clip(x), clip(y));","touch(fingers.get(id), phase, clip(x), clip(y));\n        if(!phase&&e.pointerType==='touch')pfPulse(kind);")
i=s.index('  const native = navigator.getGamepads')
j=s.index('  const mode = $("mode").value;',i)
s=s[:i]+Path('psp-input.js').read_text()+s[j:]
assert s.count("pfPulse(kind)")==2
# 10.10: PSP efficienter. Lichtere grafische instellingen en een vaste 60 Hz-cadans op 90/120 Hz-schermen.
a='"\\n[Sound]\\nEnable = True\\n",'
assert s.count(a)==1,'ini'
s=s.replace(a,'"\\nHardwareTransform = True\\nSoftwareSkinning = True\\nSplineBezierQuality = 0\\nRenderDuplicateFrames = False\\n[CPU]\\nFastMemoryAccess = True\\n[Sound]\\nEnable = True\\n",')
b='  window.Module = {'
assert s.count(b)==1,'module'
s=s.replace(b,Path('psp-pace.js').read_text()+b)
s+='\n}\n'+preferences
player=Path('taal.js').read_text()+s
# 10.13+: GB-, GBC-, NES-, SNES-, DS- en 3DS-pagina als los module (formats + pagina)
f=Path('hh/formats.js').read_text().replace('export class','class').replace('export async function','async function').replace('export function','function')
m=Path('hh/main.js').read_text()
# 10.19: opschaling (ScaleFX, met de licentietekst van de maker) en de vier nieuwe consoles
fx=json.dumps([Path(f'hh/scalefx/scalefx-pass{i}.glsl').read_text() for i in range(5)])
u=Path('hh/upscale.js').read_text();assert u.count('SCALEFX_SOURCES')==1
r=Path('hh/retro.js').read_text();assert r.count('SKIN_LIST')==1
u=u.replace('SCALEFX_SOURCES',fx)
r=r.replace('SKIN_LIST',json.dumps({**skins,'portret':portret_for(('gb','nes','snes','nds','3ds'))},ensure_ascii=False,separators=(',',':')))
handheld=('// PocketFold 10.26 · GB, GBC, NES, SNES, DS en 3DS\n'+Path('screen.js').read_text()+Path('plaat.js').read_text()+f+'\n'+u+'\n'+r+'\n'+m)

# ---- samenstellen
dist=root/'dist'
if dist.exists():shutil.rmtree(dist)
shutil.copytree(root/'site',dist)
# extra/httpdocs/foldgba is de mapnaam van voor 10.24
for part,to in (('httpdocs/foldgba','httpdocs/pocketfold'),('httpdocs/pocketfold',)*2,('foldgba-private',)*2):
 if (extra/part).is_dir():shutil.copytree(extra/part,dist/to,dirs_exist_ok=True)
app=dist/'foldgba-private/app-v8'
# GPL: de wijzigingen aan de 3DS-motor staan op de server naast de motor zelf
for f in ('pf-engine.patch','pf-build.sh','pf-prelude.h'):shutil.copy(root/'engines/3ds'/f,dist/'httpdocs/pocketfold/pf10/3ds')
(app/'src/prefs123.mjs').write_text(preferences)
(app/'src/studio10.mjs').write_text(player)
(app/'src/handheld123.mjs').write_text(handheld)
# De GBA-skins staan in skins.mjs: laat ook daar weg waarvan de plaat er niet is
skins_file=app/'src/skins.mjs';t=skins_file.read_text();a='].map(([id, name, file, wide = false])'
assert t.count(a)==1,'skins.mjs'
images=sorted(p.name for p in (app/'src').glob('*.webp'))
skins_file.write_text(t.replace(a,'].filter(([, , file]) => '+json.dumps(images)+'.includes(file)).map(([id, name, file, wide = false])'))
missing=[f for f in (root/'engines/files.txt').read_text().split() if not (dist/f).exists()]
print('Done: dist/')
if missing:print(f'Note: {len(missing)} emulator files are missing, see engines/README.md:',*missing,sep='\n  ')
