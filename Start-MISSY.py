"""Serve the extracted offline site on this computer only. Python 3.8+."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import os
import re

class SiteHandler(SimpleHTTPRequestHandler):
    # The installer requests one bounded interval at a time. Leave ordinary
    # requests, directories and unsupported multi-range requests to Python.
    def send_head(self):
        self.remaining = None
        match = re.fullmatch(r'bytes=([0-9]{1,18})-([0-9]{0,18})',
                             self.headers.get('Range', '').strip())
        path = self.translate_path(self.path)
        if not match or 'If-Range' in self.headers or not os.path.isfile(path):
            return super().send_head()
        try:
            stream = open(path, 'rb')
        except OSError:
            self.send_error(404, 'File not found')
            return None
        try:
            size = os.fstat(stream.fileno()).st_size
            start = int(match[1])
            end = min(int(match[2]), size - 1) if match[2] else size - 1
            if start > end:
                stream.close()
                self.send_response(416)
                self.send_header('Content-Range', f'bytes */{size}')
                self.send_header('Content-Length', '0')
                self.end_headers()
                return None
            stream.seek(start)
            self.remaining = end - start + 1
            self.send_response(206)
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Type', self.guess_type(path))
            self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
            self.send_header('Content-Length', str(self.remaining))
            self.end_headers()
            return stream
        except Exception:
            stream.close()
            raise

    def copyfile(self, source, outputfile):
        try:
            if self.remaining is None:
                return super().copyfile(source, outputfile)
            while self.remaining:
                data = source.read(min(self.remaining, 65536))
                if not data:
                    raise OSError('File changed during transfer')
                outputfile.write(data)
                self.remaining -= len(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            # Pausing or closing the browser cancels in-flight transfers.
            self.close_connection = True

class SiteServer(ThreadingHTTPServer):
    request_queue_size = 128

if __name__ == "__main__":
    folder = Path(__file__).resolve().parent
    site = folder / 'candidate' if (folder / 'candidate' / 'console.html').is_file() else folder
    if not (site / 'console.html').is_file():
        raise SystemExit('Place this file next to the candidate folder or the extracted console.html.')
    handler = partial(SiteHandler, directory=str(site))
    with SiteServer(('127.0.0.1', 8038), handler) as server:
        print('Open http://127.0.0.1:8038/console.html', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


