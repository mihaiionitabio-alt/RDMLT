'use strict';
(async()=>{
  const {pack,envelope,seal}=window.ChapterAuditFixture;
  const $=id=>document.getElementById(id);
  const rows=envelope.payload.audit.entries;
  for(const row of rows){
    const option=document.createElement('option');
    option.value=row.seq-1;option.textContent=row.seq+' · '+row.event.id+' · '+row.event.artifact;
    $('entry').append(option);
  }
  $('entry').value='1';
  $('pack').textContent=await CurveStudy.packHash(pack);
  await CurveStudy.verify(envelope,pack);
  const initial=await CurveStudy.inspectRecordedImport(pack,envelope,seal);
  if(!initial.matches)throw Error('The original example disagrees with its coordinator receipt.');
  async function render(edited){
    $('edit').disabled=true;$('reset').disabled=true;$('entry').disabled=true;
    const candidate=structuredClone(envelope);
    if(edited!==null){
      const event=candidate.payload.audit.entries[edited].event;
      event.artifact=event.artifact==='drift'?'clean':'drift';
    }
    const checks=await CurveStudy.inspectRatingLinks(pack,candidate);
    const receipt=await CurveStudy.inspectRecordedImport(pack,candidate,seal);
    let authentic=true;
    try{await CurveStudy.verify(candidate,pack);}catch{authentic=false;}
    $('chain').replaceChildren(...checks.map((check,i)=>{
      const row=candidate.payload.audit.entries[i],li=document.createElement('li');
      const summary=document.createElement('span'),state=document.createElement('strong'),hash=document.createElement('small');
      li.dataset.valid=String(check.valid);
      summary.textContent=row.event.id+' · '+row.event.artifact+' · '+(row.event.cq===null?'no Cq':'Cq '+row.event.cq);
      state.textContent=check.valid?'Link verified':i===edited?'Edited event · digest mismatch':'Preceding link changed · digest mismatch';
      hash.textContent='Stored '+row.chain_hash.slice(0,12)+' · recalculated '+check.computed.slice(0,12);
      li.append(summary,state,hash);return li;
    }));
    $('signature').textContent=authentic?'Valid for this envelope':'Verification failed for edited envelope';
    $('receipt').textContent='Verified coordinator signature. Position '+receipt.importPosition+' imported the submission; position '+receipt.revealPosition+' sealed the reveal. '+(receipt.matches?'Submission digest matches.':'Edited submission digest differs.');
    $('status').textContent=edited===null?'All '+checks.length+' links agree with the signed history.':'Edited event '+(edited+1)+'. '+checks.filter(c=>!c.valid).length+' of '+checks.length+' links disagree with the signed history.';
    $('entry').disabled=false;$('edit').disabled=false;$('reset').disabled=edited===null;
  }
  const fail=err=>{$('status').textContent='Verification unavailable. '+err.message;};
  $('edit').onclick=()=>render(Number($('entry').value)).catch(fail);
  $('reset').onclick=()=>render(null).catch(fail);
  await render(null);
})().catch(err=>{document.getElementById('status').textContent='Verification unavailable. '+err.message;});
