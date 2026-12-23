#!/usr/bin/env python3
"""PocketFold on this computer: a small web server for http://localhost only. For Mac and Linux; Windows uses server.ps1."""
import http.server, json, re, sys, urllib.parse, urllib.request, webbrowser
from pathlib import Path

here = Path(__file__).resolve().parent
conf = json.loads((here / 'local.json').read_text(encoding='utf-8'))
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8642
base = f"/{conf['base']}/"
public, private = here / 'site/httpdocs' / conf['base'], here / 'site' / conf['private']
# Games and saves belong to this exact address, so the port never changes by itself.
url = f'http://localhost:{port}{base}'

class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *args): pass
    def send(self, code, kind, body, headers=()):
        self.send_response(code)
        for k, v in (('Content-Type', kind), ('Content-Length', str(len(body))), ('Cache-Control', 'no-cache'), ('X-Content-Type-Options', 'nosniff'), *headers): self.send_header(k, v)
        self.end_headers()
        if self.command != 'HEAD': self.wfile.write(body)
    def do_GET(self):
        length = int(self.headers.get('Content-Length') or 0)
        if length: self.rfile.read(length)
        parts = urllib.parse.urlsplit(self.path)
        path, query = urllib.parse.unquote(parts.path), urllib.parse.parse_qs(parts.query)
        file, kind, headers = None, None, []
        if path == '/pocketfold-local': return self.send(200, 'text/plain', b'PocketFold')
        if not path.startswith(base): return self.send(302, 'text/plain', b'', [('Location', url)])
        name = path[len(base):]
        if name in ('', 'index.php'): file = private / 'index.html'
        elif name in ('pf10/', 'pf10/index.php'):
            file = private / 'player10.html'
            headers = [('Cross-Origin-Opener-Policy', 'same-origin'), ('Cross-Origin-Embedder-Policy', 'require-corp'), ('Referrer-Policy', 'no-referrer'), ('Content-Security-Policy', conf['csp'])]
        elif name == 'api.php':
            route, asked = query.get('route', [''])[0], query.get('name', [''])[0]
            if route == 'page': file = private / 'index.html'
            elif route != 'file': return self.send(200, 'application/json; charset=utf-8', conf['answers'].get(route, '{}').encode())
            elif re.search(conf['files'], asked): file = private / asked
        elif not re.search(r'\.\.|\\|:', name):
            file = public / name
            if name.startswith('pf10/'): headers.append(('Cross-Origin-Resource-Policy', 'same-origin'))
            # These were PHP files; the package holds their output.
            if name.endswith('.php'): kind = 'text/javascript; charset=utf-8'; headers.append(('Cross-Origin-Embedder-Policy', 'require-corp'))
        if not file or not file.is_file(): return self.send(404, 'text/plain', b'Not found')
        self.send(200, kind or conf['types'].get(file.suffix.lower(), 'application/octet-stream'), file.read_bytes(), headers)
    do_HEAD = do_POST = do_GET

class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True

try: server = Server(('localhost', port), Handler)
except OSError:
    try: running = urllib.request.urlopen(f'http://localhost:{port}/pocketfold-local', timeout=5).read() == b'PocketFold'
    except OSError: running = False
    if not running: sys.exit(f'Port {port} is used by another program. Close that program and start PocketFold again.')
    webbrowser.open(url); sys.exit()
print(f'PocketFold is running at {url}\nKeep this window open while you play. Press Ctrl+C to stop.')
webbrowser.open(url)
try: server.serve_forever()
except KeyboardInterrupt: pass
