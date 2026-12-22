"""Exercise partial HTTP reads and single-block repair without an external connection."""
import http.server, tempfile, threading, re
from pathlib import Path
import missy_transfer as m

data = bytes(range(256))*600
requests = []

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        a,b = map(int,re.findall(r"\d+",self.headers["Range"]))
        requests.append((a,b))
        self.send_response(206)
        self.send_header("Content-Range",f"bytes {a}-{b}/{len(data)}")
        self.send_header("Content-Length",str(b-a+1))
        self.end_headers()
        self.wfile.write(data[a:a+12345] if len(requests)==1 else data[a:b+1])

with tempfile.TemporaryDirectory() as td, http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url = ["http://127.0.0.1:"+str(server.server_port)]
    source,target = Path(td)/"source",Path(td)/"target"
    source.write_bytes(data)
    info = m.describe(source)
    m.Transfer().file(target,[], "sample",info,url,False)
    assert requests[1][0]==12345 and target.read_bytes()==data
    damaged=bytearray(data)
    damaged[70000]^=1
    source.write_bytes(damaged)
    target.unlink()
    m.Transfer().file(target,[source],"sample",info,url,True)
    assert len(requests)==3 and requests[-1]==(65536,131071) and target.read_bytes()==data
    server.shutdown()
    print("Verified resume and isolated repair")
