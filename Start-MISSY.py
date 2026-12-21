"""Serve the extracted offline site on this computer only. Python 3.8+."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

class SiteServer(ThreadingHTTPServer):
    request_queue_size = 128

if __name__ == "__main__":
    folder = Path(__file__).resolve().parent
    site = folder / 'candidate' if (folder / 'candidate' / 'console.html').is_file() else folder
    if not (site / 'console.html').is_file():
        raise SystemExit('Place this file next to the candidate folder or the extracted console.html.')
    handler = partial(SimpleHTTPRequestHandler, directory=str(site))
    with SiteServer(('127.0.0.1', 8027), handler) as server:
        print('Open http://127.0.0.1:8027/console.html', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


