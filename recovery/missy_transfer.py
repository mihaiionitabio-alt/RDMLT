"""MISSY verified installer. Python 3.10+ standard library, no administrator rights."""
import argparse, contextlib, hashlib, http.client, json, os, random, re
import shutil, subprocess, sys, threading, time, uuid
from pathlib import Path, PureWindowsPath
from urllib.parse import quote
from urllib.request import Request, urlopen
from urllib.error import HTTPError

BLOCK = 65536
PAGES = "https://mihaiionitabio-alt.github.io/RDMLT/"
RAW = "https://raw.githubusercontent.com/mihaiionitabio-alt/RDMLT/"
HERE = Path(__file__).resolve().parent
DEFAULT = Path.home() / "MISSY-Offline"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def safe(root, name):
    parts = name.split("/")
    if any(p in ("", ".", "..") or p.endswith((" ", ".")) or
           re.search(r'[\\:<>"|?*\x00-\x1f]', p) or
           (os.path.isreserved(p) if hasattr(os.path, "isreserved")
            else PureWindowsPath(p).is_reserved()) for p in parts):
        raise ValueError(f"Invalid release path {name!r}")
    path = root.joinpath(*parts)
    if path.resolve() != path or path.is_symlink():
        raise ValueError(f"Linked path {name!r}")
    return path


def describe(path):
    digest, blocks, size = hashlib.sha256(), [], 0
    with path.open("rb") as src:
        while chunk := src.read(BLOCK):
            digest.update(chunk)
            blocks.append(sha(chunk))
            size += len(chunk)
    return dict(size=size, sha256=digest.hexdigest(), blocks=blocks)


def read_index(profile):
    from release import PINS
    data = (HERE / ("repair-" + profile + ".json")).read_bytes()
    if sha(data) != PINS[profile]:
        raise ValueError("Repair index differs from this installer. Re-extract the original kit.")
    meta = json.loads(data)
    if (meta["block"] != BLOCK or meta["profile"] != profile or
            not (meta.get("build")=="OI15.37-P10ab" and meta.get("local_only") and meta["commit"] is None) and
            not re.fullmatch("[0-9a-f]{40}", meta["commit"] or "")):
        raise ValueError("Unsupported index")
    return meta, PINS[profile]


def verify(site, files, stop=None):
    """Check release bytes including the launcher's separate decoded HTML digest."""
    if not site or not site.is_dir():
        raise ValueError("No installed copy in this folder")
    for name, info in files.items():
        if stop and stop.is_set():
            raise InterruptedError("Paused")
        f = safe(site, name)
        if not f.is_file() or f.stat().st_size != info["size"] or describe(f) != info:
            raise ValueError("Missing or damaged file: " + name)
    manifest = json.loads((site / "SHA256SUMS.json").read_bytes())
    if any(files.get(k, {}).get("sha256") != v for k, v in manifest.items()):
        raise ValueError("Website and repair manifests disagree")
    script = (site / "investigations/blind-assets/console-document.js").read_text(encoding="utf-8")
    html = json.JSONDecoder().raw_decode(script.split("=", 1)[1])[0].encode()
    loader = (site / "investigations/console-handoff.js").read_text(encoding="utf-8")
    if sha(html) != manifest["investigations/missy/index.html"] or "const digest='" + sha(html) + "'" not in loader:
        raise ValueError("MISSY launcher and embedded document disagree")


@contextlib.contextmanager
def lock(home):
    home.mkdir(parents=True, exist_ok=True)
    with safe(home, "install.lock").open("a+b") as f:
        try:
            if os.name == "nt":
                import msvcrt
                f.seek(0)
                msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise RuntimeError("Another installer is using this folder") from exc
        yield


def current(home):
    path = safe(home, "active.json")
    if not path.exists():
        return None, {}
    state = json.loads(path.read_bytes())
    if not re.fullmatch(r"sites/[a-f0-9]{32}", state["site"]):
        raise ValueError("Invalid installation pointer")
    return safe(home, state["site"]), state


def matching(paths, offset, length, digest):
    for p in paths:
        if p.is_file():
            with p.open("rb") as f:
                f.seek(offset)
                data = f.read(length)
            if len(data) == length and sha(data) == digest:
                return data
    return None


class Transfer:
    def __init__(self, report=print, stop=None, offline=False):
        self.report = report
        self.stop = stop or threading.Event()
        self.offline = offline
        self.count = self.received = self.retries = self.fixed = 0
        self.start = time.monotonic()
        self.last = 0
        self.total = 0

    def check(self):
        if self.stop.is_set():
            raise InterruptedError("Paused. Resume with the same folder and kit.")

    def show(self, text, force=False):
        now = time.monotonic()
        if force or now - self.last > .35:
            self.last = now
            speed = self.received / max(.1, now - self.start)
            eta = f"{(self.total-self.count)/speed/60:.1f} min" if speed else "—"
            self.report(f"{self.count:,} / {self.total:,} bytes verified  ·  {speed/1024:.1f} KiB/s  ·  "
                        f"ETA {eta}\n{self.retries} retries  ·  {self.fixed} blocks recovered\n{text}")

    def receive(self, url, offset, end, size):
        req = Request(url, headers={"Range": f"bytes={offset}-{end-1}",
                                    "Accept-Encoding": "identity"})
        r = urlopen(req, timeout=60)
        try:
            if r.headers.get("Content-Encoding", "identity").lower() != "identity":
                raise ValueError("Unexpected content encoding")
            if r.status == 206:
                if r.headers.get("Content-Range") != f"bytes {offset}-{end-1}/{size}":
                    raise ValueError("Wrong byte range")
            elif r.status == 200:
                # A non-range host can still supply an intact file. Never append its prefix.
                if int(r.headers.get("Content-Length", size)) != size:
                    raise ValueError("Different file size")
                skip = offset
                while skip:
                    self.check()
                    chunk = r.read1(min(BLOCK, skip))
                    if not chunk:
                        raise EOFError("Short prefix")
                    skip -= len(chunk)
                    self.received += len(chunk)
            else:
                raise ValueError("Unexpected response")
            return r
        except BaseException:
            r.close()
            raise

    def download(self, name, urls, output, info, first, limit, repair):
        """One range per contiguous gap. Keep partial bytes in the unserved work file."""
        if self.offline:
            raise RuntimeError(f"Offline source missing {name} at byte {first * BLOCK}. Add a mirror.")
        size = info["size"]
        end = min(limit * BLOCK, size)
        i, attempt = first, 0
        while i < limit:
            self.check()
            start = i * BLOCK
            offset = output.seek(0, 2)
            if not start <= offset < min(start + BLOCK, size):
                output.truncate(start)
                offset = start
            try:
                url = urls[min(attempt // 2, len(urls)-1)]
                self.show(f"Connecting · {name} · byte {offset:,}")
                with self.receive(url, offset, end, size) as r:
                    while i < limit:
                        start = i * BLOCK
                        boundary = min(start + BLOCK, size)
                        output.seek(offset)
                        while offset < boundary:
                            self.check()
                            data = r.read1(min(8192, boundary-offset))
                            if not data:
                                raise EOFError("Transfer interrupted")
                            if output.write(data) != len(data):
                                raise RuntimeError("Short disk write")
                            offset += len(data)
                            self.received += len(data)
                            self.show(f"{name} · byte {offset:,}")
                        output.seek(start)
                        if sha(output.read(boundary-start)) != info["blocks"][i]:
                            output.truncate(start)
                            raise ValueError("Block checksum mismatch")
                        os.fsync(output.fileno())
                        self.fixed += int(repair)
                        self.count += boundary-start
                        i += 1
                        attempt = 0
            except InterruptedError:
                raise
            except (OSError, EOFError, http.client.HTTPException, ValueError) as err:
                if isinstance(err, HTTPError):
                    err.close()
                if getattr(err, "errno", None) in (13, 28, 30):
                    raise
                attempt += 1
                if isinstance(err, ValueError) or getattr(err, "code", 0) in (403,404,416):
                    attempt = max(attempt, 2)
                if attempt >= 6:
                    raise RuntimeError(f"{name} at byte {i*BLOCK}: {err}. Progress saved. Resume later.") from err
                self.retries += 1
                delay = min(32, 2 ** (attempt-1)) + random.random()
                self.show(f"{name} · {err} · retry in {delay:.1f} s", True)
                self.stop.wait(delay)

    def file(self, target, sources, name, info, urls, repair):
        target.parent.mkdir(parents=True, exist_ok=True)
        size = info["size"]
        blocks = info["blocks"]
        # The staging file is append-only except for discarding invalid data.
        with target.open("r+b" if target.exists() else "w+b", buffering=0) as f:
            i = 0
            while i < len(blocks):
                self.check()
                start = i*BLOCK
                length = min(BLOCK, size-start)
                f.seek(start)
                saved = f.read(length)
                if len(saved) == length and sha(saved) == blocks[i]:
                    self.count += length
                    i += 1
                    continue
                if len(saved) == length:
                    f.truncate(start)
                data = matching(sources, start, length, blocks[i])
                if data is not None:
                    f.seek(start)
                    if f.write(data) != length:
                        raise RuntimeError("Short disk write")
                    self.count += length
                    self.fixed += int(repair and not matching(sources[:1], start, length, blocks[i]))
                    i += 1
                else:
                    limit = i+1
                    while limit < len(blocks):
                        self.check()
                        pos = limit*BLOCK
                        if matching(sources, pos, min(BLOCK, size-pos), blocks[limit]) is not None:
                            break
                        limit += 1
                    self.download(name, urls, f, info, i, limit, repair)
                    i = limit
                self.show(name)
            f.truncate(size)
            os.fsync(f.fileno())

    def run(self, home, profile, mirrors=(), check_only=False):
        meta, pin = read_index(profile)
        local = meta.get("local_only", False)
        if local:
            self.offline = True
            if not mirrors and (HERE.parent/"console.html").is_file():
                mirrors = [HERE.parent]
        files = meta["files"]
        self.total = sum(v["size"] for v in files.values())
        home = home.resolve()
        with lock(home):
            active, previous = current(home)
            self.show("Checking installed files", True)
            if check_only:
                verify(active, files, self.stop)
                self.report(f"Verified {len(files)} files · {active}")
                return active
            if active and previous.get("pin") == pin:
                try:
                    verify(active, files, self.stop)
                except ValueError as exc:
                    self.report(str(exc))
                else:
                    self.report(f"Already verified · {active} · no download needed")
                    return active
            stage = safe(home, "work/" + pin)
            stage.mkdir(parents=True, exist_ok=True)
            roots = ([active] if active else []) + [p.resolve() for p in mirrors]
            if any(p == stage or stage in p.parents or p in stage.parents for p in roots):
                raise ValueError("Select the folder containing console.html as your mirror")
            existing = {p.relative_to(stage).as_posix() for p in stage.rglob("*") if not p.is_dir()}
            if existing - files.keys():
                raise ValueError("Unexpected files in staging area")
            required = sum(max(0, v["size"] - (safe(stage,k).stat().st_size if k in existing else 0))
                           for k,v in files.items())
            if shutil.disk_usage(home).free < required + 8*1024*1024:
                raise RuntimeError("Insufficient free space for a separate, verified copy")
            for name, info in files.items():
                self.check()
                # This scoped browser inventory excludes the kit containing it.
                if local and name == "recovery/manifest.json":
                    target = safe(stage,name)
                    target.parent.mkdir(exist_ok=True)
                    target.write_bytes(meta["inventory"].encode())
                    self.count += info["size"]
                    continue
                encoded = quote(name)
                urls = [] if local else [PAGES + encoded + "?release=" + meta["commit"],
                        RAW + meta["commit"] + "/" + encoded]
                self.file(safe(stage,name), [safe(p,name) for p in roots], name, info, urls, bool(active))
            self.show("Checking every file and the MISSY analysis launcher", True)
            verify(stage, files, self.stop)
            self.check()
            dest = "sites/" + uuid.uuid4().hex
            location = safe(home, dest)
            location.parent.mkdir(exist_ok=True)
            os.replace(stage, location)
            state = dict(site=dest, previous=previous.get("site"), pin=pin, profile=profile)
            temp = safe(home, "pointer-" + uuid.uuid4().hex + ".tmp")
            with temp.open("x", encoding="utf-8") as f:
                json.dump(state, f)
                f.flush()
                os.fsync(f.fileno())
            os.replace(temp, home/"active.json")
            self.show(f"Ready · {location}", True)
            return location


def launch(home):
    # Use a fixed origin for browser storage. Never silently open a different running site.
    import socket, webbrowser
    home = home.resolve()
    with lock(home):
        site, state = current(home)
        if not site:
            raise ValueError("Install a verified copy first")
        meta, pin = read_index(state["profile"])
        if pin != state["pin"]:
            raise ValueError("Use the matching installer for this build or install the update first.")
        verify(site, meta["files"])
        with socket.socket() as test:
            try:
                test.bind(("127.0.0.1",8038))
            except OSError as err:
                raise RuntimeError("Port 8038 is busy. Close the previous MISSY server and try again.") from err
        proc = subprocess.Popen([sys.executable,"-I",str(site/"Start-MISSY.py")],cwd=site)
        for _ in range(60):
            time.sleep(.1)
            if proc.poll() is not None:
                raise RuntimeError("Server stopped before startup")
            try:
                with socket.create_connection(("127.0.0.1",8038),timeout=.3):
                    break
            except OSError:
                continue
        else:
            proc.terminate()
            raise RuntimeError("Local server did not start")
        webbrowser.open("http://127.0.0.1:8038/console.html")
        return proc


def gui(home):
    import tkinter as tk
    from tkinter import ttk, filedialog
    import queue
    root = tk.Tk()
    root.title("MISSY  ·  Offline installation")
    root.geometry("770x545")
    root.minsize(630,510)
    root.configure(bg="#140d18")
    panel = tk.Frame(root,bg="#140d18",padx=24,pady=16)
    panel.pack(fill="both",expand=True)
    def label(text="",size=11,color="#f2ecf5",**kw):
        w = tk.Label(panel,text=text,bg="#140d18",fg=color,justify="left",
                     anchor="w",font=("Segoe UI",size),wraplength=665,**kw)
        w.pack(fill="x",pady=3)
        return w
    label("MISSY  /  Offline installation",19,"#ffb477")
    label("Install or resume in the same folder. A verified update keeps your previous copy.")
    dest = tk.StringVar(value=str(home))
    profile = tk.StringVar(value="runtime")
    controls = []
    def row():
        w = tk.Frame(panel,bg="#140d18")
        w.pack(fill="x",pady=6)
        return w
    def button(box,text,fn,primary=False):
        w = tk.Button(box,text=text,command=fn,bg="#ffb477" if primary else "#ceb0dc",
                      fg="#170e19",relief="flat",padx=11,pady=6,font=("Segoe UI",10))
        w.pack(side="left",padx=(0,8))
        controls.append(w)
        return w
    def choose():
        value = filedialog.askdirectory(title="Choose a dedicated installation folder")
        if value:
            dest.set(value)
    folder = row()
    button(folder,"Folder",choose)
    entry = ttk.Entry(folder,textvariable=dest)
    entry.pack(side="left",fill="x",expand=True)
    controls.append(entry)
    profiles = row()
    for key,caption in [("runtime","Runtime"),("complete","Complete · includes development files")]:
        mb = sum(f["size"] for f in read_index(key)[0]["files"].values())/1e6
        w = tk.Radiobutton(profiles,text=f"{caption}  {mb:.1f} MB",variable=profile,value=key,
                           bg="#140d18",fg="#f2ecf5",selectcolor="#493051",font=("Segoe UI",10))
        w.pack(side="left",padx=(0,13))
        controls.append(w)
    label("For USB repair, select the folder containing console.html. No network is used.",10,"#86e2d7")
    events = queue.Queue()
    stop = threading.Event()
    running = False
    process = None
    status = tk.StringVar(value="Ready. A new copy needs free disk space.")
    def start(mode):
        nonlocal running
        if running:
            return
        if not dest.get().strip():
            status.set("Choose an installation folder.")
            return
        path, kind = Path(dest.get()).expanduser(), profile.get()
        mirrors = []
        if mode in ("usb","reuse") or (mode=="install" and read_index(kind)[0].get("local_only") and not (HERE.parent/"console.html").is_file()):
            folder = filedialog.askdirectory(title="Choose an extracted MISSY website")
            if not folder:
                return
            mirrors.append(Path(folder))
        running = True
        stop.clear()
        progress["value"] = 0
        for w in controls:
            w.config(state="disabled")
        pause.config(state="normal" if mode!="open" else "disabled")
        status.set("Checking files…")
        def work():
            nonlocal process
            try:
                if mode=="open":
                    process = launch(path)
                    events.put(("Local site running on port 8038. Close this installer to stop it.",100))
                else:
                    def report(message):
                        events.put((message,100*job.count/max(1,job.total)))
                    job = Transfer(report,stop,mode=="usb")
                    job.run(path,kind,mirrors,mode=="verify")
                    events.put((None,100))
            except Exception as e:
                events.put((str(e),None))
            finally:
                events.put((None,None))
        threading.Thread(target=work,daemon=True).start()
    actions = row()
    button(actions,"Install / Resume",lambda:start("install"),True)
    button(actions,"Verify",lambda:start("verify"))
    if not read_index("runtime")[0].get("local_only"):
        button(actions,"Repair online",lambda:start("install"))
    button(actions,"Repair from USB",lambda:start("usb"))
    pause = button(actions,"Pause",stop.set)
    pause.config(state="disabled")
    controls.remove(pause)
    other = row()
    if not read_index("runtime")[0].get("local_only"):
        button(other,"Reuse local files + download gaps",lambda:start("reuse"))
    button(other,"Open installed version",lambda:start("open"),True)
    progress = ttk.Progressbar(panel,maximum=100)
    progress.pack(fill="x",pady=10)
    label(textvariable=status,size=10,color="#94ece0")
    def poll():
        nonlocal running
        while not events.empty():
            msg, percent = events.get()
            if msg is not None:
                status.set(msg)
            if percent is not None:
                progress["value"] = percent
            if msg is None and percent is None:
                running = False
                for w in controls:
                    w.config(state="normal")
                pause.config(state="disabled")
        root.after(100,poll)
    def close():
        if running:
            stop.set()
            status.set("Pausing after the current read. Your downloaded bytes will be kept.")
            root.after(200,close)
            return
        if process and process.poll() is None:
            process.terminate()
        root.destroy()
    root.protocol("WM_DELETE_WINDOW",close)
    poll()
    root.mainloop()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",nargs="?",choices=["gui","install","verify","repair","open"],default="gui")
    parser.add_argument("--home",type=Path,default=DEFAULT)
    parser.add_argument("--profile",choices=["runtime","complete"],default="runtime")
    parser.add_argument("--mirror",action="append",type=Path,default=[])
    parser.add_argument("--offline",action="store_true")
    args = parser.parse_args()
    if args.action=="gui":
        gui(args.home)
    elif args.action=="open":
        proc = launch(args.home)
        try:
            proc.wait()
        finally:
            proc.terminate()
    else:
        Transfer(offline=args.offline).run(args.home,args.profile,args.mirror,args.action=="verify")


if __name__=="__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("Paused. Repeat the command to resume.")
    except Exception as e:
        sys.exit(str(e))
