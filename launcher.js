'use strict';

const apps = new Map([
  ['story', {title:'Scientific animation',url:'investigations/analysis.html?joined=1'}],
  ['analysis', {title:'MISSY analysis',url:'investigations/missy/index.html'}],
  ['r2', { title: 'MISSY R2 Fortran', url: 'r2/index.html' }],
  ['catrina', { title: 'MISSY CATRINA', url: 'catrina/index.html' }],
]);
const embedded = new URLSearchParams(location.search).has('in-story');
document.body.classList.toggle('embedded',embedded);
if(embedded && !apps.has(location.hash.slice(1)))location.replace('#catrina');
const direct = document.getElementById('direct');

function showApp() {
  const name = location.hash.slice(1);
  const app = apps.get(name);
  if (['variations','reading-catrina','reading-r2'].includes(name)) {
    location.replace('#analysis');
    return;
  }
  document.getElementById('home').hidden = Boolean(app);

  for (const [key, config] of apps) {
    const panel = document.getElementById(key);
    const link = document.querySelector(`[data-app="${key}"]`);
    panel.hidden = key !== name;
    if (panel.hidden) {
      link.removeAttribute('aria-current');
      continue;
    }
    link.setAttribute('aria-current', 'page');
    if (!panel.firstElementChild) {
      const frame = document.createElement('iframe');
      frame.title = config.title;
      frame.allow = 'fullscreen; microphone';
      frame.allowFullscreen = true;
      frame.src = config.url;
      panel.append(frame);
    }
  }

  document.getElementById('session-guide').hidden = !app;
  for (const note of document.querySelectorAll('[data-guide]')) note.hidden = note.dataset.guide !== name;
  if (name !== 'story') document.querySelector('#story iframe')?.contentWindow.postMessage({type:'missy-pause-story'}, '*');
  direct.hidden = !app;
  if (app) direct.href = app.url;
  document.title = app ? app.title + ' | MISSY scientific workspaces' : 'MISSY scientific workspaces';
}

window.addEventListener('hashchange', showApp);
showApp();

window.addEventListener('message',event=>{
 const story=document.querySelector('#story iframe');
 if(event.data?.type!=='missy-open-workspace')return;
 if(story?.contentWindow!==event.source && !(embedded && event.source===parent))return;
 const target={R2:'r2',CATRINA:'catrina',MISSY:'analysis'}[event.data.module];
 if(target && !window.MissyWorkspaceTransfer?.(target))location.hash=target;
});

