/* SPDX-License-Identifier: GPL-3.0-only
 * Selected chart routines from the original MISSY IXO viewer, also distributed
 * with CATRINA. These routines operate solely on the supplied numeric arrays.
 */
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const sd=a=>a.length<2?NaN:Math.sqrt(a.reduce((s,v)=>s+(v-mean(a))**2,0)/(a.length-1));
const ccPhase=(y,n)=>y.filter(Number.isFinite).slice(0,n);
const CC_COL={none:'#9eaabf',ok:'#56bb79',warn:'#f4b24f',bad:'#ff707e',rule:'#f4b24f'};
const ccSignal=p=>p.flags.includes('beyond 3σ')?'limit':p.flags.length?'rule':'';
function ccPeakRates(t,y,win=2,min=1){
  const up=[],dn=[];let j=0,cur=null;
  for(let i=0;i<t.length;i++){
    while(t[i]-t[j]>win)j++;
    const s=i>j?(y[i]-y[j])/(t[i]-t[j]):0,d=s>min?1:s<-min?-1:0;
    if(d&&(!cur||cur.d!==d)){if(cur)(cur.d>0?up:dn).push(cur.m);cur={d,m:Math.abs(s)};}
    else if(d)cur.m=Math.max(cur.m,Math.abs(s));
    else if(cur){(cur.d>0?up:dn).push(cur.m);cur=null;}
  }
  if(cur)(cur.d>0?up:dn).push(cur.m);
  const med=a=>{const v=a.slice().sort((p,q)=>p-q);return v.length?v[Math.floor(v.length/2)]:NaN;};
  return {heat:med(up),cool:med(dn),nUp:up.length,nDown:dn.length};
}

function ccI(y,cfg){
  const base=ccPhase(y,cfg.phase1),cl=mean(base),mr=base.slice(1).map((v,i)=>Math.abs(v-base[i])),
    sig=Math.max(mr.length?mean(mr)/1.128:(sd(base)||Math.abs(cl)*0.05||1),(cfg.res||0)/2)||1;
  const dead=(cfg.res||0)/2/sig,z=y.map(v=>{const q=(v-cl)/sig;return Math.abs(q)<dead?0:q;});
  return {cl,sigma:sig,pts:y.map((v,i)=>{const f=[];if(!Number.isFinite(v))return {y:v,cl,ucl:cl+3*sig,lcl:cl-3*sig,flags:f};
    if(Math.abs(z[i])>3)f.push("beyond 3σ");
    const win=(n,k,lim)=>{if(i<n-1)return false;const w=z.slice(i-n+1,i+1).filter(Number.isFinite);return Math.sign(z[i])!==0&&w.filter(q=>Math.sign(q)===Math.sign(z[i])&&Math.abs(q)>lim).length>=k;};
    if(cfg.rules.r2&&win(3,2,2))f.push("2 of 3 beyond 2σ");
    if(cfg.rules.r3&&win(5,4,1))f.push("4 of 5 beyond 1σ");
    if(cfg.rules.r4&&i>=7&&Math.sign(z[i])!==0&&z.slice(i-7,i+1).every(q=>Number.isFinite(q)&&Math.sign(q)===Math.sign(z[i])))f.push("8 on one side");
    if(cfg.rules.r5&&i>=5){const d=y.slice(i-5,i+1).map((q,j,a)=>j?Math.sign(q-a[j-1]):0).slice(1);if(d.every(s=>s===d[0]&&s!==0))f.push("6 rising/falling");}
    return {y:v,cl,ucl:cl+3*sig,lcl:cl-3*sig,flags:f};})};
}

function ccSpark(res,st){
  const W=150,H=38,pts=res.type==="funnel"?[]:res.pts.filter(p=>Number.isFinite(p.y)&&!p.pre);
  if(!pts.length)return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><text x="4" y="24" font-size="10" fill="#94a3b8">no data</text></svg>`;
  const ys=pts.flatMap(p=>[p.y,p.ucl,p.lcl]).filter(Number.isFinite),lo=Math.min(...ys),hi=Math.max(...ys)||1,span=hi-lo||1;
  const X=i=>4+i*(W-8)/Math.max(1,pts.length-1),Y=v=>H-4-(v-lo)/span*(H-8);
  const line=k=>pts.every(p=>Number.isFinite(p[k]))?`<polyline fill="none" stroke="#cbd5e1" stroke-dasharray="3 2" points="${pts.map((p,i)=>`${X(i).toFixed(1)},${Y(p[k]).toFixed(1)}`).join(" ")}"/>`:"";
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${line("ucl")}${line("lcl")}
    <polyline fill="none" stroke="#64748b" stroke-width="1.2" points="${pts.map((p,i)=>`${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ")}"/>
    ${pts.map((p,i)=>p.flags.length?`<circle cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="2.4" fill="${ccSignal(p)==="limit"?CC_COL.bad:CC_COL.rule}"/>`:"").join("")}
    <circle cx="${X(pts.length-1).toFixed(1)}" cy="${Y(pts[pts.length-1].y).toFixed(1)}" r="3.4" fill="${CC_COL[st.level]}"/></svg>`;
}
