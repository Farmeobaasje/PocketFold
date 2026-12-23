from pathlib import Path
src=Path(__file__).parent
b=(src/'DejaVuSans.ttf').read_bytes()
(src/'pf_data.inc').write_text('\n'.join(','.join(map(str,b[i:i+48]))+',' for i in range(0,len(b),48)))
