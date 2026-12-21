'use strict';

window.MissyLinkedCurve = (() => {
  const svgNS = 'http://www.w3.org/2000/svg';
  const charts = new WeakMap();
  const storedColour = '#b177cb';
  const replayColour = '#4ba964';
  const runNames = {healthy:'Healthy repeat',cooling:'Cooling lag',led:'Dim LED',noise:'Detector noise'};

  function cycleCount(run) {
    const arms = window.exportedReads?.[run]?.arms;
    if (!Array.isArray(arms) || arms.length!==2 || !arms.every(arm=>Array.isArray(arm?.y)))return 0;
    return Math.min(arms[0].y.length, arms[1].y.length);
  }

  const replay = new Map();
  function recordNative({run, well, cycle, fluorescence}) {
    if (!Object.hasOwn(runNames,run) || ![1,2].includes(well) ||
        !Number.isInteger(cycle) || cycle<1 || cycle>Math.min(45,cycleCount(run)) ||
        !Number.isFinite(fluorescence) || fluorescence<0) return false;
    if (!replay.has(run)) replay.set(run,[[],[]]);
    const samples = replay.get(run)[well-1];
    if (samples[cycle-1]===fluorescence) return false;
    samples[cycle-1]=fluorescence;
    return true;
  }
  function displayNumber(value,digits) {
    if (!Number.isFinite(value)) return 'Unavailable';
    const magnitude=Math.abs(value).toFixed(digits);
    const [whole,fraction]=magnitude.split('.');
    const grouped=whole.length>=5 ? whole.replace(/\B(?=(\d{3})+(?!\d))/g,',') : whole;
    return (value<0 && Number(magnitude)!==0?'−':'')+grouped+(fraction?'.'+fraction:'');
  }

  function firstCrossing(y,threshold,startIndex) {
    const unavailable=(reason,gap=false)=>({cycle:null,cq:null,threshold,reason,gap});
    if (!Number.isFinite(threshold)) return unavailable('Baseline incomplete');
    if (startIndex===1 && y[0]>=threshold && Number.isFinite(y[0]))
      return unavailable('Trace starts at or above threshold');
    for(let i=startIndex;i<y.length;i++){
      const left=y[i-1],right=y[i];
      if(!Number.isFinite(left)||!Number.isFinite(right))return unavailable('Missing reading before crossing',true);
      if(left<threshold && right>=threshold){
        const slope=right-left;
        return {cycle:i+1,cq:i+(threshold-left)/slope,threshold,slope,localShift:0.1/slope,reason:''};
      }
    }
    return unavailable('No crossing');
  }
  function thresholdComparison(y,threshold,startIndex) {
    const original=firstCrossing(y,threshold,startIndex);
    if(original.cq!==null)original.shifted=firstCrossing(y,threshold+0.1,startIndex);
    return original;
  }

  function shiftedSummary(original) {
    const shifted=original.shifted;
    if(shifted.cq===null)return '+0.1 unit: '+shifted.reason.toLowerCase()+'.';
    const delta=shifted.cq-original.cq;
    const pair=shifted.cycle===original.cycle?'same bracket':'new bracket '+(shifted.cycle-1)+'–'+shifted.cycle;
    return '+0.1 unit: Cq '+shifted.cq.toFixed(4)+' ('+pair+', change '+(delta>=0?'+':'')+delta.toPrecision(4)+' cycles).';
  }
  // Playback searches across the trace. The method table starts after baseline cycle 6.
  function crossings(run, offset = 150) {
    return window.exportedReads[run].arms.map(({y}) => {
      const baseline=y.slice(1,6);
      if (baseline.length!==5 || !Array.from(baseline).every(Number.isFinite))
        return firstCrossing(y,null,1);
      return firstCrossing(y,baseline.reduce((a,b)=>a+b,0)/5+offset,1);
    });
  }

  function element(tag, attributes) {
    const node = document.createElementNS(svgNS, tag);
    for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
    return node;
  }

  function makeWell(number) {
    const box = document.createElement('div');
    box.style.minWidth = '0';
    const title = document.createElement('strong');
    title.textContent = number === 1 ? 'A01 · Reference' : 'A02 · Test';
    const value = document.createElement('div');
    value.style.fontVariantNumeric = 'tabular-nums';
    value.style.fontFamily = 'ui-monospace, monospace';
    const limit = document.createElement('small');
    const original = document.createElement('small');
    const recalculated = document.createElement('small');
    const evidence = document.createElement('details');
    evidence.dataset.crossingEvidence = number;
    const summary = document.createElement('summary');
    summary.textContent = 'Inspect crossing readings';
    const explanation = document.createElement('small');
    explanation.style.display = 'block';
    evidence.append(summary,explanation);
    original.dataset.well = recalculated.dataset.well = number;
    for (const label of [limit,original,recalculated]) label.style.display = 'block';
    const svg = element('svg', {viewBox:'0 0 450 78',role:'img',width:'100%',height:'78',preserveAspectRatio:'none','data-well':number});
    Object.assign(svg.style,{display:'block',width:'100%',height:'clamp(64px,12vh,210px)',background:'#112936'});
    const line = element('path', {fill:'none',stroke:storedColour,'stroke-width':2,'vector-effect':'non-scaling-stroke'});
    const threshold = element('line',{x1:0,x2:450,stroke:'#ffb16d','stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke',class:'linked-threshold'});
    const marker = element('line', {y1:0,y2:78,stroke:'#f8c979','stroke-dasharray':'3 3','vector-effect':'non-scaling-stroke'});
    const point = element('circle', {r:3.5,fill:'#ffd28a'});
    const bracket = element('g',{class:'linked-crossing-bracket','aria-hidden':'true'});
    const endpoints = [0,1].map(() => element('path',{class:'linked-acquired-reading',d:'M-2 -2h4v4h-4z',fill:'#fff'}));
    const estimate = element('path',{class:'linked-interpolated-crossing',d:'M0 -4l4 4-4 4-4-4z',fill:'none',stroke:'#ffa948','stroke-width':2,'vector-effect':'non-scaling-stroke'});
    bracket.append(...endpoints,estimate);
    bracket.style.display = 'none';
    evidence.addEventListener('toggle',() => {
      bracket.style.display = evidence.open && estimate.hasAttribute('data-cq') ? '' : 'none';
    });
    const native = element('g',{'aria-label':'Native replay samples'});
    const grid = element('g',{stroke:'#50616b','aria-hidden':'true'});
    const ticks = document.createElement('small');
    Object.assign(ticks.style,{display:'flex',flexDirection:'column',justifyContent:'space-between',textAlign:'right',fontFamily:'monospace'});
    for (const pos of [5,39,73]) {
      grid.append(element('line',{x1:5,x2:445,y1:pos,y2:pos,'vector-effect':'non-scaling-stroke'}));
      ticks.append(document.createElement('span'));
    }
    const isolated = element('g',{'aria-label':'Isolated stored readings'});
    svg.append(grid,line,isolated,native,threshold,marker,point,bracket);
    const plot=document.createElement('div');
    Object.assign(plot.style,{display:'grid',gridTemplateColumns:'max-content minmax(0,1fr)',columnGap:'.4em'});
    const unit=document.createElement('small');
    unit.textContent='Fluorescence (detector units)';
    const legend=document.createElement('small');
    legend.style.display='block';
    const storedKey=document.createElement('span'), replayKey=document.createElement('span');
    legend.style.color='#f3edfa';
    function sampleSymbol(symbol,colour) {
      const swatch=document.createElement('span');
      swatch.setAttribute('aria-hidden','true');
      swatch.style.color=colour;
      swatch.textContent=symbol;
      return swatch;
    }
    storedKey.append(sampleSymbol('━',storedColour),' Stored RDML');
    const replayLabel=document.createTextNode('');
    replayKey.append(sampleSymbol('┄ ○',replayColour),replayLabel);
    legend.append(storedKey,'  ·  ',replayKey);
    const axis = document.createElement('small');
    Object.assign(axis.style,{display:'flex',justifyContent:'space-between'});
    for (const label of ['1','Cycle','']) {
      const span = document.createElement('span');
      span.textContent = label;
      axis.append(span);
    }
    axis.style.gridColumn='2';
    plot.append(ticks,svg,axis);
    box.append(title,value,unit,plot,legend,limit,original,recalculated,evidence);
    return {box,title,ticks,grid,isolated,native,replayLabel,axisEnd:axis.lastElementChild,value,svg,line,threshold,marker,point,limit,original,recalculated,explanation,bracket,evidence,endpoints,estimate};
  }

  function build(host) {
    const heading = document.createElement('div');
    heading.style.fontWeight = 'bold';
    const pair = document.createElement('div');
    Object.assign(pair.style,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,18rem),1fr))',gap:'.6rem'});
    const wells = [makeWell(1),makeWell(2)];
    pair.append(...wells.map(w => w.box));
    const scale = document.createElement('small');
    scale.style.display='block';
    host.replaceChildren(heading,pair,scale);
    return {heading,wells,scale};
  }

  const x = (index,n) => 5 + index*440/Math.max(1,n-1);
  function render(host, {run, well, cycle, thresholdOffset = 150}) {
    const count = cycleCount(run);
    if (!count) {
      host.textContent = 'No paired readings available.';
      charts.delete(host);
      return;
    }
    cycle = Math.max(1,Math.min(count,Number.isInteger(cycle) ? cycle : 1));
    const arms = window.exportedReads[run].arms;
    const domain=Math.max(...arms.map(arm=>arm.y.length));
    let chart = charts.get(host);
    if (!chart) {
      chart = build(host);
      charts.set(host,chart);
    }
    const changed = !chart.samples || arms.some(({y,cq},i) => {
      const previous = chart.samples[i];
      return cq !== previous.cq || y.length !== previous.y.length || Array.from(y).some((v,j) => !Object.is(v,previous.y[j]));
    });
    const nativeArms=replay.get(run)??[[],[]];
    const nativeKey=JSON.stringify(nativeArms);
    if (changed || chart.nativeKey!==nativeKey || chart.run !== run || chart.thresholdOffset !== thresholdOffset) {
      chart.nativeKey=nativeKey;
      chart.samples = arms.map(({y,cq}) => ({y:y.slice(),cq}));
      chart.run = run;
      chart.thresholdOffset = thresholdOffset;
      const limits = crossings(run,thresholdOffset);
      const values=arms.flatMap(arm=>arm.y).concat(nativeArms.flat()).concat(limits.map(t=>t.threshold)).filter(Number.isFinite);
      const minimum=values.length?Math.min(...values):null;
      const maximum=values.length?Math.max(...values):null;
      const tickValues=minimum===null ? [] : maximum===minimum ? [minimum] : [maximum,minimum/2+maximum/2,minimum];
      let labels=tickValues.map(v=>displayNumber(v,1));
      for(let digits=2; new Set(labels).size<labels.length && digits<=15; digits++){
        labels=tickValues.map(v=>displayNumber(v,digits));
      }
      if(new Set(labels).size<labels.length) labels=tickValues.map(v=>String(v));
      if(labels.length===3 && (labels[0]===labels[1] || labels[1]===labels[2])) labels[1]='';
      chart.y = fluorescence => maximum===minimum ? 39 : 73-68*((fluorescence-minimum)/(maximum-minimum));
      const scaleText=labels.length ? 'Shared fluorescence scale '+(labels.length===1?labels[0]:labels[2]+'–'+labels[0])+' detector units.' : 'Fluorescence unavailable for both wells.';
      chart.scale.textContent = scaleText+' Comparison baseline: fixed cycles 2–6. The orange dashed line shows each well’s mean baseline + '+thresholdOffset+' detector units. Original Cq (RDML) uses the exported offset of 150.';
      arms.forEach(({y,cq},i) => {
        const p = chart.wells[i], t = limits[i];
        p.title.textContent=runNames[run]+' · '+(i===0?'A01 · Reference':'A02 · Test');
        const live=nativeArms[i];
        const liveCount=live.filter(Number.isFinite).length;
        p.replayLabel.textContent=liveCount?' Native replay · '+liveCount+' cycle'+(liveCount===1?'':'s') :' Native replay · no samples';
        p.native.replaceChildren();
        const segments=[];
        live.forEach((v,j)=>{
          if (!Number.isFinite(v)) return;
          const cx=x(j,domain), cy=chart.y(v);
          segments.push((Number.isFinite(live[j-1])?'L':'M')+cx+' '+cy);
          p.native.append(element('circle',{cx,cy,r:2.5,stroke:replayColour,fill:'none','data-cycle':j+1,'data-live-reading':v}));
        });
        p.native.prepend(element('path',{d:segments.join(' '),fill:'none',stroke:replayColour,'stroke-width':2,'stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke'}));
        const tickLabels=labels.length===1?['',labels[0],'']:labels;
        Array.from(p.ticks.children).forEach((tick,k)=>{
          tick.textContent=tickLabels[k]??'';
          p.grid.children[k].style.display=tick.textContent?'':'none';
        });
        p.svg.dataset.cycleDomain=domain;
        p.axisEnd.parentElement.firstElementChild.textContent=domain===1?'':'1';
        p.axisEnd.previousElementSibling.textContent=domain===1?'Cycle 1':'Cycle';
        p.axisEnd.textContent=domain===1?'':domain;
        p.line.setAttribute('d',y.map((v,j) => Number.isFinite(v)?(Number.isFinite(y[j-1])?'L':'M')+x(j,domain)+' '+chart.y(v):'').join(' '));
        p.isolated.replaceChildren();
        y.forEach((v,j)=>{
          if(Number.isFinite(v) && !Number.isFinite(y[j-1]) && !Number.isFinite(y[j+1]))
            p.isolated.append(element('circle',{cx:x(j,domain),cy:chart.y(v),r:2.5,fill:storedColour,'data-stored-cycle':j+1}));
        });
        p.threshold.style.display = t.threshold === null ? 'none' : '';
        if(t.threshold!==null){
          p.threshold.setAttribute('y1',chart.y(t.threshold));
          p.threshold.setAttribute('y2',chart.y(t.threshold));
        }
        p.threshold.dataset.threshold = t.threshold??'';
        p.limit.textContent = t.threshold === null ? 'Threshold unavailable' : 'Threshold '+t.threshold.toFixed(2)+' detector units';
        p.original.dataset.originalCq = cq;
        p.original.textContent = 'Original Cq (RDML) '+(Number.isFinite(cq)?cq.toFixed(3):'unavailable');
        p.recalculated.dataset.recalculatedCq = t.cq ?? '';
        p.recalculated.textContent = 'Recalculated Cq '+(t.cq===null?t.reason:t.cq.toFixed(3));
        if (t.cycle === null) {
          p.estimate.removeAttribute('data-cq');
          for (const endpoint of p.endpoints) {
            endpoint.removeAttribute('data-reading');
            endpoint.removeAttribute('data-cycle');
          }
          p.bracket.style.display = 'none';
          p.explanation.textContent = t.threshold===null ? 'The fixed baseline requires readings from cycles 2 through 6.' : t.reason!=='No crossing' ? t.reason+'. The first crossing is indeterminate.' : 'No consecutive simulated readings cross upward through this threshold in the '+y.length+' acquired cycles.';
        } else {
          const left = t.cycle - 1;
          const low = y[left-1], high = y[left];
          [low,high].forEach((value,k) => {
            const cycleNumber = left+k;
            p.endpoints[k].setAttribute('transform','translate('+x(cycleNumber-1,domain)+' '+chart.y(value)+')');
            Object.assign(p.endpoints[k].dataset,{cycle:cycleNumber,reading:value});
          });
          p.estimate.dataset.cq = t.cq;
          p.estimate.setAttribute('transform','translate('+x(t.cq-1,domain)+' '+chart.y(t.threshold)+')');
          p.bracket.style.display = p.evidence.open ? '' : 'none';
          p.explanation.textContent = 'Cycle '+left+' records '+low.toFixed(3)+' simulated detector units. Cycle '+t.cycle+
            ' records '+high.toFixed(3)+'. The squares mark these readings. The open diamond places threshold '+
            t.threshold.toFixed(3)+' at Cq '+t.cq.toFixed(3)+' by linear interpolation. Playback pauses on cycle '+t.cycle+
            ' when crossing pauses are enabled. Across this bracket the signal rises '+t.slope.toPrecision(4)+
            ' detector units per cycle. A 0.1-unit threshold shift corresponds locally to '+t.localShift.toPrecision(3)+
            ' cycles within this bracket. The full-trace method comparison checks the shifted threshold.';
        }
      });
    }
    chart.heading.textContent = runNames[run]+' · Simulated fluorescence · Cycle '+cycle+' / '+count;
    arms.forEach(({y},i) => {
      const p=chart.wells[i], reading=y[cycle-1], currentX=x(cycle-1,domain);
      p.value.className = well===i+1 ? 'linked-reading-value' : 'linked-peer-value';
      p.value.textContent = Number.isFinite(reading)?displayNumber(reading,3)+' detector units':'Reading unavailable';
      p.svg.setAttribute('aria-label','A0'+(i+1)+' simulated fluorescence at cycle '+cycle+', '+p.value.textContent);
      p.marker.setAttribute('x1',currentX);
      p.marker.setAttribute('x2',currentX);
      p.point.setAttribute('class',well===i+1?'linked-reading-point':'linked-peer-point');
      p.point.setAttribute('cx',currentX);
      p.point.style.display=Number.isFinite(reading)?'':'none';
      if(Number.isFinite(reading))p.point.setAttribute('cy',chart.y(reading));
      Object.assign(p.point.dataset,{run,well:i+1,cycle,reading});
    });
  }
  return {render,recordNative,displayNumber,crossings,cycleCount,firstCrossing,thresholdComparison,shiftedSummary};
})();
