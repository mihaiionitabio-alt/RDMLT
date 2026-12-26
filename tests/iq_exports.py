"""4K browser regression for IXO IQ. Run with Python and Playwright Chromium.
Exports are written under output/playwright. No original laboratory files required.
"""
from pathlib import Path
import re, json, hashlib, zipfile, http.server,threading,functools,sys,csv,io,os,base64,gzip
from playwright.sync_api import sync_playwright
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1]
out=root/'output'/'playwright'
out.mkdir(parents=True,exist_ok=True)
class Local(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
class Server(http.server.ThreadingHTTPServer):request_queue_size=128
srv=Server(('127.0.0.1',0),functools.partial(Local,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=os.getenv('LIVE') or 'http://127.0.0.1:%s/'%srv.server_port
pw=sync_playwright().start()
b=pw.chromium.launch(headless=True)
c=b.new_context(viewport=dict(width=3840,height=2160),service_workers="block",accept_downloads=True)
p=c.new_page();p.set_default_timeout(20000)
errors=[]
def err(e):print('ERROR',str(e)[:280],e.stack[:450]);errors.append(str(e))
p.on('pageerror',err)
p.on('response',lambda r:print('bad response',r.status,r.url[:96]) if r.status>=400 else None)
def shot(name):p.screenshot(path=out/(name+'.png'))
def tab(n):
 f.get_by_role('button',name=re.compile('^'+str(n)+r'\s+·')).first.click()
 p.wait_for_timeout(200)
 print('tab',n)
def dl(loc):
 with p.expect_download(timeout=60000) as ev:
  loc.click();p.wait_for_timeout(300)
  status=loc.locator('..').inner_text()[-134:]
  if 'ready' not in status: print('status',status)
 d=ev.value
 path=out/d.suggested_filename;d.save_as(path)
 print('download',path.name,path.stat().st_size)
 return path
def start():

 p.goto(url+'console.html',wait_until='domcontentloaded',timeout=70000)
 p.locator('#loading').wait_for(state='hidden',timeout=95000)
 assert p.locator('#page-files').count()==0
 p.get_by_role('button',name='Menu',exact=True).first.click()
 for group,name in [('modules','MISSY IXO IQ'),('destinations','Load 4 IXO demos')]:
  loc=p.locator('#'+group).get_by_role('button',name=name,exact=True);loc.focus();p.keyboard.press('Enter');p.wait_for_timeout(400)
 p.locator('#loading').wait_for(state='hidden',timeout=75000)
 global f
 # A warmed workspace may use a blob URL. Wait for the visible IQ document by its contents.
 for _ in range(600):
  group=[a for a in p.frames if a!=p.main_frame and a.get_by_text('Four embedded runs:',exact=False).first.is_visible() and a.frame_element().is_visible()]
  if group:break
  p.wait_for_timeout(100)
 assert len(group)==1,[a.url[:100] for a in p.frames]
 f=group[0]
 f.get_by_text('Four embedded runs:',exact=False).first.wait_for(timeout=45000)
 f.get_by_text('Close walkthrough',exact=True).first.click()
 assert f.locator('#runsBody tr').count()==4

def check_files(control,expected,training=True):
 paths=[dl(control.get_by_role('button',name=k,exact=True)) for k in ['SVG','PNG','CSV']]
 svg,png,cs=paths;art=svg.read_bytes()
 assert b'<image' not in art and b'NaN' not in art and b'undefined' not in art
 assert ET.fromstring(art).tag.endswith('svg')
 assert png.read_bytes().startswith(b'\x89PNG') and png.stat().st_size>5000
 rows=list(csv.reader(io.StringIO(cs.read_text('utf-8-sig'))))
 assert len(rows)>1 and (expected is None or len(rows)==expected+1),(len(rows),expected)
 assert all(len(r)==len(rows[0]) for r in rows)
 if training:assert b'PRACTICE ONLY' in art and 'practice' in rows[1][0].lower()
 return rows
def bundle_test(n,practice,selector='#runsCard'):
 path=dl(f.locator(selector+' .iq-bundle'))
 with zipfile.ZipFile(path) as z:
  assert z.testzip() is None
  files=z.namelist()
  assert len(files)==len(set(files))
  info=json.loads(z.read('analysis.json'));print(info)
  assert info['runs']==n and ('PRACTICE' in info['scope'])==practice
  assert not any(k.endswith(('.html','.js','.ixo')) for k in files)
  for row in csv.DictReader(io.StringIO(z.read('manifest.csv').decode())):
   if row['kind']=='generated export':assert row['sha256']==hashlib.sha256(z.read(row['file'])).hexdigest()
  for name in files:
   if name.endswith('.svg'):
    data=z.read(name)
    assert b'NaN' not in data and b'undefined' not in data and b'<image' not in data
    ET.fromstring(data)
    assert len(z.read(name[:-3]+'png'))>5000 and len(z.read(name[:-3]+'csv'))>90
  for key,rows in [('per_well_metrics',96*n),('qc_summary',n)]:
   assert len(list(csv.DictReader(io.StringIO(z.read(('practice_' if practice else '')+key+'.csv').decode()))))==rows
  assert len(files)==(56 if n==4 else 23)
  assert len([x for x in files if x.startswith('instruments/') and x.endswith('.svg')])==(4 if n==4 else 2)
  assert info['well']==('A2' if n==4 else 'A1')
  for nm in files:
   if not nm.endswith('-amplification.csv'): continue
   subset=list(csv.DictReader(io.StringIO(z.read(nm).decode())))
   assert len(subset)==45 and all(r['well']==info['well'] for r in subset)
   assert [float(r['cycle']) for r in subset]==list(range(1,46))
  print('ZIP verified',len(files),'entries',path.stat().st_size)
def full():
 start()
 tab(3);shot('results')
 tab(5);shot('curves')
 bars=f.locator('#curveCard .iq-exports')
 a=check_files(bars.nth(0),45)
 m=check_files(bars.nth(1),None)
 assert len(m)>10 and float(a[1][-1])==1612.47412109375
 f.locator('#wellSel').select_option(value='1')
 f.locator('#qc-interactive').check()
 assert f.locator('#curveCard .qc-plot svg:visible').count()==2
 shot('interactive')
 a2=check_files(bars.nth(0),45)
 assert a2[1][4]=='A2' and a2[1][-1]!=a[1][-1]
 check_files(bars.nth(1),None)
 tab(6)
 check_files(f.locator('#plateCard .iq-exports'),96)
 f.locator('#plateMetric').select_option(value='tmp')
 check_files(f.locator('#plateCard .iq-exports'),96)
 tab(4)
 trends=f.locator('#trendCard .iq-exports')
 assert trends.count()==4
 check_files(trends.nth(0),2)
 check_files(trends.nth(1),2)
 f.locator('#qc-trend-device').select_option(index=2)
 assert trends.count()==2
 tab(5);f.locator('#qc-interactive').uncheck()
 tab(4);shot('trends')
 check_files(trends.nth(0),2)
 check_files(trends.nth(1),2)
 tab(7)
 bundle_test(4,True,'#dlCard')
 tab(5)
 p.set_viewport_size(dict(width=1366,height=768))
 p.wait_for_timeout(450)
 shot('laptop')
 assert f.evaluate('''() => [...document.querySelectorAll('#curveCard .iq-exports button')].every(b=>{
  const r=b.getBoundingClientRect();return r.width && r.bottom<=document.querySelector('.qc-footer').getBoundingClientRect().top
 })''')
 assert f.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 p.set_viewport_size(dict(width=3840,height=2160))
 tab(4)
 f.get_by_text('Open chart console',exact=True).first.click()
 p.wait_for_timeout(650)

 check_files(f.locator('.qc-graph-stage:visible .iq-exports'),None)
 assert not errors
def upload():
 start()
 f.get_by_role('button',name='Exit training',exact=True).first.click()
 assert f.locator('#qc-training-banner').is_hidden()
 html=next((root/'lightcycler').glob('*.html')).read_text('utf8')
 name,b64=json.loads(re.search(r'(?:var|const) demoPayloads\s*=\s*(\[\[.*?\]\])',html)[1])[0]
 data=gzip.decompress(base64.b64decode(b64))
 # Local-only XML fixture. Additional trailing whitespace distinguishes the import from the four pinned demo files.
 fixture=dict(name='UPLOAD_TEST.ixo',mimeType='application/xml',buffer=data+b'\r\n')
 f.get_by_role('checkbox',name=re.compile('Review files before analysis')).uncheck()
 f.locator('#file').set_input_files(fixture)
 f.get_by_role('button',name='Read the files',exact=True).first.click()
 p.wait_for_timeout(1700)
 f.locator('#runsBody tr').filter(has_text='UPLOAD_TEST.ixo').first.wait_for(state='attached')
 tab(3)
 assert 'UPLOAD_TEST.ixo' in f.locator('#runsBody').inner_text()
 shot('upload-results')
 bundle_test(1,False)
 tab(5)
 shot('upload-curves')
 for i in [0,1]:
  rows=check_files(f.locator('#curveCard .iq-exports').nth(i),None,False)
  assert rows[1][1]=='UPLOAD_TEST.ixo' and rows[1][2]==hashlib.sha256(fixture['buffer']).hexdigest()
  assert rows[1][0].startswith('MISSY IXO IQ')
 assert not errors

try:
 if 'upload' not in sys.argv:full()
 if 'training' not in sys.argv:upload()
 print('PASS 3840 x 2160')
except Exception:
 shot('failure')
 for frame in p.frames:
  if frame.locator('#runsBody').count():print(frame.locator('body').inner_text()[:480])
 raise
finally:b.close();pw.stop();srv.shutdown()
