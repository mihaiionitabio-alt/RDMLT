/* SPDX-License-Identifier: GPL-3.0-only */
'use strict';
// The console owns the only visible tool strip. Keep the existing reader
// controllers active so native scale, coordinates and inputs stay in sync.
window.MissyNativeFooter = function(engine, canvas, state, setAudio) {
  const paint = () => MissyBrowser.blit(engine,canvas);
  const bar = document.getElementById('review-tools');
  const port = document.getElementById('native-viewport');
  const reader = document.getElementById('native-reader');
  const select = document.getElementById('read-scale');
  if (parent===self || !bar || !reader || !select || !port ||
      !window.frameElement?.matches('#stage > iframe')) return paint;
  const buttons = Array.from(reader.querySelectorAll('button'));
  const key = b => b.id || b.dataset.move;
  const options = Array.from(select.options,o=>({value:o.value,label:o.text}));
  // A dialog in this iframe makes its background controls inert. Do not
  // advertise QC, file or reader actions the console cannot dispatch.
  const reviewing = () => !bar.hidden && !document.body.classList.contains('projecting') &&
    !document.querySelector('dialog[open]');
  const reading = () => reviewing() && port.classList.contains('is-reading');
  const tools = () => reviewing() ?
    Array.from(bar.children).filter(b=>b.tagName==='BUTTON' && b.id && !b.hidden && !b.disabled) : [];
  const pressed = id => document.getElementById(id)?.getAttribute('aria-pressed')==='true';
  let drawMs = null;
  window.MissyFooter = Object.freeze({
    snapshot() {
      return {...state(),memoryMiB:Math.round(engine.HEAPU8.byteLength/1048576),drawMs};
    },
    setAudio(kind,on) {
      if (!setAudio || !['sound','voice'].includes(kind) || typeof on!=='boolean') return false;
      return setAudio(kind,on);
    },
    actions() {
      return tools().map(b=>({id:b.id,label:b.textContent.trim()}));
    },
    view() {
      return reading() ? {scale:select.value,options,disabled:buttons.filter(b=>b.disabled).map(key),
        pan:pressed('read-pan'),lens:pressed('read-lens'),expanded:pressed('read-expand')} : null;
    },
    open(id) {
      const button = tools().find(b=>b.id===id) ||
        (reading() && buttons.find(b=>key(b)===id));
      if (!button || button.disabled || document.querySelector('dialog[open]')) return false;
      button.click();
      if(id==='read-pan'&&pressed(id)){
        canvas.focus({preventScroll:true});
        if(document.activeElement!==canvas){
          button.click();
          return false;
        }
      }
      return true;
    },
    scale(value) {
      const item = options.find(o=>o.value===String(value));
      if (!reading() || !item || document.querySelector('dialog[open]')) return false;
      select.value = item.value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      return true;
    }
  });
  // Leave .hidden under native ownership. qc-host uses it to distinguish
  // a camera projection from a readable panel, even with no child footer.
  bar.style.setProperty('display','none','important');
  return () => {
    const start = performance.now();
    paint();
    drawMs = Math.round((performance.now()-start)*10)/10;
  };
};
