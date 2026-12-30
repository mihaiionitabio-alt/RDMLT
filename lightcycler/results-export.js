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

  // MiniWall-inspired navigation. Each run keeps its source identity, even when
  // several observations occupy the same instrument and UTC date.
  function installComparison(controls) {
    const grid=el('details'), toolbar=el('div'), label=el('label','Metric '),
      metric=el('select'), swap=el('button','Swap axes'), hint=el('p'),
      viewport=el('div'), detail=el('section');
    grid.id='iq-comparison';
    const style=el('style',`
      #iq-comparison{margin:1em 0;max-width:100%;font:500 clamp(15px,.8vw,22px)/1.45 system-ui;color:var(--ms-ink,#f2ecf5)}
      #iq-comparison summary{cursor:pointer;color:var(--ms-action,#ffae76);font-weight:700;padding:.65em 0}
      #iq-comparison :is(button,select){min-height:44px;padding:.4em .8em;cursor:pointer;font:inherit}
      #iq-comparison button{background:var(--ms-control,#302538);color:inherit;border:1px solid var(--ms-boundary,#b192be);border-radius:.5em}
      #iq-comparison button:is(:hover,[aria-pressed=true]){border-color:var(--ms-focus,#70dfdf);box-shadow:inset 0 0 0 2px var(--ms-focus,#70dfdf)}
      #iq-comparison>div:first-of-type,#iq-comparison .iq-exports{display:flex;align-items:center;gap:.6em;flex-wrap:wrap}
      #iq-comparison [role=region]{overflow:auto;max-height:46vh;scroll-padding:4em 1em 1em 10em}
      #iq-comparison table{font:inherit;border-collapse:separate;border-spacing:.3em;width:100%;min-width:0;table-layout:auto;margin:0}
      #iq-comparison :is(td,th){background:var(--ms-panel,#1f1626);color:inherit;white-space:normal;text-align:center;padding:.5em;font:inherit;vertical-align:middle;border:0;overflow-wrap:anywhere}
      #iq-comparison th{position:sticky;z-index:1;font-weight:700;color:var(--ms-action,#ffae76)}
      #iq-comparison thead th{top:0}
      #iq-comparison tr th:first-child{left:0;min-width:9em;max-width:12em}
      #iq-comparison thead th:first-child{z-index:2}
      #iq-comparison td{min-width:12em}
      #iq-comparison td button{display:block;width:100%;padding:.6em}
      #iq-comparison td button:focus-visible{outline:3px solid var(--ms-focus,#70dfdf);outline-offset:2px}
      #iq-comparison td button+button{margin-top:.55em}
      #iq-comparison td small{display:block;font:inherit;font-size:max(14px,.86em)}
      #iq-comparison .iq-track{display:block;margin:.6em .55em .25em;height:3px;background:var(--ms-boundary,#b192be)}
      #iq-comparison .iq-track::before{content:'';display:block;width:.85em;height:.85em;border-radius:50%;background:var(--ms-focus,#70dfdf);position:relative;left:var(--position);transform:translate(-50%,calc(1.5px - 50%))}
      #iq-comparison td button[data-reference] small::before{content:'Reference · ';color:var(--ms-focus,#70dfdf)}
      #iq-comparison .iq-pair{display:flex;flex-wrap:wrap;gap:.45em;margin-block:.6em}
      #iq-comparison .iq-pair div{flex:1 1 13em;min-width:0;background:var(--ms-panel,#1f1626);border-left:3px solid var(--ms-focus,#70dfdf);padding:.55em .75em;font-variant-numeric:tabular-nums}
      #iq-comparison .iq-pair span{display:block}
      #iq-comparison section{overflow-wrap:anywhere;scroll-margin-block:7em}
      #iq-comparison img{display:block;width:min(100%,47em);height:auto;margin:.65em 0}
    `);
    document.head.append(style);
    metric.id='iq-comparison-metric';
    metric.add(new Option('Mean Cq (cycles)','cq'));
    metric.add(new Option('Mean amplicon Tm (°C)','tm'));
    label.append(metric);
    swap.type='button';
    toolbar.append(label,swap);
    viewport.tabIndex=0;
    viewport.setAttribute('role','region');
    viewport.setAttribute('aria-label','Run comparison by instrument and UTC date');
    hint.setAttribute('role','status');
    grid.append(el('summary','Compare instruments and dates'),toolbar,hint,viewport,detail);
    $('trendContainer').before(grid);
    let transpose=false, selected, current, reference, returnLink;
    const unpin=el('button');
    unpin.type='button';unpin.hidden=true;toolbar.append(unpin);
    function pin(item){
      if(reference)reference.button.removeAttribute('data-reference');
      reference=item;
      unpin.hidden=!item;
      if(item){
        item.button.setAttribute('data-reference','');
        unpin.textContent='Clear reference · Run '+item.index;
        unpin.title=item.sn+' · '+item.day+' · '+item.r.name;
      }
    }
    unpin.onclick=()=>{pin(null);closeRun(false);metric.focus()};
    // Select by source object, never by date, serial or array position alone.
    function showPair(item){
      if(!reference||reference.r===item.r)return;
      const a=reference,b=item, match=a.group===b.group&&a.group.id>0;
      const pair=el('div');pair.className='iq-pair';
      const readings=[a,b].map(x=>[x.r._cq?.mean,x.r._tmpMed]);
      const delta=readings[0].map((v,i)=>match&&Number.isFinite(v)&&Number.isFinite(readings[1][i])?readings[1][i]-v:null);
      function card(title,values,extra,sign){
        const column=el('div');
        column.append(el('strong',title));
        values.forEach((v,i)=>{
          const unit=i?' °C':' cycles',name=i?'Mean Tm':'Mean Cq';
          column.append(el('span',name+' · '+(Number.isFinite(v)?(sign&&v>0?'+':'')+v.toFixed(3)+unit:'—')));
        });
        column.append(el('small',extra));pair.append(column);
      }
      [a,b].forEach((x,i)=>card((i?'Selected':'Reference')+' · Run '+x.index,readings[i],x.sn+' · '+x.day));
      card('Selected − reference',delta,match?'Protocol '+a.group.id:'Different or unknown protocols',true);
      detail.append(pair);
    }
    function closeRun(focus) {
      returnLink?.remove();
      returnLink=null;
      detail.replaceChildren();
      if(selected) {
        selected.setAttribute('aria-pressed','false');
        if(focus)selected.focus();
      }
      selected=null;current=null;
    }
    function expand(item,button,caption,unit,restore=false) {
      if(selected===button){closeRun(true);return;}
      closeRun(false);
      selected=button;current=item;
      button.setAttribute('aria-pressed','true');
      const {r,index,day,sn,value,group}=item;
      const back=el('button','Back to grid');
      back.type='button';
      back.onclick=()=>closeRun(true);
      const title='Run '+index+' · '+sn+' · '+day+' · '+caption;
      detail.append(el('h3',title),back,el('p',r.name+' · '+(group.id?'Protocol '+group.id+' · '+group.signature:'Protocol unavailable')));
      const mark=el('button',reference?.r===r?'Clear reference':'Pin as reference');
      mark.type='button';
      mark.onclick=()=>{pin(reference?.r===r?null:item);closeRun(true)};
      back.after(' ',mark);
      // A repeated date or label must never select the wrong instrument or run.
      const device=Array.from($('trendContainer').querySelectorAll('.qc-trend-device'))
        .find(node=>node.iqInspect?.runs.includes(r));
      if(device){
        const inspect=el('button','Show in trends');
        inspect.type='button';
        inspect.onclick=()=>{
          if(!device.isConnected||!RUNS.includes(r))return;
          const select=device.iqInspect.hold(r);
          if(!select)return;
          returnLink?.remove();
          returnLink=el('button','Back to run '+index);
          returnLink.type='button';
          returnLink.onclick=()=>{
            returnLink.remove();
            inspect.focus({preventScroll:true});
            detail.scrollIntoView({block:'center'});
          };
          select.closest('.iq-linked').append(returnLink);
          select.focus({preventScroll:true});
          device.scrollIntoView({block:'center'});
        };
        mark.after(' ',inspect);
      }
      showPair(item);
      if(Number.isFinite(value)){
        const drawing=vectorCanvas(680,102), ctx=drawing.getContext('2d');
        ctx.font='17px sans-serif';ctx.textAlign='center';ctx.fillStyle='#f2ecf5';
        ctx.fillText(value.toFixed(3)+' '+unit,340,23);
        if(group.comparable){
          ctx.fillStyle='#ada2bf';ctx.fillRect(84,49,512,3);
          ctx.beginPath();ctx.arc(84+item.fraction*512,50,8,0,Math.PI*2);
          ctx.fillStyle='#6be4da';ctx.fill();
          ctx.fillStyle='#f2ecf5';
          ctx.fillText(group.min.toFixed(3),84,84);
          ctx.fillText(group.max.toFixed(3),596,84);
          ctx.fillText('Observed range · protocol '+group.id,340,84);
        } else ctx.fillText('No comparable range',340,70);
        const csv=csvRow(['scope','run','serial','date_utc','source_file','source_sha256','protocol_signature',
          metric.value==='cq'?'cq_mean_cycles':'amplicon_tm_mean_C','scale_min','scale_max'])+
          csvRow([scope(),index,r.serial,day,r.name,r.sha,group.signature,value,group.comparable?group.min:'',group.comparable?group.max:'']);
        const fig=figure('run-'+index+'-'+metric.value+'-'+source(r),title,csv,drawing);
        const img=el('img');
        img.alt=caption+' '+value.toFixed(3)+(group.comparable?' · observed range '+group.min.toFixed(3)+' to '+group.max.toFixed(3):' · no comparable range');
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(fig.svg);
        detail.append(img);
        controls(img,title,()=>fig);
      } else detail.append(el('p','Measurement unavailable'));
      if(restore)return;
      back.focus({preventScroll:true});
      detail.scrollIntoView({block:'center',behavior:'instant'});
    }
    function redraw(preserve=false){
      const keep=preserve&&current?.r,base=reference?.r;
      let active;
      closeRun(false);
      pin(null);
      viewport.replaceChildren();
      hint.textContent='';
      if(!grid.open || !RUNS.length)return;
      const groups=new Map(), buckets=new Map(), days=new Set(), instruments=new Set();
      const cq=metric.value==='cq', unit=cq?'cycles':'°C', caption=metric.selectedOptions[0].text;
      let count=0, known=0;
      RUNS.forEach((r,i)=>{
        if(qcTrendDevice!==null && qcTrendDevice!==r.serial)return;
        const sn=String(r.serial||'').trim()||'Unknown instrument · run '+(i+1);
        const day=r.date&&Number.isFinite(+r.date)?r.date.toISOString().slice(0,10):'Date unavailable';
        const signature=r.observedProvenance?.protocolSignature||'';
        // Never combine unidentified protocols. A shared scale is descriptive,
        // never a certificate band or a qualification decision.
        const key=signature||Symbol();
        if(!groups.has(key))groups.set(key,{signature,id:signature?++known:0,min:Infinity,max:-Infinity});
        const group=groups.get(key), value=cq?r._cq?.mean:r._tmpMed;
        if(Number.isFinite(value)){
          group.min=Math.min(value,group.min);
          group.max=Math.max(value,group.max);
        }
        instruments.add(sn);days.add(day);count++;
        if(!buckets.has(sn))buckets.set(sn,new Map());
        const row=buckets.get(sn);
        if(!row.has(day))row.set(day,[]);
        row.get(day).push({r,index:i+1,sn,day,value,group});
      });
      const names=[...instruments].sort(), dates=[...days].sort();
      const rows=transpose?dates:names, columns=transpose?names:dates;
      hint.textContent=count+' runs · '+(transpose?'Dates by instrument':'Instruments by date')+
        ' · UTC · Pin a run to compare. Dots show the observed range per protocol.';
      const table=el('table'), head=table.createTHead().insertRow(), body=table.createTBody();
      table.setAttribute('aria-label',caption);
      for(const name of [transpose?'Date (UTC)':'Instrument',...columns]){
        const th=el('th',name);th.scope='col';head.append(th);
      }
      for(const name of rows){
        const tr=body.insertRow(), th=el('th',name);th.scope='row';tr.append(th);
        for(const col of columns){
          const td=tr.insertCell(), items=buckets.get(transpose?col:name)?.get(transpose?name:col);
          if(!items){td.textContent='No run';continue;}
          for(const item of items){
            const {r,index,sn,day,value,group}=item;
            const button=el('button');
            button.type='button';button.title=r.name;
            button.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown Home End');
            const title='Run '+index+' · '+(group.id?'Protocol '+group.id:'Unknown protocol');
            const reading=Number.isFinite(value)?value.toFixed(3)+' '+unit:'Unavailable';
            button.setAttribute('aria-label',[title,sn,day,caption,reading,r.name].join(' · '));
            button.setAttribute('aria-pressed','false');
            button.append(el('small',title),el('strong',reading));
            group.comparable=group.id>0&&group.min<group.max;
            if(group.comparable&&Number.isFinite(value)){
              const track=el('span');track.className='iq-track';
              item.fraction=(value-group.min)/(group.max-group.min);
              track.style.setProperty('--position',item.fraction*100+'%');
              button.append(track);
            }
            item.button=button;
            if(r===base)pin(item);
            if(r===keep)active=item;
            button.onclick=()=>expand(item,button,caption,unit);
            td.append(button);
          }
        }
      }
      viewport.append(table);
      if(active)expand(active,active.button,caption,unit,true);
    }
    // Move among actual runs, skipping empty cells. Stacked runs remain
    // individually reachable even when instrument and date are identical.
    viewport.addEventListener('keydown',e=>{
      const button=e.target.closest('td button');
      if(!button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const row=button.closest('tr'), cell=button.closest('td');
      const horizontal=['ArrowLeft','ArrowRight','Home','End'].includes(e.key);
      const vertical=['ArrowUp','ArrowDown'].includes(e.key);
      if(!horizontal&&!vertical)return;
      const choices=horizontal ? Array.from(row.querySelectorAll('td button')) :
        Array.from(row.parentElement.querySelectorAll('td:nth-child('+(cell.cellIndex+1)+') button'));
      const index=choices.indexOf(button);
      const i=e.key==='Home'?0:e.key==='End'?choices.length-1:
        index+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);
      e.preventDefault();e.stopPropagation();
      if(choices[i])choices[i].focus();
    });
    grid.ontoggle=()=>redraw();
    metric.onchange=()=>redraw(true);
    swap.onclick=()=>{transpose=!transpose;redraw(true);};
    grid.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&selected){e.preventDefault();e.stopPropagation();closeRun(true);}
    });
    new MutationObserver(()=>redraw()).observe($('trendContainer'),{childList:true});
  }

  function install({state, oldCurves, oldPanel, trendRows, stage, reportBody}) {
    function curves(r, pos, reasons = []) {
      const make = id => vectorCanvas($(id).width, $(id).height);
      const output = {amp:make('ampCanvas'), melt:make('meltCanvas')};
      oldCurves(r, pos, output);
      return [output.amp, output.melt].map((drawing, i) => {
        if (!drawing.samples) { reasons[i] = 'series-absent'; return null; }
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
        if (rows.length === 1) {
          reasons[i] = ys.length ? 'no-finite-pairs' : 'series-empty';
          return null;
        }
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
      const title = sn+' · '+(i ? 'Amplicon Tm · mean (°C)' : 'Crossing point · mean Cq ± SD');
      return {...figure(base,title,trendRows(runs,i),drawing),base,title};
    }
    function byDevice(sn) {
      return RUNS.filter(r=>String(r.serial)===sn).sort((a,b)=>(+a.date||0)-(+b.date||0));
    }
    function plate(r,metric) {
      const {map, lo, hi, unit, dec: defaultDecimals} = plateData(r, metric);
      const dec = metric === 'cq' ? 4 : defaultDecimals;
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
      .iq-linked{display:flex;align-items:center;gap:.45em .75em;flex-wrap:wrap;font:500 clamp(13px,.87vw,19px)/1.4 system-ui;margin:.6em 0;max-width:100%}
      .iq-linked label{display:flex;align-items:center;gap:.4em;flex-wrap:wrap;max-width:100%}
      .iq-linked select,.iq-linked button{font:inherit;min-height:44px;background:var(--panel2,#201729);color:inherit;border:1px solid var(--line,#79648c);border-radius:.5em;max-width:100%;padding:.32em .52em}
      .iq-linked button{min-width:5.2em;cursor:pointer}
      .iq-linked button[aria-pressed=true]{background:#8beae8;color:#161225}
      .iq-linked :focus-visible{outline:3px solid #8beae8;outline-offset:2px}
      .iq-linked div{display:flex;gap:.4em 1em;flex-wrap:wrap;font-variant-numeric:tabular-nums}
      .iq-linked div span{padding-left:.6em;border-left:3px solid var(--ms-focus,#8beae8)}
      .iq-linked-mark{position:absolute;width:0;pointer-events:none;z-index:1;border-left:2px dashed #ffe3a3}
      .iq-linked-mark::after{content:'';position:absolute;top:var(--reading);left:-1px;transform:translate(-50%,-50%);border:3px solid #ffe3a3;border-radius:50%;box-shadow:0 0 0 1px #191225;width:15px;height:15px}
      @media print{.iq-linked,.iq-linked-mark{display:none}}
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
    function controls(after,label,get,cv) {
      const row=el('div'), status=el('output');
      row.className='iq-exports';
      row.setAttribute('role','group');
      row.setAttribute('aria-label','Download '+label);
      for(const fmt of formats) {
        const b=el('button',fmt);
        b.type='button';
        b.title='Download '+label+' ('+fmt+')';
        b.onclick=async()=>{
          const hadFocus=document.activeElement===b;
          b.disabled=true;
          try {
            if(state.busy||!RUNS.length)throw Error('Wait for a complete analysis.');
            const f=get();
            if(!f?.csv)throw Error('No recorded data for this chart.');
            save(f.name+'.'+fmt.toLowerCase(),await encode(f,fmt));
            status.textContent=fmt+' ready';
          } catch(e) { status.textContent=e.message; }
          finally {
            b.disabled=false;
            if(hadFocus&&b.isConnected&&document.activeElement===document.body)b.focus({preventScroll:true});
          }
        };
        if(cv && fmt==='SVG')cv.iqSaveSVG=()=>b.click();
        row.append(b);
      }
      if(cv?.closest('.qc-trend-device')){
        const note=el('span','CSV includes the full device series at every zoom.');
        note.className='hint';
        row.append(note);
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
      },cv);
    }
    controls($('plateLegend'),'plate',()=>plate(selected(),$('plateMetric').value));
// The local run object identifies a pair. A date is only a plot coordinate.
    // Keep the inspection overlay outside the exported canvas / SVG.
    const linked=new Map();
    const resizer=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
      for(const {target} of entries)target.iqRefresh?.();
    }):null;
    function inspectPair(group){
      const views=Array.from(group.querySelectorAll('canvas'));
      if(views.length!==2||group.querySelector('.iq-linked')||group.querySelector('.qc-game-target'))return;
      const sn=group.dataset.deviceSn,runs=byDevice(sn);
      if(!runs.length||views.some(cv=>!cv.iqGeometry))return;
      const bar=el('div'),select=el('select'),hold=el('button','Hold'),values=el('div');
      bar.className='iq-linked';bar.setAttribute('role','group');
      bar.setAttribute('aria-label','Linked trends for '+(sn||'unknown device'));
      const label=el('label','Linked run ');
      label.append(select);hold.type='button';
      hold.title='Hold this run while moving the pointer across the plots';
      hold.setAttribute('aria-label','Hold linked run');
      const utc=r=>r.date && Number.isFinite(+r.date)?r.date.toISOString().slice(0,10):'Undated';
      for(const [i,r] of runs.entries()){
        const opt=new Option('Run '+(RUNS.indexOf(r)+1)+' · '+utc(r),String(i));
        opt.title=r.name+' · '+r.sha;select.add(opt);
      }
      const outputs=views.map(()=>el('span'));values.append(...outputs);
      values.setAttribute('role','status');values.setAttribute('aria-atomic','true');
      bar.append(label,hold,values);
      group.querySelector('.grid2').before(bar);
      const old=linked.get(sn);
      let current=runs.includes(old?.current)?old.current:runs.at(-1),locked=current===old?.current&&old.locked;
      const markers=views.map((cv,i)=>{
        const {target}=cv.iqGeometry,root=target.parentElement;
        if(getComputedStyle(root).position==='static')root.style.position='relative';
        const marker=el('div');marker.className='iq-linked-mark';marker.setAttribute('aria-hidden','true');
        marker.hidden=true;root.append(marker);
        function position(point){
          const {x,y}=point;
          if(target===cv){
            const r=cv.getBoundingClientRect();
            return [r.left+cv.clientLeft+x*cv.clientWidth/cv.width,r.top+cv.clientTop+y*cv.clientHeight/cv.height];
          }
          const screen=target.getScreenCTM();
          if(!screen)return [NaN,NaN];
          const mapped=new DOMPoint(x,y).matrixTransform(screen);
          return [mapped.x,mapped.y];
        }
        const refresh=()=>{
          const {points,top,bottom}=cv.iqGeometry;
          const point=points.find(p=>p.r===current);
          marker.hidden=true;
          if(!point||!target.clientWidth)return;
          const [x,y]=position(point),rect=root.getBoundingClientRect();
          if(!Number.isFinite(x)||!Number.isFinite(y))return;
          const start=position({x:point.x,y:top})[1];
          const end=position({x:point.x,y:bottom})[1];
          marker.style.left=(x-rect.left-root.clientLeft)+'px';
          marker.style.top=(start-rect.top-root.clientTop)+'px';
          marker.style.height=(end-start)+'px';
          marker.style.setProperty('--reading',(y-start)+'px');
          marker.hidden=false;
        };
        target.iqRefresh=refresh;
        resizer?.observe(target);
        function nearest(event){
          let match=null,distance=Infinity;
          for(const pt of cv.iqGeometry.points){
            const [x,y]=position(pt);
            const d=Math.hypot(event.clientX-x,event.clientY-y);
            if(d<distance){match=pt.r;distance=d;}
          }
          return match;
        }
        target.addEventListener('pointermove',e=>{
          if(locked||e.buttons||e.pointerType==='touch')return;
          const r=nearest(e);if(r&&r!==current)show(r,false);
        });
        let down;
        target.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
        target.addEventListener('pointercancel',()=>{down=null});
        target.addEventListener('pointerup',e=>{
          if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
          down=null;
          const r=nearest(e);if(r)show(r,true);
        });
        return refresh;
      });
      function show(run,pin){
        current=run;locked=pin;
        linked.set(sn,{current,locked});
        select.selectedIndex=runs.indexOf(run);select.title=run.name+' · '+run.sha;
        hold.setAttribute('aria-pressed',String(locked));
        hold.textContent=locked?'Release':'Hold';
        hold.setAttribute('aria-label',hold.textContent+' linked run');
        hold.title=locked?'Follow the pointer again':'Keep this run selected';
        const read=(i,key,name,v,unit)=>{
          const band=run._profile?.[key],ok=Number.isFinite(v);
          const range=Number.isFinite(band?.lo)&&Number.isFinite(band?.hi)?' · limits '+band.lo+'–'+band.hi:'';
          const off=ok&&!views[i].iqGeometry.points.some(p=>p.r===run);
          outputs[i].textContent=name+' '+(ok?v.toFixed(3)+' '+unit:'—')+range+
            (off?(utc(run)==='Undated'?' · undated':' · outside view'):'');
          outputs[i].title=run.name+' · '+run.sha;
          markers[i]();
        };
        read(0,'cq','Mean Cq',run._cq.mean,'cycles');
        read(1,'tmp','Mean Tm',run._tmpMed,'°C');
      }
      group.iqInspect={runs,hold(run){
        if(!runs.includes(run))return null;
        show(run,true);
        return select;
      }};
      select.onchange=()=>show(runs[select.selectedIndex],true);
      hold.onclick=()=>show(current,!locked);
      views.forEach(cv=>{cv.iqDraw=()=>show(current,locked)});
      show(current,locked);
    }

    function attachTrends() {
      resizer?.disconnect();
      for(const [sn,item] of linked)if(!RUNS.includes(item.current)||qcTrendDevice!==null&&String(qcTrendDevice)!==sn)linked.delete(sn);
      for(const group of $('trendContainer').querySelectorAll('.qc-trend-device')){
        inspectPair(group);
        group.querySelectorAll('canvas').forEach((cv,i)=>{
          const anchor=cv.closest('.qc-game-chart-wrap')||cv;
          if(anchor.parentElement.querySelector('.iq-exports'))return;
          const sn=group.dataset.deviceSn;
          controls(anchor.parentElement.querySelector('.qc-plot')||anchor,sn+(i?' Tm':' Cq'),()=>
            plotted(trend(byDevice(sn),i),cv.parentElement.querySelector('.qc-plot svg')),cv);
        });
      }
    }
    new MutationObserver(attachTrends).observe($('trendContainer'),{childList:true});
    attachTrends();
    installComparison(controls);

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
          const reasons = [];
          curves(r, pos, reasons).forEach((f, j) => {
            if (f) {
              charts.push([dir, f]);
              return;
            }
            if (!reasons[j]) throw Error('Missing curve diagnostic');
            missing.push([r.name, wellName(pos),
              j ? 'melting' : 'amplification', reasons[j]]);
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
          coverage:note,unavailableCurves:missing,
          unavailableCurveFields:['source_file','well','curve','reason'],
          unavailableCurveReasons:{
            'series-absent':'No series for this well and curve.',
            'series-empty':'The series contains no readings.',
            'no-finite-pairs':'No reading has both a finite coordinate and a finite value.'
          },sourceFilesIncluded:false},null,2));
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
