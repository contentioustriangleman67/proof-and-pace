"""Shared helpers for capture_screenshots.py:: serve the site and open it in headless Chrome with
offline routes for the KaTeX CDN and Google Fonts."""
import threading, functools, http.server, socketserver, pathlib

SITE = pathlib.Path(__file__).resolve().parent.parent
# Optional offline copies (npm i katex@0.19.1 @fontsource/jetbrains-mono inside tools/).
# If they are missing, the page simply loads KaTeX and fonts from the real CDNs.
TOOLING = pathlib.Path(__file__).resolve().parent / "node_modules"
PORT = 8765

def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(SITE))
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Quiet, directory=str(SITE))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

FONT_CSS = """
@font-face{font-family:'JetBrains Mono';font-weight:400;src:url(https://local.fonts/jbm-400.woff2) format('woff2');}
@font-face{font-family:'JetBrains Mono';font-weight:600;src:url(https://local.fonts/jbm-600.woff2) format('woff2');}
"""

def add_routes(context):
    if not (TOOLING / "katex").exists():
        return
    def katex(route):
        name = route.request.url.split("/dist/")[1]
        path = TOOLING / "katex" / "dist" / name
        route.fulfill(path=str(path)) if path.exists() else route.abort()
    context.route("**/cdn.jsdelivr.net/npm/katex@*/dist/**", katex)
    context.route("**/fonts.googleapis.com/**", lambda r: r.fulfill(body=FONT_CSS, content_type="text/css"))
    def local_font(route):
        w = "400" if "400" in route.request.url else "600"
        route.fulfill(path=str(TOOLING / f"@fontsource/jetbrains-mono/files/jetbrains-mono-latin-{w}-normal.woff2"))
    context.route("https://local.fonts/**", local_font)
    context.route("**/fonts.gstatic.com/**", lambda r: r.abort())
