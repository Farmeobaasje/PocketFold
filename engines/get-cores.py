"""Copies the emulator cores from an unzipped PocketFold-Website to extra/ and checks them.
usage: python3 engines/get-cores.py PATH_TO/PocketFold-Website"""
from pathlib import Path
import hashlib, shutil, sys
here = Path(__file__).resolve().parent; source = Path(sys.argv[1]); target = here.parent / 'extra'
for line in (here / 'SHA256SUMS').read_text().splitlines():
    digest, name = line.split(maxsplit=1)
    if hashlib.sha256((source / name).read_bytes()).hexdigest() != digest: sys.exit(f'{name} is not the listed version')
    (target / name).parent.mkdir(parents=True, exist_ok=True); shutil.copy(source / name, target / name)
print('Done: extra/')
