'use strict';
// Coordinates are in the cue figures' authored 536 × 222 viewBox.
(() => {
  const image=document.getElementById('chapter-cue-visual');
  const map=document.createElement('map');
  map.name='chapter-model-parts';
  image.after(map);
  const routes={
    dna:['DNA cycling','theatre-dna'], polymerase:['Enzyme kinetics','theatre-enzyme'],
    well:['Well fluid','theatre-fluid'], heat:['Block heating','theatre-heat'],
    optics:['Optical ray tracing','theatre-optics'], curve:['Amplification graph','amplification'],
    surface:['Amplification surface','theatre-surface'], virtual:['Virtual PCR','virtual'],
    run:['Protocol and profile','profile'], result:['Run results','results'],
    faults:['PCR fault scenarios','scenarios'], markers:['Five markers on one curve','markers'],
    complex:['Peptide–HLA structure','structure'], cell:['T cell in the contact scene','t-cell']
  };
  // Only link illustrated material that has a corresponding inspection destination.
  const figures={
    genome:[null,null,'dna'],cookbook:[null,null,'dna'],recipe:[null,'dna',null],
    rt:[null,'dna','curve'],recognition:['complex','complex','cell'],
    cycling:'heat',probe:[null,'optics','optics'],growth:['dna','polymerase','surface'],
    crossing:'markers',late:'curve',efficiency:'surface',refs:['well',null,null],
    controls:['well','curve','result'],ntc:'curve',inhibit:['well','curve','faults'],
    construct:[null,'dna','curve'],plan:['well','virtual','run'],
    quality:['result','curve','result'],limits:[null,null,'complex','cell']
  };
  // The number is the same native part identity used by the scene labels.
  // Some teaching illustrations span multiple stages. Query the actual visible
  // part first and retain the linked destination if this frame does not show it.
  const partLabels={
    1:'T cell',6:'PRAME peptide',10:'Target cell',11:'Transcription landmark',
    12:'Translation landmark',16:'Peptide–HLA',40:'RNA template',
    41:'DNA template',42:'Complementary strand',48:'Reporter dye',49:'Quencher dye'
  };
  const nativeParts={
    overview:[10,40,null],genome:[10,null,41],cookbook:[null,null,41],recipe:[null,41,40],
    expression:[41,40,12],rt:[40,42,null],recognition:[6,16,1],
    probe:[49,48,null],growth:[42,41,null],construct:[null,41,null],limits:[40,12,16,1]
  };
  const dialog=document.createElement('dialog');
  dialog.className='cue-zoom';dialog.id='cue-detail';
  const expand=document.createElement('button');
  expand.id='cue-expand';expand.type='button';expand.textContent='Enlarge illustration';
  expand.setAttribute('aria-haspopup','dialog');
  expand.setAttribute('aria-controls',dialog.id);
  expand.addEventListener('click',openDetail);
  image.after(expand);
  dialog.setAttribute('aria-label','Illustration detail');
  const enlarged=document.createElement('img'),largeMap=document.createElement('map');
  largeMap.name='enlarged-cue-parts';
  const close=document.createElement('button');
  close.type='button';close.textContent='Return to scene';
  dialog.append(enlarged,largeMap,close);document.body.append(dialog);
  const items=[];
  function scale(){
    if(!image.hidden && image.clientWidth){
      const bounds=image.getBoundingClientRect();
      // Keep the text button out of the picture and its clickable regions.
      const below=bounds.bottom+8;
      expand.style.top=(below+expand.offsetHeight<=innerHeight ?
        below : Math.max(0,bounds.top-8-expand.offsetHeight))+'px';
      expand.style.left=Math.max(0,bounds.right-expand.offsetWidth)+'px';
    }
    for(const {a,img,rect} of items){
      const w=img.clientWidth,h=img.clientHeight;
      if(w&&h)a.coords=rect.map((v,i)=>Math.round(v*(i%2?h/222:w/536))).join(',');
    }
  }
  function closeDetail(){if(dialog.open)dialog.close();}
  function openDetail(){
    enlarged.src=image.src;enlarged.alt=image.alt;
    if(!dialog.open)dialog.showModal();
    parent.postMessage({type:'shell-cue-detail',open:true},'*');
    scale();close.focus();
  }
  close.onclick=closeDetail;
  dialog.addEventListener('close',()=>parent.postMessage({type:'shell-cue-detail',open:false},'*'));
  addEventListener('message',e=>{
    if(e.source===parent&&e.data?.type==='shell-close-cue')closeDetail();
  });
  function bind(key){
    closeDetail();map.replaceChildren();largeMap.replaceChildren();items.length=0;
    const cells=figures[key],parts=nativeParts[key]||[];
    const slots=cells?(Array.isArray(cells)?cells:[cells]):Array(parts.length).fill(null);
    for(const [img,owner] of [[image,map],[enlarged,largeMap]]){
      img.useMap='#'+owner.name;
      function area(label,rect,action){
        const a=document.createElement('area');
        a.shape='rect';a.coords=rect.map(v=>Math.round(v)).join(',');a.href='#illustration-detail';a.title=label;a.alt=label;
        a.addEventListener('click',e=>{e.preventDefault();action();});
        items.push({a,img,rect});owner.append(a);
      }
      slots.forEach((name,i)=>{
        const part=parts[i];
        if(!name&&!part)return;
        const [label,id]=name?routes[name]:[partLabels[part],null];
        const rect=slots.length===1?[5,47,531,190]:[536*i/slots.length,49,536*(i+1)/slots.length,169];
        area('Inspect '+label,rect,()=>{
          if(part){
            const request=new CustomEvent('catrina-inspect-visible-part',{detail:part,cancelable:true});
            if(!window.dispatchEvent(request)){closeDetail();return;}
          }
          if(!id){openDetail();return;}
          closeDetail();
          if(id==='structure')window.dispatchEvent(new Event('catrina-inspect-structure'));
          else if(id==='t-cell')window.dispatchEvent(new CustomEvent('catrina-inspect-overview',{detail:id}));
          else parent.postMessage({type:'shell-cue-model',id},'*');
        });
      });
      if(img===image)area('Enlarge '+image.alt,[0,0,536,222],openDetail);
    }
    scale();
  }
  const observer=new ResizeObserver(scale);
  for(const img of [image,enlarged]){img.addEventListener('load',scale);observer.observe(img);}
  observer.observe(expand);
  addEventListener('resize',scale);
  window.bindCatrinaModelParts=bind;
})();
