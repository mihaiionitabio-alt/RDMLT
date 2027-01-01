/* SPDX-License-Identifier: GPL-3.0-only */

'use strict';



// Platform operations shared by the R2 and CATRINA Fortran hosts.

function missyReceipt(items,retained,unit,stage){
 const receipt={stage,submitted:items.length,retained,unit,items:items.map(({name,status})=>({name,status}))};
 const button=document.createElement('button');
 button.type='button';button.textContent='Save receipt (JSON)';
 button.onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'}));
  link.download='MISSY-'+stage+'-receipt.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 };
 return button;
}
window.MissyBrowser = Object.freeze({
  // Called only after a native refusal. Explain demonstrable field errors
  // using parse_profile (R2) and profile_ok (CATRINA) integer bounds.
  profileIssue(bytes,workspace) {
    if(bytes.length>262144)return '';
    let profile;
    try{profile=JSON.parse(new TextDecoder().decode(bytes));}catch{return '';}
    if(!profile||typeof profile!=='object')return '';
    const formats=workspace==='r2'?['missy-native-profile/1','missy-native-profile/2','missy-native-profile/3']:['catrina-prame-profile/1'];
    if(!formats.includes(profile.format))return '';
    for(const [field,maximum] of [['seed',999999],['runs',workspace==='r2'?20:8]]){
      if(!Object.hasOwn(profile,field)){
        if(workspace==='r2')return 'Missing profile field '+field+'.';
        continue;
      }
      const value=profile[field];
      if(!Number.isInteger(value)||value<1||value>maximum)
        return 'Profile field '+field+' must be a whole number from 1 to '+maximum+'.';
    }
    return '';
  },

  importReceipt(items,retained) {
    const dlg=document.createElement('dialog'), title=document.createElement('h2'), list=document.createElement('ol'), ok=document.createElement('button');
    dlg.id='import-receipt';
    dlg.style.cssText='max-width:min(90vw,54em);max-height:78vh;overflow:auto;background:#201728;color:#fff4ea;border:2px solid #d5a5cc;border-radius:20px;padding:1.6em;font:clamp(17px,1vw,32px)/1.45 system-ui;overflow-wrap:anywhere';
    title.textContent=items.length+' selected · '+retained+' runs in history';
    dlg.setAttribute('aria-label',title.textContent);
    for(const {name,status} of items){
      const li=document.createElement('li');li.textContent=name+' — '+status;list.append(li);
    }
    ok.textContent='Close';ok.style.cssText='font:inherit;border:0;border-radius:2em;padding:.35em 1.4em;background:#ffbc91;color:#160f19;cursor:pointer;position:sticky;bottom:0';
    ok.onclick=()=>dlg.close();dlg.onclose=()=>{dlg.remove();document.getElementById('display')?.focus();};
    const save=missyReceipt(items,retained,'runs','import');
    save.style.cssText=ok.style.cssText+';margin-right:1em';dlg.append(title,list,save,ok);document.body.append(dlg);dlg.showModal();
  },

  load() {

    return R2FortranModule({print() {}, printErr(message) { console.warn(message); }});

  },

  bindCycleInspector(engine, canvas, status, resultField) {
    if (parent === window || new URLSearchParams(location.search).get('cycle-inspector') !== '1') {
      status.remove();
      return;
    }
    const runs = ['healthy', 'cooling', 'led', 'noise'];
    const names = ['Healthy', 'Cooling lag', 'Dim LED', 'Detector noise'];
    const toolbar = document.createElement('div');
    toolbar.className = 'cycle-inspector-controls';
    toolbar.setAttribute('role','group');
    toolbar.setAttribute('aria-label','Linked cycle navigation');
    status.replaceWith(toolbar);
    toolbar.append(status);
    document.body.classList.add('linked-cycle-view');
    status.id = 'cycle-selection-status';
    status.setAttribute('role','status');

    let selection, requested;
    let limit = 45;
    let pending = [];
    let playing = false;
    const speeds = [0.5,1,2,4];
    function activeCycle() {
      return pending.length ? pending[pending.length-1] : requested?.cycle;
    }
    function step(offset) {
      if (!requested) return;
      const cycle = activeCycle() + offset;
      if (cycle < 1 || cycle > limit) return;
      pending.push(cycle);
      updateButtons();
      parent.postMessage({type:'missy-step-cycle',run:requested.run,well:requested.well,cycle},'*');
    }
    function makeButton(id, label, onClick) {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = id;
      button.textContent = label;
      button.disabled = true;
      button.addEventListener('click',onClick);
      toolbar.append(button);
      return button;
    }
    const previous = makeButton('cycle-previous','Previous cycle',() => step(-1));
    const next = makeButton('cycle-next','Next cycle',() => step(1));
    function playbackCommand(action) {
      if (!requested) return;
      const message = {type:'missy-playback-command',action,run:requested.run,well:requested.well};
      if (action === 'speed') message.speed = Number(speed.value);
      parent.postMessage(message,'*');
    }
    const playback = makeButton('cycle-playback','Play',() => playbackCommand(playing ? 'pause' : 'play'));
    const speedLabel = document.createElement('label');
    speedLabel.htmlFor = 'cycle-speed';
    speedLabel.append('Speed ');
    const speed = document.createElement('select');
    speed.id = 'cycle-speed';
    for (const rate of speeds) speed.add(new Option(rate+(rate === 1 ? ' cycle/s' : ' cycles/s'),String(rate)));
    speed.value = '1';
    speed.disabled = true;
    speed.addEventListener('change',() => playbackCommand('speed'));
    speedLabel.append(speed);
    toolbar.append(speedLabel);
    function updateButtons() {
      playback.disabled = !requested;
      speed.disabled = !requested;
      playback.textContent = playing ? 'Pause' : status.dataset.state === 'unavailable' ? 'Retry' : activeCycle() >= limit ? 'Replay' : 'Play';
      playback.dataset.playing = String(playing);
      previous.disabled = !requested || activeCycle() <= 1;
      next.disabled = !requested || activeCycle() >= limit;
    }
    window.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (event.target === speed || (event.target !== canvas && !toolbar.contains(event.target))) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    },true);
    window.addEventListener('message', event => {
      if (event.source !== parent) return;
      if (event.data?.type === 'missy-playback-state') {
        if (typeof event.data.playing !== 'boolean' || !speeds.includes(event.data.speed)) return;
        playing = event.data.playing;
        speed.value = String(event.data.speed);
        status.setAttribute('aria-live', playing ? 'off' : 'polite');
        updateButtons();
        return;
      }
      if (event.data?.type !== 'missy-inspect-cycle') return;
      const {run, well, cycle} = event.data;
      const cycleLimit = event.data.cycleLimit ?? 45;
      if (!Number.isInteger(cycleLimit) || cycleLimit<1 || cycleLimit>45 || cycle>cycleLimit) return;
      const runIndex = runs.indexOf(run);
      if (runIndex < 0 || ![1,2].includes(well) || !Number.isInteger(cycle) || cycle < 1 || cycle > 45) return;
      const ack = requested?.run === run && requested.well === well ? pending.indexOf(cycle) : -1;
      pending = ack < 0 ? [] : pending.slice(ack+1);
      requested = {run,well,cycle};
      limit = cycleLimit;
      const result = engine._native_inspect_cycle(runIndex,well,cycle);
      const thermal = resultField === 'thermalSamples';
      const valid = thermal ? Number.isSafeInteger(result) && result > 0 : Number.isFinite(result) && result >= 0;
      const context = 'Simulated '+names[runIndex]+' | Well A0'+well+' | Cycle '+cycle+' / '+cycleLimit;
      if (!valid) {
        pending = [];
        status.dataset.state = 'unavailable';
        updateButtons();
        const frame = selection
          ? 'Stale frame · '+names[runs.indexOf(selection.run)]+' / A0'+selection.well+' / Cycle '+selection.cycle
          : 'No confirmed frame';
        status.textContent = context+' | '+(thermal ? 'Thermal trace' : 'Fluorescence reading')+' unavailable. Frame was not updated. '+frame+'.';
        parent.postMessage({type:'missy-cycle-unavailable',run,well,cycle},'*');
        return;
      }
      MissyBrowser.blit(engine,canvas);
      selection = {run,well,cycle};
      Object.assign(status.dataset,{state:'current',run,well:String(well),cycle:String(cycle)});
      updateButtons();
      status.dataset[resultField] = String(result);
      const readout = thermal
        ? result+' samples in the repeated thermal segment. Solid: reference block. Dashed: '+(well===1?'A01 reference tube.':'A02 scenario tube.')
        : 'Fluorescence '+result.toFixed(3)+' detector units';
      status.textContent = context+' | '+readout;
      if (run === 'cooling') {
        status.append(document.createElement('br'),
          'R2 models the cooling lag. CATRINA uses the same fluorescence curve for both wells in this simulation.');
      } else if (run === 'led' && !thermal) {
        // CATRINA prepare_investigation applies optical gain above a 50-unit dark background.
        const darkBackground = 50;
        status.append(document.createElement('br'),
          'Signal above the '+darkBackground+'-unit background: '+(result-darkBackground).toFixed(3)+
          ' detector units. A02 has half the optical gain of A01.');
      }
      parent.postMessage({type:'missy-cycle-rendered',run,well,cycle,...(thermal?{}:{fluorescence:result})},'*');
    });
    parent.postMessage({type:'missy-inspector-ready'},'*');
  },

  input(engine, bytes, entry) {

    const pointer = engine._malloc(Math.max(1, bytes.length));

    try {

      engine.HEAPU8.set(bytes, pointer);

      return engine[entry](pointer, bytes.length);

    } finally {

      engine._free(pointer);

    }

  },

  bytes(engine) {

    const pointer = engine._native_output();

    return engine.HEAPU8.slice(pointer, pointer + engine._native_output_size());

  },

  // MISSY run bucket: every export the engine produces is also offered to the shell, so a run
  // generated in one module can be handed to another without a manual download and re-upload.
  shareExport(name, bytes, generatedSource=null) {
    try {
      if (parent === window || !/[.]rdmlt$/i.test(name)) return;
      const copy = bytes.slice().buffer;
      parent.postMessage({type: 'shell-runs-exported', name, bytes: copy, count: 1, generatedSource}, '*', [copy]);
    } catch (e) { /* the bucket is best-effort; the download below still happens */ }
  },

  download(engine, decoder, original=null) {

    const pointer = engine._native_filename();

    const length = engine._native_filename_size();

    const name = decoder.decode(engine.HEAPU8.subarray(pointer, pointer + length));

    const payload = this.bytes(engine);
    // The container can be repacked. The shell checks the actual run and SOP
    // against this frame's immutable original for the selected generated slot.
    this.shareExport(name, payload, original);
    const blob = new Blob([payload], {type: 'application/octet-stream'});

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download = name;

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 4000);

  },

  blit(engine, canvas) {

    const pointer = engine._native_render();

    const w = engine._native_frame_width();

    const h = engine._native_frame_height();

    if (canvas.width !== w) canvas.width = w;

    if (canvas.height !== h) canvas.height = h;

    const rgba = new Uint8ClampedArray(engine.HEAPU8.buffer, pointer, w * h * 4);

    // R2 and CATRINA paint opaque full frames. Their native rasterizers
    // have already composited translucent overlay colors. Preserve normal
    // alpha handling for export canvases and other presentation surfaces.
    // Each native blit replaces every pixel in one call. Let compatible
    // compositors present that frame without extra queued display buffers.
    const options = canvas.id === 'display' && parent !== self &&
      /[?&](?:console-story|console-host)(?:&|$)/.test(location.search)
      ? {alpha:false,desynchronized:true} : undefined;
    canvas.getContext('2d',options).putImageData(new ImageData(rgba, w, h), 0, 0);
    if(canvas.hasAttribute('data-read-lens'))canvas.dispatchEvent(new Event('missy-frame'));

  },

  bindCanvas(engine, canvas, requests, cssPickRadius = 0) {

    function event(kind, e, value = 0) {

      const rect = canvas.getBoundingClientRect();

      const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);

      const left = rect.left + (rect.width - canvas.width * scale) / 2;

      const top = rect.top + (rect.height - canvas.height * scale) / 2;

      if (!(scale > 0)) return;
      if (kind === 1 && cssPickRadius > 0) value = Math.ceil(cssPickRadius / scale);
      engine._native_event(kind, (e.clientX - left) / scale, (e.clientY - top) / scale, value);

      requests();

    }

    canvas.addEventListener('pointerdown', e => {

      canvas.focus();

      canvas.setPointerCapture(e.pointerId);

      event(1, e);

    });

    canvas.addEventListener('pointermove', e => event(2, e));

    canvas.addEventListener('pointerup', e => {

      event(3, e);

      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);

    });

    canvas.addEventListener('wheel', e => {

      e.preventDefault();

      event(6, e, e.deltaY);

    }, {passive: false});

  },

  bindResize(engine) {

    const resize = () => engine._native_event(5, window.innerWidth, window.innerHeight, 0);

    window.addEventListener('resize', resize);

    resize();

  },

});

