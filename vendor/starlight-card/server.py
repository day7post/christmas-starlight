import http.server
import json
import os
import socketserver
import sys
import urllib.parse
import webbrowser

PORT = int(os.environ.get("PORT", "8765"))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PHOTOS_DIR = os.path.join(BASE_DIR, "photos")
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".avif"}


class TreeHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/photos":
            items = []
            if os.path.isdir(PHOTOS_DIR):
                names = sorted(os.listdir(PHOTOS_DIR))
                for name in names:
                    ext = os.path.splitext(name)[1].lower()
                    full = os.path.join(PHOTOS_DIR, name)
                    if ext in IMAGE_EXTS and os.path.isfile(full):
                        items.append({
                            "name": name,
                            "url": "/photos/" + urllib.parse.quote(name),
                        })
            body = json.dumps(items, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    os.makedirs(PHOTOS_DIR, exist_ok=True)
    with ReusableTCPServer(("127.0.0.1", PORT), TreeHandler) as httpd:
        url = f"http://127.0.0.1:{httpd.server_address[1]}/"
        print(f"Starlight Tree running at {url}")
        print(f"Drop local images into: {PHOTOS_DIR}")
        if "--open" in sys.argv[1:]:
            webbrowser.open(url)
        httpd.serve_forever()
