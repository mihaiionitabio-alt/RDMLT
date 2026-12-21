'use strict';

// Only the console's workspace chooser and guides share this named frame.
if (parent !== window && window.name === 'missy-workspaces') {
  const launcher = new URLSearchParams(location.search).has('library');
  const cards = new Map([['#r2', 'r2'], ['#catrina', 'catrina'], ['#analysis', 'analysis'], ['curve-review/index.html', 'pilot']]);
  function transfer(module) {
    parent.postMessage({type: 'missy-module-transfer', module}, '*');
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.target || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute('href');
    let module = launcher && cards.get(href);
    if(launcher && href==='lightcycler/LightCycler480_Instrument_QC_Verification_Improved.html')module='lc480';
    if (!module && href === '../index.html') {
      module = /\/(catrina|r2)\/wiki\/[^/]+$/i.exec(location.pathname)?.[1]?.toLowerCase();
    }
    if (module) {
      event.preventDefault();
      transfer(module);
    }
  });
  window.MissyWorkspaceTransfer = id => {
    const module = cards.get('#' + id);
    if (module) transfer(module);
    return Boolean(module);
  };
}
