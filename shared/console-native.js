'use strict';
window.MissyConsoleNative = function (moduleId, engine, afterNavigate, beforeChecks) {
  const storySurface = moduleId === 'catrina' && new URLSearchParams(window.location.search).has('console-story')
    ? document.getElementById('display') : null;
  let surfaceReleased = false;
  const destinations = window.MissyNativeDestinations[moduleId];
  const runs = ['healthy','cooling','led','noise'];
  let reading = {run:'healthy',well:1,cycle:1};
  // A visit retains its own pose even when a later visit orbits the same scene.
  const visits = new Map(), latestPose = new Map();
  let currentVisit = null, currentId = null, pendingVisit = null, pendingRequest = null;
  const poseBuffer = engine._malloc(9 * Float64Array.BYTES_PER_ELEMENT);
  function savePose(keepVisit) {
    if (!currentId || !poseBuffer || !engine._native_console_camera(0,poseBuffer)) return;
    const start = poseBuffer / Float64Array.BYTES_PER_ELEMENT;
    const pose = engine.HEAPF64.slice(start,start+9);
    latestPose.set(currentId,pose);
    if (keepVisit && currentVisit !== null) visits.set(currentVisit,{id:currentId,pose});
  }
  function restorePose(id,visit) {
    const saved = visits.get(visit);
    const pose = saved?.id === id ? saved.pose : latestPose.get(id);
    if (poseBuffer && pose) {
      engine.HEAPF64.set(pose,poseBuffer/Float64Array.BYTES_PER_ELEMENT);
      engine._native_console_camera(1,poseBuffer);
    }
    currentVisit=visit; currentId=id;
  }
  addEventListener('keydown',event=>{
    if(engine._native_editing?.() || event.key!=='Backspace' || event.altKey || event.ctrlKey || event.metaKey ||
       event.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
    event.preventDefault();parent.postMessage({type:'shell-back',exact:event.shiftKey},'*');
  });
  let pending = null, reported = 0, visible = false;
  function location(id,request=null,painted=false) { parent.postMessage({type:'shell-location',id,request,painted},'*'); }
  let bootPhase=null, generation=0, queued=false, budget=0;
  // Only R2 startup needs additional turns. One bounded batch per task lets
  // input, cancellation and paints run without waiting a frame per batch.
  const turns=moduleId==='r2' && typeof MessageChannel==='function' ? new MessageChannel() : null;
  if(turns)turns.port1.onmessage=event=>{
    queued=false;
    if(event.data!==generation || !pending || document.hidden || window.frameElement?.hidden)return;
    poll();
  };
  addEventListener('message', event => {
    if (event.source !== parent || !event.data) return;
    const d = event.data;
    if (d.type === 'shell-run') {
      visible = !!d.visible;
      // The independent story retains its Fortran framebuffer, playback and
      // visit state even while another workspace is active. Release only the
      // hidden presentation surface (3840 × 2160 × 4 bytes). Opening the menu
      // or pausing a scene keeps this iframe visible and its pixels intact.
      if (storySurface) {
        if (!visible && window.frameElement?.hidden && storySurface.width > 1) {
          storySurface.width = 1;
          storySurface.height = 1;
          surfaceReleased = true;
        } else if (visible && surfaceReleased && !pending) {
          // A normal destination already repaints, including paused scenes.
          // Also cover a direct reveal with no intervening destination event.
          afterNavigate();
          surfaceReleased = false;
        }
      }
    }
    if (d.type === 'shell-restore-reading' && runs.includes(d.run) &&
        [1,2].includes(d.well) && Number.isInteger(d.cycle) && d.cycle>=1 && d.cycle<=45)
      reading = {run:d.run,well:d.well,cycle:d.cycle};
    if (d.type === 'shell-save-view') {
      if(d.visit===currentVisit)savePose(!d.discard);
      if(d.discard)visits.delete(d.visit);
    }
    if (d.type === 'shell-destination') {
      pending = destinations.find(item => item.id === d.id) || null;
      bootPhase=null;
      generation++;
      budget=128; // Beyond this bound the ordinary animation loop retains control.
      pendingVisit = Number.isSafeInteger(d.visit)?d.visit:null;
      pendingRequest = d.request ?? null;
    }
  });
  return poll;
  function poll() {
    if (pending && queued) return true;
    if (!visible && !pending) return;
    if (pending) {
      let result = engine._native_console_view(pending.code);
      if (result === 0 && moduleId === 'r2') {
        // Use the native bootstrap's fixed tick and readiness checks. Yield
        // between indivisible ticks so input can interrupt a pending destination.
        engine._native_status(poseBuffer);
        const phase=engine.HEAP32[poseBuffer/4];
        if(phase!==bootPhase){
          bootPhase=phase;
          if(phase===-1)beforeChecks?.();
          parent.postMessage({type:'shell-nav-progress',request:pendingRequest,id:pending.id,
            message:phase===-2?'Preparing the normal reference run and structure data':'Running instrument component checks'},'*');
        }
        const deadline = performance.now() + 4;
        for (let i = 0; i < 4 && result === 0; i++) {
          engine._native_tick(80);
          result = engine._native_console_view(pending.code);
          if (performance.now() >= deadline) break;
        }
      }
      if (result === 0) {
        if(turns && budget>0 && !document.hidden && !window.frameElement?.hidden){
          budget--;
          queued=true;
          turns.port2.postMessage(generation);
        }
        return true;
      }
      const target = pending;
      pending = null;
      if (result === 1) {
        if (moduleId === 'r2' && target.id === 'thermal') {
          engine._native_inspect_cycle(runs.indexOf(reading.run),reading.well,reading.cycle);
          parent.postMessage({type:'shell-reading',request:pendingRequest,...reading},'*');
        }
        restorePose(target.id,pendingVisit);
        afterNavigate();
        surfaceReleased = false;
        reported = engine._native_console_location();
        const accepted=pendingRequest;
        requestAnimationFrame(()=>location(target.id,accepted,true));
      } else {
        const previous = destinations.find(item => item.code === engine._native_console_location());
        reported = engine._native_console_location();
        parent.postMessage({type:'shell-navigation-error',id:target.id,request:pendingRequest,previous:previous?.id,
          message:result===-2?'Finish the active run before changing its setup.':'Native startup checks failed.'},'*');
      }
      return true;
    }
    const current = engine._native_console_location();
    if (current !== reported) {
      reported = current;
      const item = destinations.find(entry => entry.code === current);
      if (item) location(item.id);
    }
  };
};
