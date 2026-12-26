/* SPDX-License-Identifier: GPL-3.0-only
   Shared export field guide. Read-only and independent of the run and SOP engines.
   Load on demand, from this script's own installation, including under /RDMLT/. */
(() => {
  'use strict';
  const url = new URL('measurements.json', document.currentScript.src);
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  function freeze(o) {
    if(o && typeof o==='object') {
      Object.values(o).forEach(freeze);
      Object.freeze(o);
    }
    return o;
  }
  let pending;
  function verify(d) {
    const bad=()=>{throw Error('Unsupported or incomplete measurement dictionary.')};
    if(d?.schema!=='missy.measurements/1' || !d.units || !d.artifacts || !d.modules ||
      !d.measurements?.length || !d.crosswalk?.length || !d.policy || !d.version)bad();
    const ids=new Set(),keys=new Set(),covered=new Set();
    for(const m of d.measurements){
      if(!m.id || ids.has(m.id) || !own(d.units,m.unit) || !m.label || !m.note)bad();
      ids.add(m.id);
    }
    for(const e of d.crosswalk){
      const a=d.artifacts[e.artifact],key=JSON.stringify([e.artifact,e.field]);
      if(!own(d.artifacts,e.artifact) || !a.name || !a.anchor || !own(d.modules,a.module) ||
        !ids.has(e.measurement) || !e.field || keys.has(key))bad();
      keys.add(key);covered.add(a.module);
    }
    for(const name of ['MISSY','IQ','R2','CATRINA'])if(!covered.has(name))bad();
    return freeze(d);
  }
  function load() {
    if(!pending) pending=fetch(url,{credentials:'same-origin'}).then(r=>{
      if(!r.ok)throw Error('Measurement guide unavailable.');
      return r.json();
    }).then(verify).catch(e=>{pending=null;throw e;});
    return pending;
  }
  const applies=(a,key)=>(a.workspaces||[a.module]).includes(key);
  function resolve(d,e,workspace) {
    const a=d.artifacts[e.artifact],module=d.modules[a.module];
    const m=d.measurements.find(item=>item.id===e.measurement);
    return Object.freeze({...m,module:workspace||a.module,unitField:e.unitField||null,axisField:e.axisField||null,legacy:!!e.legacy,artifact:e.artifact,name:a.name,field:e.field,
      displayUnit:d.units[m.unit],source:a.source||module.source,anchor:a.anchor,context:e.context||'',
      array:!!a.arrayFields?.includes(e.field),records:a.records||null});
  }
  // An unqualified field can denote different quantities, e.g. IQ fluorescence.
  async function lookup(workspace,field,artifact) {
    const d=await load();
    const found=d.crosswalk.filter(e=>applies(d.artifacts[e.artifact],workspace) &&
      e.field===field && (artifact===undefined || e.artifact===artifact));
    return found.length===1 ? resolve(d,found[0],workspace) : null;
  }
  function save(d) {
    const data=new Blob([JSON.stringify(d,null,2)+'\n'],{type:'application/json'});
    const a=document.createElement('a');
    a.download='MISSY-measurements-'+d.version+'.json';
    a.href=URL.createObjectURL(data);
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  window.MissyMeasurements=Object.freeze({load,lookup,download:async()=>save(await load())});
  const node=(tag,text='')=>{
    const el=document.createElement(tag);el.textContent=text;return el;
  };
  function render(d,box) {
    const row=node('div'),detail=node('div'),modules=node('select'),fields=node('select');
    const search=node('input');search.type='search';search.placeholder='Name, unit or file';
    const index=d.crosswalk.map(e=>{
      const m=resolve(d,e);
      return [m.name,m.artifact,m.field,m.label,m.id,m.displayUnit,m.unit,m.context].join(' ').toLowerCase();
    });
    row.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14em),1fr));gap:.6em;margin:.55em 0';
    detail.setAttribute('role','status');
    detail.style.cssText='padding:.65em .8em;line-height:1.42;background:var(--ms-bg,#100d14);border-inline-start:.25em solid var(--ms-action,#ffa365);overflow-wrap:anywhere';
    for(const [title,sel] of [['Workspace',modules],['Search fields',search],['Export field',fields]]){
      const label=node('label',title);
      sel.style.cssText='width:100%;box-sizing:border-box;min-width:0;display:block;min-height:44px;font:inherit;color:inherit;background:var(--ms-panel,#1f1626);border:1px solid currentColor;border-radius:.4em;padding:.35em';
      sel.setAttribute('aria-label',title);
      label.style.minWidth='0';label.append(sel);row.append(label);
    }
    for(const [key,mod] of Object.entries(d.modules))modules.add(new Option(mod.name,key));
    function describe() {
      if(fields.selectedIndex<0){detail.textContent='No matching fields. Clear the search or change workspace.';return;}
      const entry=d.crosswalk[Number(fields.value)],m=resolve(d,entry);
      const title=node('strong',m.label+' · '+m.displayUnit);
      title.style.color='var(--ms-focus,#8be5df)';
      const location=node('p',m.name+' / '+m.field+(m.array?' [array]':''));
      const id=node('small',m.id+' · '+m.artifact+(m.records?' · '+m.records:''));
      detail.replaceChildren(title,location,node('div',[m.note,m.context,(m.unitField||m.axisField)?'See '+(m.unitField||m.axisField)+' in this row.':''].filter(Boolean).join(' ')),id);
    }
    function refresh() {
      const terms=search.value.toLowerCase().trim().split(/\s+/);
      fields.replaceChildren();
      for(const [key,a] of Object.entries(d.artifacts)){
        if(!applies(a,modules.value))continue;
        const group=node('optgroup');group.label=a.name;
        d.crosswalk.forEach((e,i)=>{if(e.artifact===key && terms.every(term=>index[i].includes(term)))group.append(new Option(e.field,String(i)))});
        if(group.childElementCount)fields.append(group);
      }
      fields.disabled=!fields.options.length;
      fields.selectedIndex=0;
      describe();
    }
    let lastWorkspace;
    function selectWorkspace() {
      const current=document.querySelector('#system-list li[aria-current="true"]')?.dataset.workspace;
      if(current && current===lastWorkspace)return;
      const match=Object.keys(d.modules).find(k=>d.modules[k].workspaceKeys?.includes(current));
      if(match)modules.value=match;
      lastWorkspace=current;search.value='';
      refresh();
    }
    search.oninput=refresh;modules.onchange=refresh;fields.onchange=describe;
    selectWorkspace();
    // An open details element can survive a dialog close. Keep a manual choice
    // during the same visit, then follow the operator on a workspace change.
    const dialog=box.closest('dialog');
    if(dialog)new MutationObserver(()=>{
      if(dialog.open)selectWorkspace();
    }).observe(dialog,{attributes:true,attributeFilter:['open']});
    const download=node('button','Download dictionary (JSON)');
    download.type='button';download.id='measurement-download';
    download.onclick=()=>save(d);
    const footer=node('div');
    footer.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:.5em;flex-wrap:wrap;margin:.6em 0';
    footer.append(node('small',d.crosswalk.length+' fields · v'+d.version),download);
    box.replaceChildren(row,detail,footer);
  }
  function attach() {
    const guide=document.getElementById('measurement-guide');
    if(!guide)return;
    const box=node('div');box.id='measurement-fields';
    guide.querySelector('summary').after(box);
    async function open(){
      if(!guide.open||box.dataset.state)return;
      box.dataset.state='loading';box.textContent='Loading field definitions…';
      try{render(await load(),box);box.dataset.state='ready'}
      catch{
        const retry=node('button','Retry dictionary');retry.type='button';
        retry.onclick=()=>{delete box.dataset.state;open()};
        box.replaceChildren(node('p','Field definitions unavailable. The unit guide below remains available.'),retry);
        box.dataset.state='failed';
      }
    }
    guide.addEventListener('toggle',open);
    open();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});
  else attach();
})();
