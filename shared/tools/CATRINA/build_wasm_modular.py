from pathlib import Path
import subprocess,os,json,hashlib,re,time
R=Path(__file__).resolve().parents[1];B=R/'build';W=B/'wasm-modular';W.mkdir(parents=True,exist_ok=True)
config=json.loads((R/'tools/wasm-product.json').read_text())
names=config['modules'];files=[R/'fortran'/(n+'.f90') for n in names];source='\n'.join(p.read_text(encoding='utf-8') for p in files)
compiler=os.environ.get('LFORTRAN','lfortran');flags=['--fast','--no-fast-math','--skip-pass=inline_function_calls,promote_allocatable_to_nonallocatable']
# Each module has its own initializer and cached object. This avoids giant monolithic
# machine functions and makes subsequent UI changes rebuild only dependent modules.
LOG=R/'test-output/build-timing-events.jsonl';LOG.parent.mkdir(exist_ok=True)
build_started=time.perf_counter();build_id=time.strftime('%Y%m%dT%H%M%SZ',time.gmtime())
def event(stage,status,**data):
 with LOG.open('a') as f:f.write(json.dumps(dict(buildId=build_id,utc=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),stage=stage,status=status,**data))+'\n')
def run(cmd,stdout=None):
 cmd=[str(x) for x in cmd];started=time.perf_counter();event('command','start',command=cmd)
 try:
  result=subprocess.run(cmd,cwd=W,stdout=stdout,check=True)
 except BaseException as ex:
  event('command','failed',command=cmd,seconds=round(time.perf_counter()-started,3),error=str(ex));raise
 event('command','end',command=cmd,seconds=round(time.perf_counter()-started,3),exitCode=result.returncode)
event('build','start',flags=flags)
objects=[];prefix='';timings=[];module_keys={}
for i,(name,p) in enumerate(zip(names,files),1):
 text_source=p.read_text(encoding='utf-8')
 deps=[d.lower() for d in re.findall(r'^\s*use\s+(\w+)',text_source,re.M|re.I) if d.lower() in names]
 optimize_scene=name=='prame_scene'
 codegen_key='LLVM19-scene-O2-mod-v2' if optimize_scene else 'LLVM19-MIR-v1'
 key=hashlib.sha256((text_source+str(flags)+codegen_key+json.dumps({d:module_keys[d] for d in sorted(set(deps))},sort_keys=True)).encode()).hexdigest();module_keys[name]=key
 stamp=W/(name+'.sha');obj=W/(name+'.o');ir=W/(name+'.ll');mir=W/(name+'.mir');t=time.time()
 cached=stamp.exists() and stamp.read_text()==key and obj.exists() and (W/(name+'.mod')).exists()
 event('module','start',module=name,cacheHit=cached)
 if cached:
  print(f'[{i}/{len(names)}] cached {name}',flush=True)
 else:
  print(f'[{i}/{len(names)}] compiling {name}',flush=True)
  ir_stamp=W/(name+'.ir.sha')
  have_ir=ir.exists() and ir.stat().st_size>100 and ir_stamp.exists() and ir_stamp.read_text()==key
  if optimize_scene:
   # --show-llvm alone does not publish an updated .mod for downstream callers.
   # Compile the interface before producing the optimized presentation object.
   run([compiler,*flags,'--target=wasm32-unknown-emscripten','--separate-compilation','--rtlib','-I',W,'-J',W,'-c',p,'-o',obj])
  direct=None if have_ir or optimize_scene else subprocess.Popen([compiler,*flags,'--target=wasm32-unknown-emscripten','--separate-compilation','--rtlib','-I',str(W),'-J',str(W),'-c',str(p),'-o',str(obj)],cwd=W)
  direct_started=time.perf_counter()
  if direct is not None:event('direct-object','start',module=name)
  fallback=have_ir or optimize_scene
  while direct is not None and direct.poll() is None:
   if time.time()-t>45 and (W/(name+'.mod')).exists():
    direct.terminate();direct.wait();fallback=True;break
   time.sleep(.5)
  if direct is not None:event('direct-object','end',module=name,seconds=round(time.perf_counter()-direct_started,3),exitCode=direct.returncode,fallback=fallback)
  if not fallback and direct.returncode!=0:raise RuntimeError('Fortran module failed: '+name)
  if fallback:
   print('  '+('using IEEE-preserving LLVM 19 O2 for ' if optimize_scene else 'using bounded MIR code generation for ')+name,flush=True)
   if not have_ir:
    with ir.open('w') as stream:
     run([compiler,*flags,'--target=wasm32-unknown-emscripten','--separate-compilation','--rtlib','-I',W,'-J',W,'--show-llvm',p],stdout=stream)
    ir_stamp.write_text(key)
   text=ir.read_text()
   # These LLVM 21 attributes are optimization hints, not operations. Conservatively
   # omit them for the LLVM 19 reader, preserving all actual memory effects.
   pieces=re.split(r'("(?:[^"\\]|\\.)*")',text)
   start_hint=re.compile(r'(?<![\w@%.])(?:captures|memory|initializes)\(')
   for pi in range(0,len(pieces),2):
    segment=pieces[pi];chunks=[];cursor=0;last=0
    while True:
     match=start_hint.search(segment,cursor)
     if match is None:break
     end=match.end();depth=1
     while depth and end<len(segment):
      if segment[end]=='(':depth+=1
      elif segment[end]==')':depth-=1
      end+=1
     chunks.append(segment[last:match.start()]);last=end;cursor=end
    chunks.append(segment[last:]);pieces[pi]=''.join(chunks)
   text=''.join(pieces)
   text=text.replace('icmp samesign ','icmp ');ir.write_text(text)
   clean=W/(name+'-clean.ll')
   if optimize_scene:
    # Optimize the presentation rasterizer only. Floating-point reassociation is disabled.
    run(['opt-19','-passes=default<O2>','-S',ir,'-o',clean])
    run(['llc-19','-O2','-filetype=obj',clean,'-o',obj])
   else:
    run(['opt-19','-passes=strip','-S',ir,'-o',clean])
    # MIR needs names for internal functions, while unsafe IR block names must be
    # stripped. Restore deterministic names for the stripped, numeric globals only.
    parts=re.split(r'("(?:[^"\\]|\\.)*")',clean.read_text())
    for part in range(0,len(parts),2):
     parts[part]=re.sub(r'@(\d+)\b',lambda m:'@__catrina_internal_'+m.group(1),parts[part])
    clean.write_text(''.join(parts))
    run(['llc-19','-O2','-stop-before=wasm-reg-stackify',clean,'-o',mir])
    run(['llc-19','-O2','-start-after=wasm-reg-stackify','-filetype=obj',mir,'-o',obj])
  stamp.write_text(key)
 objects.append(obj);timings.append({'module':name,'seconds':round(time.time()-t,2),'cacheHit':cached,'meaning':'cache validation' if cached else 'module compilation including fallback'})
 event('module','end',**timings[-1])
runtime=Path(compiler).resolve().parents[1]/'share/lfortran/lib/lfortran_runtime_wasm_emcc.o'
exports=sorted(set(re.findall(r'(?:function|subroutine)\s+(native_\w+)\([^\n]*\)[^\n]*bind\(c\)',source,re.I)))
target=B/'modular-engine.js'
run(['emcc',*objects,runtime,'-O0','--no-entry','-sSINGLE_FILE=1','-sMODULARIZE=1','-sEXPORT_NAME=R2FortranModule','-sWASM_ASYNC_COMPILATION=1','-sALLOW_MEMORY_GROWTH=1','-sENVIRONMENT=web,node','-sSTACK_SIZE=8388608','-sINITIAL_MEMORY=134217728','-sEXPORTED_RUNTIME_METHODS='+json.dumps(['HEAPU8','HEAP32','HEAPF64']),'-sEXPORTED_FUNCTIONS='+json.dumps(['_'+n for n in exports]+['_malloc','_free']),'-o',target])
# Publish locally only after all module objects and the final link succeeded.
(R/'native-engine.js').write_bytes(target.read_bytes())
(R/'build-info.json').write_text(json.dumps({'application':config['application'],'base':config['base'],'sourceSha256':hashlib.sha256(source.encode()).hexdigest(),'generatedSha256':hashlib.sha256(target.read_bytes()).hexdigest(),'compiler':subprocess.check_output([compiler,'--version'],text=True).strip(),'exports':exports,'flags':flags,'emscriptenOptimization':'-O0','codegenRoute':'cached separate Fortran modules; LLVM21 direct with bounded LLVM19 MIR fallback; prame_scene uses LLVM19 O2',
 'presentationCodegen':{'module':'prame_scene','pipeline':'default<O2>','floatingPointFlag':'--no-fast-math','optVersion':subprocess.check_output(['opt-19','--version'],text=True).splitlines()[0],'llcVersion':subprocess.check_output(['llc-19','--version'],text=True).splitlines()[0]},'moduleTimings':timings},indent=2))
(R/'test-output/modular-build.json').write_text(json.dumps(timings,indent=2));event('build','end',seconds=round(time.perf_counter()-build_started,3),allModulesCached=all(x['cacheHit'] for x in timings))
if config['r2BuildInfoJs']:(R/'build-info.js').write_text('window.R2_FORTRAN_BUILD_INFO='+json.dumps(json.loads((R/'build-info.json').read_text()))+';\n')
print('PASS modular Fortran/WebAssembly build',flush=True)
