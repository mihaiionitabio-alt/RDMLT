"use strict";
const el=id=>document.getElementById(id);
const select=el('fault'), chapters=el('scenes'), cycle=el('cycle');
const names={healthy:'healthy',cooling:'slow-cooling',led:'dim-led',noise:'detector-noise'};
const outcomes={healthy:'Both copies carry identical simulated readings.',cooling:'The two curves agree. The R2 thermal trace supplies the evidence of lag. A fluorescence-only RDML cannot establish a cooling fault.',led:'The weaker curve has a lower plateau and crosses later. In this controlled simulation the LED was dimmed. A similar curve in an unknown run could have another cause.',noise:'Positive and negative residuals are visible. This seed moves the crossing slightly earlier. The direction can change with the noise realization.'};
const requested=new URLSearchParams(location.search).get('fault');
if(Object.hasOwn(names,requested))select.value=requested;
let currentModule;
let steps=[],step=0,elapsed=0,playing=false,previous=0;
function configure(){
 const key=select.value;
 const arms=window.exportedReads[key].arms;
 pairedInspector(el('paired-host'),arms[0].y.slice(0,arms[1].y.length).map((v,i)=>[i+1,v,arms[1].y[i]]),'Cycle','detector units',arms.map(arm=>arm.cq));
 for(const child of Array.from(el('live-host').children))if(child.dataset.module!=='workspaces')child.remove();steps=[];
 if(key!=='healthy')steps.push(['Inspect the R2 hardware','Inspect the selected instrument fault. The R2 hardware card and the paired assay model illustrate the same mechanism independently.',key+'-r2.png']);
 steps.push(['Compare the paired assay','CATRINA follows a healthy comparator and a test well through 45 cycles. Choose Full series to finish the run, then Export RDML to save both traces.',(key==='healthy'?null:key+'-catrina.png')]);
 steps.push(...window.analysisSteps);
 steps.push(['Read the exported fluorescence',outcomes[key],null]);
 chapters.replaceChildren(...steps.map(([name],i)=>new Option((i+1)+' · '+name,i)));
 el('rdml').href='exports/catrina-'+names[key]+'.rdml';
 playing=false;show(0);
}
function show(index){
 step=index;elapsed=0;previous=0;chapters.value=String(step);
 const [name,caption,file]=steps[step];
 currentModule=name==='Inspect the R2 hardware'?'R2':(name==='Compare the paired assay'||name==='Read the exported fluorescence')?'CATRINA':'MISSY';
 el('module').textContent='Take control of '+currentModule;
 el('heading').textContent=name;el('caption').textContent=caption;
 el('counter').textContent='SIMULATED DATA  /  '+(step+1)+' OF '+steps.length;
 el('prev').disabled=step===0;el('next').disabled=step===steps.length-1;
 el('frame').hidden=!file;el('plot').hidden=!!file;el('scrub').hidden=!!file;
 if(file){el('frame').src='missy-frames/'+file.replace('CASE',select.value);el('frame').alt=name+' · captured application screen';}
 const visible=file?el('frame'):el('plot');visible.classList.remove('enter');void visible.offsetWidth;visible.classList.add('enter');
 el('readout').textContent='';cycle.value=playing?1:45;if(!file)draw();
 el('progress').value=0;el('play').textContent=playing?'Pause':'Play chapter';
}
function draw(){
 const data=window.exportedReads[select.value],i=Number(cycle.value)-1;
 const canvas=el('plot'),c=canvas.getContext('2d'),w=3840,h=2160;
 const x=k=>330+k*(w-500)/44, floor=Math.min(0,...data.arms.flatMap(a=>a.y)), max=4200;
 const y=v=>h-260-(v-floor)/(max-floor)*(h-520);
 c.fillStyle='#102630';c.fillRect(0,0,w,h);c.font='52px system-ui';c.fillStyle='#eef4f7';
 c.fillText('Exported fluorescence · detector units',110,108);
 c.textAlign='right';
 for(let v=0;v<=4000;v+=1000){c.fillStyle='#bbd2d7';c.fillText(String(v),290,y(v)+15);c.strokeStyle='#39525c';c.lineWidth=3;c.beginPath();c.moveTo(x(0),y(v));c.lineTo(x(44),y(v));c.stroke();}
 c.textAlign='center';for(const k of [0,9,19,29,39,44])c.fillText(String(k+1),x(k),h-165);c.fillText('PCR cycle',w/2,h-55);c.textAlign='left';
 data.arms.forEach((a,j)=>{c.strokeStyle=c.fillStyle=j?'#ffc271':'#72dec8';c.lineWidth=j?9:15;c.setLineDash(j?[27,17]:[]);c.beginPath();a.y.slice(0,i+1).forEach((v,k)=>k?c.lineTo(x(k),y(v)):c.moveTo(x(k),y(v)));c.stroke();c.setLineDash([]);c.beginPath();c.arc(x(i),y(a.y[i]),j?11:20,0,Math.PI*2);c.fill();if(i+1>=a.cq){
  const level=a.y.slice(1,6).reduce((sum,v)=>sum+v,0)/5+150;
  c.beginPath();c.arc(x(a.cq-1),y(level),j?24:36,0,Math.PI*2);c.stroke();
 }c.fillText((j?'Test':'Healthy')+' Cq '+a.cq.toFixed(3),110+j*970,200);});
 el('readout').textContent='Cycle '+(i+1)+' of 45 · Healthy '+data.arms[0].y[i].toFixed(2)+' · Test '+data.arms[1].y[i].toFixed(2)+' detector units.';
}
function animate(now){if(playing){if(previous)elapsed+=Math.min(now-previous,250);previous=now;const duration=el('plot').hidden?8500:11500;const f=Math.min(1,elapsed/duration);el('progress').value=f;if(!el('plot').hidden){const n=1+Math.floor(f*44);if(Number(cycle.value)!==n){cycle.value=n;draw();}}if(f===1){if(step+1<steps.length){if(el('automatic').checked)show(step+1);else{playing=false;el('play').textContent='Continue animation';}}else{playing=false;el('play').textContent='Replay chapter';}}}requestAnimationFrame(animate);}
el('prev').onclick=()=>show(step-1);el('next').onclick=()=>show(step+1);chapters.onchange=()=>show(Number(chapters.value));select.onchange=configure;
el('play').onclick=()=>{playing=!playing;if(playing&&el('progress').value===1)show((step+1)%steps.length);previous=0;el('play').textContent=playing?'Pause':'Play chapter';};
cycle.oninput=()=>{playing=false;el('play').textContent='Play chapter';elapsed=(Number(cycle.value)-1)/44*11500;el('progress').value=elapsed/11500;draw();};
const dialog=el('recording'),video=dialog.querySelector('video');
el('session').onclick=()=>{playing=false;el('play').textContent='Play chapter';dialog.showModal();video.play().catch(()=>{});};
el('dismiss').onclick=()=>dialog.close();dialog.onclose=()=>video.pause();
const liveScene=el('live-scene');
async function explore(module){
 playing=false;previous=0;el('play').textContent=el('progress').value===1?'Continue animation':'Play chapter';
 const host=el('live-host');let active=Array.from(host.children).find(node=>node.dataset.module===module);
 for(const child of host.children)child.hidden=child!==active;
 liveScene.showModal();
 if(active){
  if(module==='workspaces')active.querySelector('iframe').contentWindow.postMessage({type:'missy-open-workspace',module:currentModule},'*');
  return;
 }
 active=document.createElement('section');active.dataset.module=module;host.append(active);
 if(module==='MISSY'){
  const status=document.createElement('p');status.textContent='Opening the selected simulated run in MISSY…';
  const content=document.createElement('div');content.style.height='100%';active.append(status,content);
  try{
   await CaseConsole.start(content,select.value,Uint8Array.from(atob(moduleRuns[select.value]),c=>c.charCodeAt(0)));status.remove();
  }catch(error){status.textContent=error.message;const retry=document.createElement('button');retry.textContent='Retry';active.append(retry);retry.onclick=()=>{active.remove();liveScene.close();explore(module);};}
 }else{
  const frame=document.createElement('iframe');frame.title=module==='workspaces'?'Full scientific workspaces':module==='blind'?'Hidden case':module+' interactive instrument';
  frame.src=module==='workspaces'?'../index.html?in-story=1#'+({R2:'r2',CATRINA:'catrina',MISSY:'analysis'}[currentModule]):module==='blind'?'blind.html':'../'+module.toLowerCase()+'/index.html?fault-game='+select.value;active.append(frame);
 }
}
el('full-workspaces').onclick=()=>{
 if(parent!==window && new URLSearchParams(location.search).get('joined')==='1'){
  playing=false;previous=0;el('play').textContent='Play chapter';
  parent.postMessage({type:'missy-open-workspace',module:currentModule},'*');
 }else explore('workspaces');
};
el('take-control').onclick=()=>explore('blind');
el('module').onclick=()=>explore(currentModule);
el('leave-live').onclick=()=>liveScene.close();
el('paired-view').addEventListener('toggle',()=>{if(el('paired-view').open){playing=false;previous=0;el('play').textContent='Play chapter';}});
configure();if(location.hash==='#paired-view')el('paired-view').open=true;
if(new URLSearchParams(location.search).get('replay')==='1')el('play').click();requestAnimationFrame(animate);

window.addEventListener('message', event => {
 if (event.source !== parent || event.data?.type !== 'missy-pause-story') return;
 playing = false; previous = 0; video.pause(); el('play').textContent = 'Play chapter';
});
