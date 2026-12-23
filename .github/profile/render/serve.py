"""Serve render.html and save the frames it draws.

    python .github/profile/render/serve.py path/to/frames [port]
"""
import http.server
import re
import sys
from functools import partial
from pathlib import Path

HERE, FRAMES = Path(__file__).resolve().parent, Path(sys.argv[1])
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8792


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_PUT(self):
        name = self.path.removeprefix("/frames/")
        ok = re.fullmatch(r"[a-z0-9-]+\.png", name)
        body = self.rfile.read(int(self.headers["Content-Length"]))
        if ok:
            (FRAMES / name).write_bytes(body)
        self.send_response(204 if ok else 400)
        self.end_headers()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


http.server.ThreadingHTTPServer(("127.0.0.1", PORT), partial(Handler, directory=str(HERE))).serve_forever()
