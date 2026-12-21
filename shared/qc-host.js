/* SPDX-License-Identifier: GPL-3.0-only */
'use strict';
(() => {
  const button = document.getElementById('qc-open');
  const dialog = document.getElementById('qc-dialog');
  const frame = dialog.querySelector('iframe');
  const notice = dialog.querySelector('[role=status]');
  let ready = false;
  function refresh() {
    if (!ready || !dialog.open) return;
    const engine = window.NativeTransport?.engine;
    const snapshot = engine?._native_history_archive ?? engine?._native_history_export;
    if (!snapshot?.()) {
      notice.textContent = 'Load RDMLt files below or finish a run in the workbench.';
      return;
    }
    const bytes = MissyBrowser.bytes(engine).buffer;
    frame.contentWindow.postMessage({type:'missy-qc-archive', name:'MISSY-history.zip', bytes},
      location.protocol === 'file:' ? '*' : location.origin, [bytes]);
    notice.textContent = '';
  }
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow) return;
    if (location.protocol !== 'file:' && event.origin !== location.origin) return;
    if (event.data?.type === 'missy-qc-ready') {
      ready = true;
      refresh();
    }
    if (event.data?.type === 'missy-qc-close' && dialog.open) dialog.close();
  });
  button.addEventListener('click', () => {
    dialog.showModal();
    if (!frame.hasAttribute('src')) {
      notice.textContent = 'Opening the control panel…';
      frame.src = frame.dataset.src;
    } else refresh();
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => button.focus());
})();
