/* SPDX-License-Identifier: GPL-3.0-only */
(() => {
  'use strict';
  const schema = 'missy.sample-roles.v1';
  const roles = [
    ['sample', 'Sample'], ['ntc', 'No-template control'], ['blank', 'Extraction blank'],
    ['positive', 'Positive control'], ['no_rt', 'No-RT control']
  ];
  const defaults = {
    schema, name:'Generic qPCR',
    rules:[['NTC','ntc'],['BLANK','blank'],['EXTRACTION_BLANK','blank'],['POSITIVE_CONTROL','positive'],
           ['POS_','positive'],['NO_RT','no_rt'],['NO-RT','no_rt'],['NRT','no_rt']]
      .map(([prefix,role])=>({prefix,role}))
  };
  const key = 'missy.import.sampleRoles.v1';
  function validate(profile) {
    if (!profile || profile.schema !== schema || typeof profile.name !== 'string' || !profile.name.trim() ||
        profile.name.length > 100 || !Array.isArray(profile.rules) || profile.rules.length > 256)
      throw Error('Choose a MISSY sample-role SOP with a name and up to 256 prefix rules.');
    const seen = new Set();
    const rules = profile.rules.map(rule=>{
      if (!rule || typeof rule.prefix !== 'string' || !/^[ -~]{1,64}$/.test(rule.prefix) ||
          rule.prefix !== rule.prefix.trim() || !roles.some(([id])=>id===rule.role))
        throw Error('Each rule needs a role and a 1–64 character prefix without surrounding spaces.');
      const prefix = rule.prefix.toUpperCase();
      if (seen.has(prefix)) throw Error('Duplicate prefix: '+rule.prefix);
      seen.add(prefix);
      return {prefix:rule.prefix, role:rule.role};
    });
    return {schema,name:profile.name.trim(),rules};
  }
  function savedRules(){
    const saved=localStorage.getItem(key);
    if(saved===null)return defaults;
    return validate(JSON.parse(saved));
  }
  function parseRecord(record) {
    const data=typeof record==='string'?record:record.data;
    const lines=data.split(/\r?\n/);
    const version=Number(/^MISSY-THERAPY-DATA-([1-5])$/.exec(lines[0])?.[1]);
    if(!version) throw Error('Unsupported measurement record version.');
    const header=4+(version>=3?1:0)+(version===4?14:0);
    const count=Number(lines[header]?.trim().split(/\s+/)[3]);
    const stride=version===1?5:version===5?8:7;
    if(!Number.isInteger(count)||count<1||count>1024||lines.length<header+1+stride*count)
      throw Error('Invalid measurement record length.');
    const rows=[],targets=new Map();
    const imported=lines[header].trim().split(/\s+/)[0]==='0';
    for(let i=0;i<count;i++){
      const start=header+1+i*stride, index=start+stride-3;
      const match=/^(\s*)([0-4])(?=\s)/.exec(lines[index]);
      if(!match) throw Error('Invalid source role in measurement record.');
      const target=lines[start+1],type=version===5?lines[start+2]:'';
      if(!/^[ -~]{1,24}$/.test(target)||target!==target.trim())
        throw Error('A target ID would be truncated or changed. Map it explicitly before import.');
      if(imported){
        if(!['','toi','ref','user-toi','user-ref'].includes(type)||(targets.has(target)&&targets.get(target)!==type))
          throw Error('Conflicting or unsupported role for '+target);
        targets.set(target,type);
      }
      rows.push({sample:lines[start],sourceRole:Number(match[2]),index,start,target});
    }
    function serialize(){
      if(!imported)return lines.join('\n');
      // Old imported records did not store target roles. Never infer them from
      // the active profile or an older, profile-derived RDML companion.
      const out=['MISSY-THERAPY-DATA-5',...lines.slice(1,4),version<3?'0 0 0':lines[4],lines[header]];
      for(const row of rows){
        const {start,target,index}=row;
        out.push(lines[start],target,targets.get(target));
        if(version===1)out.push('0 0','');
        else out.push(lines[index-2],lines[index-1]);
        out.push(...lines.slice(index,index+3));
      }
      return out.concat(lines.slice(header+1+stride*count)).join('\n');
    }
    return {record,lines,rows,targets,serialize};
  }
  function el(tag,text) {
    const e=document.createElement(tag); if(text!==undefined)e.textContent=text; return e;
  }
  function button(text,action) {
    const b=el('button',text); b.type='button'; b.onclick=action; return b;
  }
  function select(options,value,label) {
    const s=el('select');s.setAttribute('aria-label',label);
    for(const [id,title] of options){const o=el('option',title);o.value=id;s.append(o);}
    s.value=value;return s;
  }
  function edit(records=[],initial=null,capture=false,auto=false) {
    const parsed=records.map(parseRecord);
    const samples=new Map();
    parsed.forEach((run,i)=>{
      for(const row of run.rows){
        row.key=JSON.stringify([i,row.sample]);
        if(!samples.has(row.key))samples.set(row.key,{
          sample:row.sample, source:new Set(), label:parsed.length===1?row.sample:row.sample+' · Run '+(i+1)
        });
        samples.get(row.key).source.add(row.sourceRole);
      }
    });
    return new Promise((resolve,reject)=>{
      const dialog=el('dialog');dialog.id='sample-role-editor';dialog.setAttribute('aria-labelledby','sample-role-title');
      const heading=el('h2',samples.size?'Import samples':'Sample role SOP');
      heading.id='sample-role-title';
      const name=el('input');name.maxLength=100;name.setAttribute('aria-label','Profile name');
      const rulesBox=el('div'), status=el('p');status.setAttribute('role','status');
      const preview=el('tbody'),overrides=new Map(),filename=el('input');filename.type='file';filename.accept='.json,application/json';filename.hidden=true;
      for(const run of parsed){
        const entries=run.record?.roleSop?.overrides??[];
        if(!Array.isArray(entries)||entries.length>run.rows.length)throw Error('Invalid archived sample-role overrides.');
        const keys=new Map(run.rows.map(row=>[row.sample,row.key]));
        for(const entry of entries){
          const key=keys.get(entry?.sample);
          if(!key||overrides.has(key)||!roles.some(([id])=>id===entry.role))throw Error('Invalid archived sample-role assignment.');
          overrides.set(key,entry.role);
        }
      }
      const plateRoles=new Map();
      for(const [i,run] of parsed.entries()){
        for(const w of run.record?.plate||[]){
          const key=JSON.stringify([i,w.sample]);
          if(!samples.has(key))continue;
          if(!plateRoles.has(key))plateRoles.set(key,new Set());
          plateRoles.get(key).add(w.role);
        }
      }
      const mapped=new Map([['unknown','sample'],['sample','sample'],['ntc','ntc'],['positive','positive'],['blank','blank'],['no_rt','no_rt']]);
      if(!records.some(r=>r?.roleSop)){
        for(const [key,set] of plateRoles){
          const id=set.size===1?mapped.get([...set][0]):null;
          if(id && [...samples.get(key).source].some(n=>roles[n][0]!==id))overrides.set(key,id);
        }
      }
      const layout=el('div');layout.className='role-tools';
      const nameLabel=el('label','Profile name ');nameLabel.append(name);
      const table=el('table');const headers=el('tr');
      for(const title of ['Sample','Source role','File configuration','Final role'])headers.append(el('th',title));
      table.append(headers,preview);
      function profile(){
        return validate({schema,name:name.value,rules:[...rulesBox.children].map(r=>({prefix:r.children[0].value,role:r.children[1].value}))});
      }
      function matchRules(p) {return [...p.rules].sort((a,b)=>b.prefix.length-a.prefix.length);}
      function match(sample,rules){return rules.find(r=>sample.toUpperCase().startsWith(r.prefix.toUpperCase()));}
      name.oninput=redraw;
      function redraw(){
        let sorted;
        try{sorted=matchRules(profile());status.textContent='';}catch(err){preview.replaceChildren();status.textContent=err.message;return;}
        preview.replaceChildren();
        for(const [key,{sample,source,label}] of samples){
          const rule=match(sample,sorted);
          const sourceText=[...source].map(i=>roles[i][1]).join(' / ');
          const row=el('tr');
          row.append(el('td',label),el('td',sourceText),el('td',[
            ...(plateRoles.get(key)||[])].map(v=>v==='nac'?'NAC / no-amplification control (no equivalent, check role)':v)
            .concat(rule?['Prefix '+rule.prefix]:[]).join(' / ')||'Source role'));
          const cell=el('td');
          const s=select([['auto','Use '+(rule?roles.find(([id])=>id===rule.role)[1]:sourceText)],...roles],
                         overrides.get(key)||'auto','Final role for '+label);
          s.onchange=()=>{if(s.value==='auto')overrides.delete(key);else overrides.set(key,s.value);};
          cell.append(s);row.append(cell);preview.append(row);
        }
      }
      const addPrefix=button('Add prefix',()=>addRule().focus());
      const labels=el('div');labels.className='prefix-labels';
      labels.append(el('strong','Sample prefix'),el('strong','Role'),el('span','Action'));
      function labelRules(){
        Array.from(rulesBox.children).forEach((row,i)=>{
          const [field,role,remove]=row.children;
          const label=field.value.trim()||'empty';
          field.setAttribute('aria-label','Sample prefix '+(i+1));
          role.setAttribute('aria-label','Prefix role for '+label+', row '+(i+1));
          remove.setAttribute('aria-label','Remove prefix '+label+', row '+(i+1));
        });
      }
      function addRule(prefix='',role='sample'){
        const row=el('div');row.className='role-rule';
        const input=el('input');input.value=prefix;input.maxLength=64;input.placeholder='Sample prefix';input.setAttribute('aria-label','Sample prefix');
        const s=select(roles,role,'Prefix role');
        input.oninput=()=>{labelRules();redraw()};s.onchange=redraw;
        row.append(input,s,button('Remove',()=>{
          const next=row.nextElementSibling||row.previousElementSibling;
          row.remove();labelRules();redraw();
          (next?.firstElementChild||addPrefix).focus();
        }));
        rulesBox.append(row);labelRules();
        return input;
      }
      function load(p){name.value=p.name;rulesBox.replaceChildren();for(const r of p.rules)addRule(r.prefix,r.role);redraw();}
      filename.onchange=async()=>{try{
        const file=filename.files[0];if(!file)return;if(file.size>262144)throw Error('Role SOP exceeds 256 KiB.');
        const json=JSON.parse(await file.text()), raw=json.sampleRoles??json;
        const next=validate(raw);
        if(Object.hasOwn(raw,'overrides')){
          if(!Array.isArray(raw.overrides))throw Error('Invalid run overrides.');
          if(raw.overrides.length){
            if(parsed.length!==1)throw Error('Open run overrides against one matching run.');
            const keys=new Map(parsed[0].rows.map(row=>[row.sample,row.key])), pending=new Map();
            for(const item of raw.overrides){
              const id=keys.get(item?.sample);
              if(!id||pending.has(id)||!roles.some(([r])=>r===item.role))
                throw Error('Unknown, duplicate or invalid sample override.');
              pending.set(id,item.role);
            }
            overrides.clear();
            for(const [id,value] of pending)overrides.set(id,value);
          }else overrides.clear();
        }else overrides.clear();
        status.textContent='';
        load(next);
      }catch(err){status.textContent=err.message;}finally{filename.value='';}};
      function download(){try{
        const p=profile();
        if(overrides.size){
          if(parsed.length!==1)throw Error('Export run overrides one run at a time.');
          p.overrides=Array.from(overrides,([id,role])=>({sample:samples.get(id).sample,role}));
        }
        const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)+'\n'],{type:'application/json'}));
        const a=el('a');a.href=url;a.download='sample-roles.sop.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      }catch(err){status.textContent=err.message;}}
      layout.append(button('Open SOP JSON',()=>filename.click()),button('Download SOP JSON',download),
        button('Use generic rules',()=>load(defaults)),filename);
      if(samples.size)layout.append(button('Use saved rules',()=>{
        try{load(savedRules());}catch{status.textContent='Cannot read saved rules. Current draft kept.';}
      }));
      const finish=value=>{dialog.close();dialog.remove();resolve(value);};
      const footer=el('footer');
      footer.append(button('Back',()=>finish(null)),button(samples.size?'Apply roles and import':'Save rules',()=>{
        try{
          const p=profile(),sorted=matchRules(p);
          const updated=parsed.map(({record,lines,rows,serialize})=>{
            for(const row of rows){
              const id=overrides.get(row.key)??match(row.sample,sorted)?.role;
              if(id!==undefined)lines[row.index]=lines[row.index].replace(/^(\s*)[0-4]/,(_,space)=>space+roles.findIndex(([v])=>v===id));
            }
            const data=serialize();
            if(!capture)return typeof record==='string'?data:{...record,data};
            const manual=new Map();
            for(const row of rows)if(overrides.has(row.key))manual.set(row.sample,overrides.get(row.key));
            const roleSop={...p,overrides:Array.from(manual,([sample,role])=>({sample,role}))};
            return {...(typeof record==='string'?{}:record),data,roleSop};
          });
          if(!records.length){
            const payload=JSON.stringify(p);
            try{
              localStorage.setItem(key,payload);
              if(localStorage.getItem(key)!==payload)throw Error();
            }catch{throw Error('Save could not be verified. Keep this draft open or download it.');}
          }
          finish(updated);
        }catch(err){if(auto){dialog.remove();reject(err);return}status.textContent=err.message;}
      }));
      dialog.oncancel=e=>{e.preventDefault();finish(null);};
      dialog.append(heading);
      const advanced=el('details');
      advanced.open=!samples.size;
      advanced.append(el('summary','Edit sample rules'),nameLabel,layout,el('h3','Sample name prefixes'),
        el('p','Longest matching prefix wins, ignoring case. Unmatched names keep their source role.'),
        labels,rulesBox,addPrefix);
      if(parsed.some(run=>run.lines[1]==='eds-template'))
        dialog.append(el('p','Unrun template: importing plate assignments with zero acquired readings.'));
      if(samples.size){
        const origin=records.some(r=>r?.roleSop)?'Embedded SOP / '+initial.name:plateRoles.size?'Embedded plate / exact sample IDs':'Roles from the file';
        dialog.append(el('p',origin+'  |  '+samples.size+' sample names'),table);
        if([...plateRoles.values()].some(set=>set.size!==1 || !mapped.has([...set][0])))
          dialog.append(el('p','Check unmapped entries. The source role stays in use unless you choose another role.'));
      }
      for(const [i,{targets}] of parsed.entries()){
        if(!targets.size)continue;
        const unresolved=[...targets.values()].includes('');
        const review=el('details');review.open=unresolved;
        review.append(el('summary','Target roles'+(parsed.length>1?' · Run '+(i+1):'')));
        if(unresolved)review.append(el('p','Choose missing roles for RDMLt export. If you leave them unresolved, you can still download the original file and reimport it later.'));
        const table=el('table');
        for(const [id,type] of targets){
          const row=el('tr'),cell=el('td');
          row.append(el('td',id),cell);
          if(type){
            cell.textContent=(type.endsWith('ref')?'Reference':'Target of interest')+(type.startsWith('user-')?' (assigned)':' (source)');
          }else{
            const field=select([['','Unresolved'],['user-toi','Target of interest'],['user-ref','Reference']],'','Target role for '+id);
            field.onchange=()=>targets.set(id,field.value);
            cell.append(field);
          }
          table.append(row);
        }
        review.append(table);dialog.append(review);
      }
      dialog.append(advanced);
      dialog.append(status,footer);document.body.append(dialog);
      try{load(initial??savedRules());}
      catch{load(defaults);status.textContent='Saved rules unavailable. Showing generic rules.';}
      if(auto)footer.lastElementChild.click();else dialog.showModal();
    });
  }
  async function review(records,auto=false){
    const source={schema,name:'File roles',rules:[]};
    if(!records.some(record=>record?.roleSop))return edit(records,source,true,auto);
    // Each run in a batch can carry a different SOP. Review each against its own snapshot.
    const reviewed=[];
    for(const record of records){
      const initial=record.roleSop?validate(record.roleSop):source;
      const next=await edit([record],initial,true,auto);
      if(!next)return null;
      reviewed.push(...next);
    }
    return reviewed;
  }
  window.MissySampleRoles={edit,review,validate,schema};
  document.querySelector('#role-settings').onclick=()=>edit();
})();
