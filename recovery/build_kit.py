"""Run from the repository root with the frozen payload commit as the argument."""
from pathlib import Path
import json, hashlib, subprocess, sys, zipfile
import missy_transfer as m

out=Path(__file__).resolve().parent
commit=subprocess.check_output(["git","rev-parse","--verify",sys.argv[1]+"^{commit}"],text=True).strip()
tree=subprocess.check_output(["git","ls-tree","-rz",commit]).decode().split("\0")
manifest=json.loads(Path("SHA256SUMS.json").read_bytes())
runtime=set(manifest)|{"SHA256SUMS.json"}
extras=set("build.py build_font.py font-codes.json example-profile.json README.md VERSIONS.md DEPENDENCY_LOCK.json SCENARIO_CATALOGUE.json LICENSE build-info.js build-info.json native-engine.js browser-host.js missy-calm-v1.txt".split())
files={}
for entry in filter(None,tree):
    fields,name=entry.split("\t",1)
    if name not in runtime and name not in extras and not name.startswith(("dependencies/","fortran/","tests/","examples/","licenses/","bibliography/")):
        continue
    if any(p.startswith(".") or p in ("__pycache__","node_modules") for p in name.split("/")):
        continue
    mode,kind,oid=fields.split()
    path=m.safe(Path.cwd(),name)
    data=path.read_bytes()
    if kind!="blob" or mode not in ("100644","100755") or hashlib.sha1(b"blob %d\0"%len(data)+data).hexdigest()!=oid:
        raise ValueError("File differs from the frozen Git tree: "+name)
    info=m.describe(path)
    if name in manifest and info["sha256"]!=manifest[name]:
        raise ValueError("Manifest mismatch: "+name)
    files[name]=info
if not runtime.issubset(files) or len(set(k.casefold() for k in files))!=len(files):
    raise ValueError("Missing or duplicate paths")
pins={}
for key,names in [("runtime",runtime),("complete",files.keys())]:
    subset={k:files[k] for k in sorted(names)}
    payload=dict(profile=key,commit=commit,block=m.BLOCK,files=subset)
    raw=json.dumps(payload,sort_keys=True,separators=(",",":")).encode()
    pins[key]=m.sha(raw)
    (out/f"repair-{key}.json").write_bytes(raw)
    print(key,len(subset),sum(v["size"] for v in subset.values()))
(out/"release.py").write_text("PINS = "+repr(pins)+"\n",encoding="utf-8")
kit=out/"MISSY-Recovery.zip"
with zipfile.ZipFile(kit,"w",zipfile.ZIP_DEFLATED) as z:
    for name in ("missy_transfer.py","release.py","repair-runtime.json","repair-complete.json","README.md","Start-Recovery.ps1"):
        z.write(out/("README-python-kit.md" if name=="README.md" else name),name)
with zipfile.ZipFile(kit) as z:
    if z.testzip(): raise ValueError("Bad kit")
print(kit.stat().st_size,m.sha(kit.read_bytes()))
