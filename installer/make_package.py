"""Makes the downloads: PocketFold-Portable.zip (Windows program), PocketFold-Computer.zip (Mac, Linux and the Windows installer)
and PocketFold-Website.zip (to upload to a web host).
usage: python3 installer/make_package.py OUTPUT_FOLDER
Needs PHP and mcs (Mono) on the command line, and the emulator cores in extra/. Own artwork in extra/ is never packed."""
from pathlib import Path
import hashlib, json, re, shutil, subprocess, sys, tempfile, zipfile
here = Path(__file__).resolve().parent; root = here.parent
sys.path.insert(0, str(here / 'portable')); sys.dont_write_bytecode = True
import build as portable
out = Path(sys.argv[1]).resolve(); out.mkdir(parents=True, exist_ok=True)

def pack(folder, target):
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(folder.rglob('*')):
            if f.is_file(): z.write(f, f.relative_to(folder.parent))
    print(target.name, target.stat().st_size // 1024**2, 'MB', hashlib.sha256(target.read_bytes()).hexdigest())

with tempfile.TemporaryDirectory() as tmp:
    # A clean copy with only the listed emulator files
    work = Path(tmp) / 'work'
    for part in ('site', 'src', 'build', 'engines'): shutil.copytree(root / part, work / part)
    for line in (root / 'engines/SHA256SUMS').read_text().splitlines():
        digest, name = line.split(maxsplit=1); source = root / 'extra' / name
        if hashlib.sha256(source.read_bytes()).hexdigest() != digest: sys.exit(f'{name} is not the listed version')
        (work / 'extra' / name).parent.mkdir(parents=True, exist_ok=True); shutil.copy(source, work / 'extra' / name)
    if 'missing' in subprocess.run([sys.executable, 'build/build.py'], cwd=work, check=True, capture_output=True, text=True).stdout: sys.exit('Emulator files are missing')
    licenses = work / 'licenses'; shutil.copytree(root / 'licenses', licenses)
    shutil.copy(root / 'LICENSE', licenses / 'POCKETFOLD-LICENSE.txt'); shutil.copy(root / 'THIRD_PARTY.md', licenses); shutil.copy(root / 'engines/README.md', licenses / 'EMULATOR-SOURCES.md')

    web = Path(tmp) / 'PocketFold-Website'; shutil.copytree(work / 'dist', web); shutil.copytree(licenses, web / 'licenses')
    shutil.copy(here / 'READ ME website.txt', web / 'READ ME.txt')
    pack(web, out / 'PocketFold-Website.zip')

    pc = Path(tmp) / 'PocketFold'; app = pc / 'app'; site = app / 'site'
    shutil.copytree(work / 'dist', site); shutil.copytree(licenses, pc / 'licenses')
    for f in here.iterdir():
        if f.suffix in ('.ps1', '.ico') or f.name == 'server.py': shutil.copy(f, app)
        elif f.suffix in ('.bat', '.sh') or f.name == 'READ ME.txt': shutil.copy(f, pc)
    public = site / 'httpdocs/pocketfold'; private = site / 'foldgba-private/app-v8'
    api = (public / 'api.php').read_text()
    csp = re.search(r'Content-Security-Policy: (default-src [^"]+)"', (public / 'pf10/index.php').read_text())[1]
    files = re.search(r"~(\^\(\?:\(\?:src\|vendor\).*?\$)~D", api)[1]
    # The computer version has no PHP: keep what the small scripts print, and leave out the server pages
    (public / 'pf10/index.php').unlink()
    for f in (public / 'pf10').rglob('*.php'): f.write_bytes(subprocess.run(['php', f], check=True, capture_output=True).stdout)
    for f in (*public.glob('*.php'), public / 'index.html', private / 'admin.html', private / 'login.html'): f.unlink()
    shutil.rmtree(public / 'admin')
    text = {'.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json'}
    types = {**{k: v + '; charset=utf-8' for k, v in text.items()}, '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm'}
    answers = {'site': {'title': 'PocketFold', 'tagline': 'Jouw GBA-games. Klap open en speel.', 'defaults': {}, 'skin': None}}
    (app / 'local.json').write_text(json.dumps({'base': public.name, 'private': str(private.relative_to(site).as_posix()), 'csp': csp, 'files': files, 'types': types, 'answers': {k: json.dumps(v) for k, v in answers.items()}}, indent=1))
    pack(pc, out / 'PocketFold-Computer.zip')

    win = Path(tmp) / 'portable/PocketFold'; shutil.copytree(licenses, win / 'licenses'); portable.build(win)
    shutil.copytree(site, win / 'app/site'); shutil.copy(app / 'local.json', win / 'app')
    shutil.copy(here / 'portable/READ ME.txt', win)
    pack(win, out / 'PocketFold-Portable.zip')
