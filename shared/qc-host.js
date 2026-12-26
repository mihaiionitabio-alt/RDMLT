/* SPDX-License-Identifier: GPL-3.0-only */
'use strict';
(() => {
  const button = document.getElementById('qc-open');
  const dialog = document.getElementById('qc-dialog');
  const frame = dialog.querySelector('iframe');
  const notice = dialog.querySelector('[role=status]');
  const target=location.protocol==='file:'?'*':location.origin;
  let ready=false, pending=false, request=0, deadline;
  function settle(message){
    clearTimeout(deadline);
    pending=false;
    frame.style.visibility='';
    frame.setAttribute('aria-busy','false');
    notice.textContent=message;
  }
  function waitForReply(message,ms){
    clearTimeout(deadline);
    pending=true;
    notice.textContent=message;
    frame.setAttribute('aria-busy','true');
    deadline=setTimeout(()=>{
      if(ready)frame.contentWindow.postMessage({type:'missy-qc-cancel',request},target);
      request++;
      settle('Run history timed out. Close and reopen this panel to retry.');
    },ms);
  }
  function collect(token){
    if(token!==request||!dialog.open||!pending)return;
    try{
      const engine=window.NativeTransport?.engine;
      const snapshot=engine?._native_history_archive??engine?._native_history_export;
      if(!snapshot?.()){
        settle('Load RDMLt files below or finish a run in the workbench.');
        return;
      }
      const bytes=MissyBrowser.bytes(engine).buffer;
      frame.contentWindow.postMessage({type:'missy-qc-archive',request:token,name:'MISSY-history.zip',bytes},target,[bytes]);
      waitForReply('Reading run history…',120000);
    }catch(error){settle('Could not collect run history. '+String(error.message||error));}
  }
  function refresh(){
    if(!ready||!dialog.open||pending)return;
    const token=++request;
    frame.style.visibility='hidden';
    waitForReply('Collecting run history…',120000);
    // Let the browser paint the status before the native snapshot.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!dialog.open&&token===request)settle('');
      else collect(token);
    }));
  }
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow || (target!=='*'&&event.origin!==target))return;
    const data=event.data;
    if(data?.type==='missy-qc-ready'&&!ready){
      ready=true;
      settle('');
      refresh();
    }
    if(data?.type==='missy-qc-close'&&dialog.open)dialog.close();
    if(!pending||data?.request!==request)return;
    if(data.type==='missy-qc-read')settle(data.count+' run(s) read from the workbench.');
    if(data.type==='missy-qc-failed')settle('Could not read run history. '+String(data.message));
  });
  button.addEventListener('click',()=>{
    dialog.showModal();
    if(pending)return;
    if(ready){refresh();return;}
    frame.style.visibility='hidden';
    waitForReply('Opening the control panel…',30000);
    frame.src=frame.dataset.src;
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    // close is asynchronous. Do not steal focus from the next operator action.
    if (!dialog.open && document.activeElement === document.body) button.focus();
  });
})();
