/* SPDX-License-Identifier: GPL-3.0-only
 * Local exports for the qualification reader. Keep the report independent
 * of the shell, the currently visible tab and the device filter.
 */
window.MissyIQExports = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, text) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  };
  const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const slug = s => String(s).replace(/[^a-z0-9._-]+/ig, '_').replace(/^\.+/, '').slice(0, 95) || 'chart';
  const practice = () => !!qualificationCsvScope().header;
  const scope = () => practice() ? 'PRACTICE ONLY · Embedded QC training data' : 'MISSY IXO IQ · Equipment qualification';
  const source = r => slug(r.name.replace(/\.ixo$/i, '')) + '-' + r.sha.slice(0, 8);
  const dark = '#1c2637';
  const formats = ['SVG', 'PNG', 'CSV'];

  // Replay the reader's drawing functions to vector primitives, so axes,
  // reference bands and scatter points use the same positions as the canvas.
  function vectorCanvas(width, height) {
    const parts = [];
    let path, circle, dash = '';
    function paint(stroke) {
      const style = stroke ? 'fill="none" stroke="' + ctx.strokeStyle + '" stroke-width="' + ctx.lineWidth + '"' + dash
        : 'fill="' + ctx.fillStyle + '"';
      if (circle || path) parts.push('<' + (circle || 'path d="' + path + '"') + ' ' + style + ' opacity="' + ctx.globalAlpha + '"/>');
    }
    const ctx = {
      globalAlpha: 1, lineWidth: 1,
      clearRect() { parts.length = 0; },
      beginPath() { path = ''; circle = ''; },
      moveTo(x, y) { if (Number.isFinite(x+y)) path += 'M' + x + ' ' + y; },
      lineTo(x, y) { if (Number.isFinite(x+y)) path += (path ? 'L' : 'M') + x + ' ' + y; },
      arc(x, y, r) { if (Number.isFinite(x+y+r)) circle = 'circle cx="' + x + '" cy="' + y + '" r="' + r + '"'; },
      stroke() { paint(true); },
      fill() { paint(false); },
      setLineDash(d) { dash = d.length ? ' stroke-dasharray="' + d.join(' ') + '"' : ''; },
      fillRect(x,y,w,h) {
        parts.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + this.fillStyle + '"/>');
      },
      fillText(text,x,y) {
        parts.push('<text x="' + x + '" y="' + y + '" font-size="' + parseFloat(this.font) +
          '" text-anchor="' + (this.textAlign === 'center' ? 'middle' : 'start') + '" fill="' + this.fillStyle + '">' + xml(text) + '</text>');
      }
    };
    return {width, height, getContext: () => ctx, content: () => parts.join('')};
  }

  function figure(name, title, csv, drawing) {
    const w = drawing.width, h = drawing.height + 54;
    const label = (s,y,size) => '<text x="12" y="' + y + '" font-size="' + size + '" fill="#eef5ff"' +
      (s.length * size * .62 > w-24 ? ' textLength="' + (w-24) + '" lengthAdjust="spacingAndGlyphs"' : '') + '>' + xml(s) + '</text>';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h +
      '" font-family="Arial, sans-serif"><rect width="100%" height="100%" fill="' + dark + '"/>' +
      label(scope(),19,12) + label(title,40,14) + '<g transform="translate(0 50)">' + drawing.content() + '</g></svg>';
    return {name:qualificationCsvScope().name(name), csv, svg, w, h};
  }

  function plotted(fig, svg) {
    if (!svg) return fig;
    const copy = svg.cloneNode(true);
    copy.removeAttribute('xmlns');
    copy.removeAttribute('style');
    const vb = svg.viewBox.baseVal;
    const w = 880, h = Math.round(w * vb.height / vb.width);
    copy.setAttribute('width', w);
    copy.setAttribute('height', h);
    const bg = getComputedStyle(svg).backgroundColor;
    const fallback = svg.closest('.qc-plot') ? dark : '#fff';
    const color = bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent' ? fallback : bg;
    const body = '<rect width="' + w + '" height="' + h + '" fill="' + color + '"/>' + new XMLSerializer().serializeToString(copy);
    return figure(fig.base, fig.title, fig.csv, {width:w, height:h, content:()=>body});
  }

  async function encode(fig, format) {
    if (format === 'CSV') return new Blob([fig.csv], {type:'text/csv;charset=utf-8'});
    const svg = new Blob([fig.svg], {type:'image/svg+xml;charset=utf-8'});
    if (format === 'SVG') return svg;
    const image = new Image(), url = URL.createObjectURL(svg);
    try {
      image.src = url;
      await image.decode();
      const canvas = el('canvas');
      canvas.width = 2*fig.w;
      canvas.height = 2*fig.h;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return await new Promise((ok,fail) => canvas.toBlob(b => b ? ok(b) : fail(Error('PNG encoding failed')), 'image/png'));
    } finally { URL.revokeObjectURL(url); }
  }

  function save(name, blob) {
    const a = el('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  function install({state, oldCurves, oldPanel, trendRows, stage, reportBody}) {
    function curves(r, pos) {
      const make = id => vectorCanvas($(id).width, $(id).height);
      const output = {amp:make('ampCanvas'), melt:make('meltCanvas')};
      oldCurves(r, pos, output);
      return [output.amp, output.melt].map((drawing, i) => {
        if (!drawing.samples) return null;
        const {xs,ys,raw,set,channel} = drawing.samples;
        const name = i ? 'melting' : 'amplification';
        const well = wellName(pos), selection = r.acquisitionSelection;
        const meta = i ? r.meltMeta?.find(m => m.set === set) : null;
        const rows = [['scope','file','source_sha256','serial','well','channel',
          ...(i ? ['melt_set','temperature_C','fluorescence','neg_dF_dT'] : ['program','segment','cycle','fluorescence'])]];
        const prefix = [scope(),r.name,r.sha,r.serial,well,i ? meta?.channel : channel];
        for (let k=0;k<ys.length;k++) {
          if (!Number.isFinite(xs[k]) || !Number.isFinite(ys[k])) continue;
          rows.push([...prefix,...(i ? [set,xs[k],raw[k],ys[k]] : [selection?.program,selection?.segment,xs[k],ys[k]])]);
        }
        if (rows.length === 1) return null;
        const base = source(r)+'-'+well+'-'+name;
        const title = r.name+' · '+well+' · '+(i ? 'Melting (−dF/dT)' : 'Amplification (fluorescence)');
        return {...figure(base,title,rows.map(csvRow).join(''),drawing),base,title};
      });
    }

    function trend(runs,i) {
      const sn = runs[0].serial, drawing = vectorCanvas(560,240);
      const key = i ? 'tmp' : 'cq';
      const band = r => r._profile ? [r._profile[key].lo,r._profile[key].hi] : null;
      oldPanel(drawing,runs,r=>i ? r._tmpMed : r._cq.mean,band,serialColor(sn),
        i ? {unit:' °C',dec:3} : {err:r=>r._cq.sd,scatter:r=>valuesFor(r.cp,PCR_WELLS),dec:3});
      const base = slug(sn)+(i ? '-tm' : '-cq');
      const title = sn+' · '+(i ? 'Amplicon Tm · median (°C)' : 'Crossing point · mean Cq ± SD');
      return {...figure(base,title,trendRows(runs,i),drawing),base,title};
    }
    function byDevice(sn) {
      return RUNS.filter(r=>String(r.serial)===sn).sort((a,b)=>(+a.date||0)-(+b.date||0));
    }
    function plate(r,metric) {
      const {map,lo,hi,unit,dec} = plateData(r,metric);
      const label = Array.from($('plateMetric').options).find(o=>o.value===metric).textContent;
      const rows = [['scope','file','source_sha256','serial','well','metric','unit','value']];
      const parts = [];
      const text = (x,y,v) => parts.push('<text x="'+x+'" y="'+y+'" font-size="13" fill="#eef5ff" text-anchor="middle">'+xml(v)+'</text>');
      const prefix = [scope(),r.name,r.sha,r.serial];
      for (let p=0;p<96;p++) {
        const v=map[p], finite=Number.isFinite(v), x=38+72*(p%12), y=28+50*Math.floor(p/12);
        rows.push([...prefix,wellName(p),metric,unit,finite?v:'']);
        if(p<12)text(x+34,18,p+1);
        if(p%12===0)text(18,y+28,wellName(p)[0]);
        parts.push('<rect x="'+x+'" y="'+y+'" width="68" height="46" rx="4" fill="'+heat(v,lo,hi)+'"/>');
        parts.push('<text x="'+(x+34)+'" y="'+(y+28)+'" font-size="12" text-anchor="middle" fill="white" stroke="#101624" stroke-width="2.4" paint-order="stroke">'+(finite?v.toFixed(dec):'—')+'</text>');
      }
      text(455,448,'Colour range '+lo.toFixed(dec)+' to '+hi.toFixed(dec)+' '+unit+' · — no value');
      return figure(source(r)+'-plate-'+metric,r.name+' · '+label,rows.map(csvRow).join(''),{width:912,height:460,content:()=>parts.join('')});
    }

    const style = el('style',`
      .iq-exports {display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:9px 0 6px;flex-shrink:0}
      body .iq-exports button {font:600 13px/1.3 system-ui;cursor:pointer;background:#261d33;color:#efdafa;border:1px solid #ac8ac5;border-radius:20px;min-height:34px;padding:6px 16px}
      body .iq-exports button:hover {background:#443252}
      body .iq-exports button:focus-visible {outline:3px solid #52dfda;outline-offset:2px}
      body .iq-exports button:disabled {opacity:.55;cursor:wait}
      body .iq-exports .iq-bundle {background:#ffad74;color:#180e14;border:0;min-height:40px}
      body .iq-exports .iq-bundle:hover {background:#ffc49c}
      .iq-exports output {font:13px/1.4 system-ui;color:inherit;overflow-wrap:anywhere}
      @media screen and (max-height:800px) and (min-width:821px) {
        #curveCard .grid2 canvas {width:auto;max-width:100%;height:auto;max-height:clamp(150px,calc(100vh - 505px),260px)}
        #curveCard .iq-exports {margin-top:5px}
      }
      @media print {.iq-exports {display:none!important}}
    `);
    document.head.append(style);
    function controls(after,label,get) {
      const row=el('div'), status=el('output');
      row.className='iq-exports';
      row.setAttribute('role','group');
      row.setAttribute('aria-label','Download '+label);
      for(const fmt of formats) {
        const b=el('button',fmt);
        b.type='button';
        b.title='Download '+label+' ('+fmt+')';
        b.onclick=async()=>{
          b.disabled=true;
          try {
            if(state.busy||!RUNS.length)throw Error('Wait for a complete analysis.');
            const f=get();
            if(!f?.csv)throw Error('No recorded data for this chart.');
            save(f.name+'.'+fmt.toLowerCase(),await encode(f,fmt));
            status.textContent=fmt+' ready';
          } catch(e) { status.textContent=e.message; }
          finally { b.disabled=false; }
        };
        row.append(b);
      }
      row.append(status);
      after.after(row);
    }
    const selected = () => RUNS[SEL];
    for(const [i,id] of ['ampCanvas','meltCanvas'].entries()){
      const cv=$(id);
      controls(cv,i?'melting curve':'amplification curve',()=>{
        const f=curves(selected(),Number($('wellSel').value))[i];
        return f && plotted(f,cv.parentElement.querySelector('.qc-plot svg'));
      });
    }
    controls($('plateLegend'),'plate',()=>plate(selected(),$('plateMetric').value));
    function attachTrends() {
      for(const group of $('trendContainer').querySelectorAll('.qc-trend-device')){
        group.querySelectorAll('canvas').forEach((cv,i)=>{
          const anchor=cv.closest('.qc-game-chart-wrap')||cv;
          if(anchor.parentElement.querySelector('.iq-exports'))return;
          const sn=group.dataset.deviceSn;
          controls(anchor.parentElement.querySelector('.qc-plot')||anchor,sn+(i?' Tm':' Cq'),()=>
            plotted(trend(byDevice(sn),i),cv.parentElement.querySelector('.qc-plot svg')));
        });
      }
    }
    new MutationObserver(attachTrends).observe($('trendContainer'),{childList:true});
    attachTrends();

    // The gallery may replace its SVG on every selection. Resolve its data
    // through the reader while the selected figure is still connected.
    function attachFigures(container) {
      for(const svg of container.querySelectorAll('svg')){
        if(svg.parentElement.querySelector(':scope > .iq-exports'))continue;
        const title=svg.parentElement.querySelector('figcaption,h3')?.textContent||'Chart';
        controls(svg,title,()=>{
          const csv=window.missyExportRows(svg);
          return csv && plotted({base:slug(title),title,csv},svg);
        });
      }
    }
    for (const host of [stage,reportBody]){
      new MutationObserver(()=>attachFigures(host)).observe(host,{childList:true,subtree:host===reportBody});
    }

    const bundleButtons=[];
    const note='All analysed runs and wells · Charts for all instruments, the selected plate metric and the selected well in each run.';
    async function bundle() {
      const say=text=>bundleButtons.forEach(x=>x.status.textContent=text);
      if(state.busy||!RUNS.length){say('Load qualification files and wait for analysis to finish.');return;}
      bundleButtons.forEach(x=>x.button.disabled=true);
      try {
        say('Preparing analysis tables…');
        await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
        if(state.busy||!RUNS.length)throw Error('Analysis is changing. Please try again.');
        const scopeInfo=qualificationCsvScope(), count=RUNS.length;
        const pos=Number($('wellSel').value), metric=$('plateMetric').value;
        const zipName=scopeInfo.name('MISSY-IXO-IQ-'+count+'-runs.zip');
        const entries=[], sums=[['file','sha256','kind','scope'].map(csvCell).join(',')+'\n'];
        const label=scope();
        const add=(name,bytes)=>{
          const data=bytesFrom(bytes);
          entries.push({name,data});
          sums.push(csvRow([name,jsSha256(data),'generated export',label]));
        };
        const charts=[],missing=[];
        // Capture every table and drawing before yielding to the browser.
        // Changes to the active well or profile cannot mix two analyses.
        for(const [i,r] of RUNS.entries()){
          sums.push(csvRow([r.name,r.sha,'source IXO (not included)',label]));
          const dir='runs/'+String(i+1).padStart(3,'0')+'/';
          charts.push([dir,plate(r,metric)]);
          curves(r,pos).forEach((f,j)=>{
            if(f)charts.push([dir,f]);
            else missing.push([r.name,wellName(pos),j?'melting':'amplification']);
          });
        }
        let device=0;
        for(const sn of new Set(RUNS.map(r=>String(r.serial)))){
          const runs=byDevice(sn), dir='instruments/'+String(++device).padStart(3,'0')+'/';
          for(const i of [0,1])charts.push([dir,trend(runs,i)]);
        }
        for(const [name,fn] of Object.entries({qc_summary:csvSummary,per_well_metrics:csvMetrics,
          amplification_curves:csvAmp,melting_curves:csvMelt,acquisition_records_v2:csvAcquisitionRecords})){
          add(scopeInfo.name(name+'.csv'),fn());
        }
        add('missy_ixo_iq_metadata.jsonld',machineMetadataJSON());
        add('analysis.json',JSON.stringify({scope:label,runs:count,plateMetric:metric,well:wellName(pos),
          coverage:note,unavailableCurves:missing,sourceFilesIncluded:false},null,2));
        let done=0;
        for(const [dir,fig] of charts){
          say('Preparing chart '+(++done)+' of '+charts.length+'…');
          for(const fmt of formats){
            const blob=await encode(fig,fmt);
            add(dir+fig.name+'.'+fmt.toLowerCase(),new Uint8Array(await blob.arrayBuffer()));
          }
        }
        entries.push({name:'manifest.csv',data:sums.join('')});
        say('Compressing tables and charts…');
        save(zipName,new Blob([await makeAnalysisZip(entries)],{type:'application/zip'}));
        say(count+' runs · '+charts.length+' charts · ZIP ready'+(missing.length?' · '+missing.length+' missing curves listed in analysis.json':''));
      } catch(e) { say('Bundle unavailable · '+e.message); }
      finally { bundleButtons.forEach(x=>x.button.disabled=false); }
    }
    for(const id of ['runsCard','dlCard']){
      const row=el('div'),button=el('button','Download bundle (ZIP)'),status=el('output',note);
      row.className='iq-exports';
      button.className='iq-bundle';
      button.type='button';
      button.onclick=bundle;
      row.append(button,status);
      $(id).querySelector('h2').after(row);
      bundleButtons.push({button,status});
    }
  }
  return {install};
})();

// A local file iframe is opaque to the console. Identify only an actual workspace.
if(location.protocol==='file:' && parent!==self){
 addEventListener('load',()=>{
   const id=['qc-main'].find(key=>document.getElementById(key)?.dataset.iqReady==='yes' && document.querySelector('link[href$="shared/workspace.css"]')?.sheet);
   if(id)parent.postMessage({type:'shell-local-marker',id},'*');
 },{once:true});
}
