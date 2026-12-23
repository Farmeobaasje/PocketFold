#!/usr/bin/env python3
"""Builds the Windows program for the portable version.
usage: python3 installer/portable/build.py OUTPUT_FOLDER
Needs the C# compiler of Mono (mcs). Downloads two packages from nuget.org and checks them."""
from pathlib import Path
import hashlib, io, shutil, subprocess, sys, tempfile, urllib.request, zipfile
here = Path(__file__).resolve().parent
PACKAGES = {
    'microsoft.web.webview2/1.0.2903.40': 'ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74',
    'microsoft.netframework.referenceassemblies.net48/1.0.3': '8a7e348538e7eb91351696911689f49e3d4f63f8bab517432bbe159b8b1104a2',
}

def fetch(package, digest):
    name, version = package.split('/')
    data = urllib.request.urlopen(f'https://api.nuget.org/v3-flatcontainer/{package}/{name}.{version}.nupkg').read()
    if hashlib.sha256(data).hexdigest() != digest: sys.exit(f'{package} is not the listed version')
    return zipfile.ZipFile(io.BytesIO(data))

def build(out):
    """Puts PocketFold.exe in out, and the WebView2 files in out/app and out/licenses."""
    if not shutil.which('mcs'): sys.exit('The C# compiler mcs is missing (package mono-mcs)')
    app, licenses = out / 'app', out / 'licenses'
    for folder in (app, licenses): folder.mkdir(parents=True, exist_ok=True)
    webview, framework = (fetch(*p) for p in PACKAGES.items())
    for dll in ('Core', 'WinForms'):
        (app / f'Microsoft.Web.WebView2.{dll}.dll').write_bytes(webview.read(f'lib/net462/Microsoft.Web.WebView2.{dll}.dll'))
    for cpu in ('x64', 'x86', 'arm64'):
        (app / cpu).mkdir(exist_ok=True)
        (app / cpu / 'WebView2Loader.dll').write_bytes(webview.read(f'runtimes/win-{cpu}/native/WebView2Loader.dll'))
    (licenses / 'WEBVIEW2-LICENSE.txt').write_bytes(webview.read('LICENSE.txt'))
    with tempfile.TemporaryDirectory() as tmp:
        references = list(app.glob('*.dll'))
        for name in ('mscorlib', 'System', 'System.Core', 'System.Drawing', 'System.Windows.Forms', 'System.Web.Extensions'):
            references.append(Path(framework.extract(f'build/.NETFramework/v4.8/{name}.dll', tmp)))
        subprocess.run(['mcs', '-nostdlib', '-noconfig', '-optimize', '-target:winexe', f'-win32icon:{here.parent / "pocketfold.ico"}',
                        f'-out:{out / "PocketFold.exe"}', *(f'-r:{r}' for r in references), str(here / 'PocketFold.cs'), str(here / 'Server.cs')], check=True)

if __name__ == '__main__': build(Path(sys.argv[1]).resolve())
