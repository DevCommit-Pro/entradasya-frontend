"""Servidor auxiliar para capturas: página contenedora con iframe + imagen lenta.

El evento `load` de la ventana espera a la imagen, así Chrome headless toma la
captura después de `ms` milisegundos reales, cuando la app ya cargó sus datos.

Uso: python3 scripts/screenshot-server.py   (escucha en :5199)
"""
import html
import time
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PIXEL = bytes.fromhex(
    "89504e470d0a1a0a0000000d4948445200000001000000010806000000"
    "1f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4ff0000000049454e44ae426082"
)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(url.query)
        if url.path == "/sleep":
            time.sleep(int(q.get("ms", ["3000"])[0]) / 1000)
            self.send_response(200)
            self.send_header("Content-Type", "image/png")
            self.end_headers()
            self.wfile.write(PIXEL)
            return
        if url.path == "/wrap":
            target = html.escape(q["u"][0], quote=True)
            w, h, ms = q.get("w", ["1280"])[0], q.get("h", ["1600"])[0], q.get("ms", ["5000"])[0]
            body = f"""<!doctype html><html><body style="margin:0">
<iframe src="{target}" style="border:0;width:{w}px;height:{h}px;display:block"></iframe>
<img src="/sleep?ms={ms}" alt="" style="position:absolute;width:1px;height:1px;opacity:0">
</body></html>"""
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(body.encode())
            return
        self.send_response(404)
        self.end_headers()


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 5199), Handler).serve_forever()
