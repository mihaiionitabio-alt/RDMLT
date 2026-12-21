'use strict';

const $ = id => document.getElementById(id);
const benches = [
  {name:'MISSY R2 F90 · Thermal bench', image:'../r2/wiki/images/part-08.png', caption:'R2 thermal block and Peltier assembly. The case log is a fictional handover.', link:'../index.html#r2', label:'Explore the R2 component observatory'},
  {name:'MISSY R2 F90 · Optical bench', image:'optical-detector.png', caption:'R2 photodiode view. Inspect the detector and its signal history in the observatory.', link:'../index.html#r2', label:'Open the R2 optical workbench'},
  {name:'MISSY CATRINA · Core comparison', image:'two-core-view.png', caption:'Workbench example of unequal simulated PRAME inputs. Use this case’s core register for the assigned levels.', link:'../index.html#catrina', label:'Open CATRINA and choose Follow two specimens → Compare cores'}
];
// Fictional bench logs. Cq examples are the reproducible outputs of CATRINA's
// native teaching fixture. The casebook does not write into either workbench.
const cases = [
 {title:'The early crossing', teaser:'A temperature warning and an early Cq arrive on the same shift.', scenes:[
  {title:'A warning before the read', story:'The operator circled the first temperature below setpoint. Before rejecting both cores, reconstruct what happened at the instant of acquisition.', evidence:[
   ['Thermal log','Simulated block setpoint: 60 °C. At the start of the hold the liquid probe read 58.2 °C. At acquisition it read 60.0 °C.'],
   ['Acquisition clock','The detector sampled at the end of the hold. The circled temperature belongs to its beginning.']],
   question:'What should the next shift investigate?', options:['The early discrepancy alone explains the Cq difference.','The liquid initially lagged. Inspect the optical record at acquisition.','The probe shows a permanent block failure.'],answer:1,
   hints:['Compare the two timestamps before assigning a cause.','','Check whether the discrepancy persisted.'],
   finding:'The liquid reached setpoint by the read. An earlier lag alone cannot explain the difference between cores.'},
  {title:'The blank beside the samples',story:'Both samples used the same detector. If its background moved during the run, the blank offers an independent clue.',evidence:[
   ['Optical blank','Simulated readings in detector units at cycles 2, 20 and 30: 50, 50 and 50.'],
   ['Acquisition log','The gain setting stayed fixed. The two samples rose above their early baseline at different cycles.']],
   question:'Which explanation is supported?',options:['A rising blank accounts for both curves.','One threshold crossing counts the starting cells directly.','The recorded blank is stable. Check the starting target assigned to each core.'],answer:2,
   hints:['Look for a change in the blank itself.','A detector measures fluorescence. Open the core register to learn what the inputs represent.',''],
   finding:'The recorded optical blank stayed at 50 units. The next comparison belongs to the specimen register.'},
  {title:'Which core crossed first?',story:'The core labels survived extraction. The handover needs the core ID, the direction of the difference and what the result can support.',evidence:[
   ['Core register','B-1, slice 1: simulated PRAME input 0.25×. B-2, slice 9: 4×. The comparison assumes equal efficiency.'],
   ['Threshold crossings','B-1 crossed between reads 29 and 30 (Cq 29.194). B-2 crossed between reads 25 and 26 (Cq 25.194).']],
   question:'Which statement can you sign?',options:['B-2 crossed four cycles earlier, consistent with its larger assigned input.','The slice number predicts PRAME expression in a patient.','B-1 started with more target because its Cq was larger.'],answer:0,
   hints:['','The input was assigned explicitly in this simulation.','Trace the labeled core with the earlier crossing.'],
   finding:'B-2 crossed four cycles earlier than B-1. The 16-fold input difference was assigned in the simulation. The atlas supplied geometry.'}]},
 {title:'The brighter channel',teaser:'A glowing blank puts a proposed biological finding in doubt.',scenes:[
  {title:'Find the right sensor',story:'The shift note reads “only 30 °C during the hold.” The note omits the sensor name. Identify what was actually observed.',evidence:[
   ['Sensor tag','The 30 °C reading was labeled enclosure ambient. The block probe read 60.0 °C during the hold.'],
   ['Probe inventory','This simulated run has no in-liquid probe. The block was programmed to hold at 60 °C.']],
   question:'What can the handover say about liquid temperature?',options:['The liquid was exactly 30 °C.','The block reached 60 °C; the liquid temperature was unmeasured.','The liquid was verified at exactly 60 °C.'],answer:1,
   hints:['Identify the location of the 30 °C sensor.','','The instrument log identifies which sensor produced the value.'],
   finding:'The enclosure and block temperatures came from different sensors. The liquid temperature remains unknown.'},
  {title:'A signal without a sample',story:'One acquisition channel looks brighter before amplification starts. You can compare the blanks recorded through the same two optical paths.',evidence:[
   ['Paired optical blanks','In this fictional record, blank A stays at 50 detector units and blank B stays at 120 units. Neither contains a sample.'],
   ['Early sample readings','Sample A starts around 50 units; sample B starts around 120. The difference is already present in the blanks.']],
   question:'How should the bright trace be handled?',options:['Investigate the channel background before attributing brightness to the sample.','Report higher PRAME expression from the brighter raw trace.','Interpret the blank as a count of T cells.'],answer:0,
   hints:['','The same offset appears without a specimen.','The blank contains no cells.'],
   finding:'The 70-unit difference is already present in the blanks. Raw brightness alone cannot establish a specimen difference.'},
  {title:'Run the matched-input check',story:'You now have a separate, controlled CATRINA replay. The team asks what it establishes about the disputed run.',evidence:[
   ['Replay register','B-1, slice 1, and B-2, slice 9, each have 1× simulated PRAME input. Both use the same detector model and threshold.'],
   ['Acquired reads','For each replay core, cycle 27 reads 176.892 and cycle 28 reads 295.980 detector units. Each reaches Cq 27.194.']],
   question:'Which conclusion belongs in the report?',options:['The replay identifies the exact faulty component.','Equal Cq proves both original biopsies had identical expression.','Matched simulated inputs gave equal Cq. The original background offset still needs investigation.'],answer:2,
   hints:['The replay has no component-fault measurement.','These readings come from the controlled replay, not the disputed samples.',''],
   finding:'The matched-input replay produced equal Cq values. It cannot resolve the biology of the original samples or identify the cause of the optical offset.'}]}
];

let dossier, phase, reviewed, attempted, findings;
function make(tag, text) { const el=document.createElement(tag); el.textContent=text; return el; }
function start(item) {
  dossier=item; phase=0; findings=[]; $('brief').hidden=true; $('report').hidden=true; $('play').hidden=false; render();
}
function render() {
  const scene=dossier.scenes[phase], bench=benches[phase];
  reviewed=new Set(); attempted=false;
  $('progress').textContent=dossier.title+' · '+(phase+1)+' / '+dossier.scenes.length;
  $('bench').textContent=bench.name; $('chapter').textContent=scene.title; $('prompt').textContent=scene.story;
  $('question').textContent=scene.question; $('feedback').textContent='Inspect both records before filing a finding.';
  $('figure').src=bench.image; $('figure').alt=bench.caption; $('figureLink').href=bench.image;
  $('caption').textContent=bench.caption; $('tool').href=bench.link; $('tool').textContent=bench.label;
  $('next').hidden=true; $('choices').replaceChildren(); $('evidence').replaceChildren();
  $('tool').closest('details').open=false;
  scene.evidence.forEach(([title,body],i)=>{
    const detail=document.createElement('details'); detail.append(make('summary',title),make('p',body));
    detail.addEventListener('toggle',()=>{
      if (!detail.open || !detail.isConnected) return;
      reviewed.add(i);
      if(reviewed.size===scene.evidence.length && !attempted) {
        $('feedback').textContent='Both records inspected. Choose your finding.';
        for(const button of $('choices').children) button.disabled=false;
      }
    });
    $('evidence').append(detail);
  });
  scene.options.forEach((text,i)=>{
    const btn=make('button',text); btn.disabled=true;
    btn.onclick=()=>{
      if(i!==scene.answer){attempted=true;btn.disabled=true;$('feedback').textContent=scene.hints[i];return;}
      findings.push({scene,first:!attempted}); attempted=true;
      for(const b of $('choices').children)b.disabled=true;
      btn.setAttribute('aria-pressed','true'); $('feedback').textContent=scene.finding;
      $('next').textContent=phase===2?'Sign off the handover':'Continue investigation';
      $('next').hidden=false; $('next').focus();
    }; $('choices').append(btn);
  });
  $('chapter').focus();
}
function report() {
  $('play').hidden=true; $('report').hidden=false; $('progress').textContent='Investigation complete';
  $('reportTitle').textContent=dossier.title; $('entries').replaceChildren();
  const first=findings.filter(f=>f.first).length;
  $('score').textContent='Three evidence-backed findings filed. '+first+' of 3 on the first attempt.';
  for(const {scene,first} of findings){
    const row=make('div',''); row.className='record'; row.append(make('h3',scene.title),make('p',scene.finding),make('small',first?'Filed on first review':'Revised after checking the evidence'));$('entries').append(row);
  }
  $('reportTitle').focus();
}
$('next').onclick=()=>{if(phase===2)report();else{phase++;render();}};
$('again').onclick=()=>{$('report').hidden=true;$('brief').hidden=false;$('progress').textContent='Scientific investigation game';$('cases').firstElementChild.focus();};
for(const item of cases){const b=make('button','');b.className='card';b.append(make('strong',item.title),make('span',item.teaser));b.onclick=()=>start(item);$('cases').append(b);}
