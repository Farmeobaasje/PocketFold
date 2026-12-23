"""Repack EmulatorJS 7z core files as plain deflate ZIPs (same file names inside).
usage: repack-cores.py OUTDIR CORE.data..."""
import sys, os, zipfile, tempfile, py7zr
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for src in sys.argv[2:]:
    with tempfile.TemporaryDirectory() as t:
        with py7zr.SevenZipFile(src) as z:
            names = z.getnames()
            z.extractall(t)
        dst = os.path.join(out, os.path.basename(src))
        with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            for n in sorted(names):
                p = os.path.join(t, n)
                if os.path.isfile(p):
                    z.write(p, n)
        print(os.path.basename(src), os.path.getsize(src), '->', os.path.getsize(dst), sorted(names))
