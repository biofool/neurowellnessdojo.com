/* Tinnitus Tone Lab — Web Audio self-test tool. Data stays in localStorage. */
(function(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const FMIN=125,FMAX=12000;
const f2p=f=>1000*Math.log(f/FMIN)/Math.log(FMAX/FMIN);
const p2f=p=>FMIN*Math.pow(FMAX/FMIN,p/1000);
const fmtHz=f=>f>=1000?(f/1000).toFixed(2).replace(/\.?0+$/,'')+' kHz':Math.round(f)+' Hz';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SOUND_LIST=[['tone','Pure tone'],['narrow','Narrowband noise'],['notch','Notched noise'],['white','White noise'],['pink','Pink noise'],['brown','Brown noise'],['rain','Rain'],['ocean','Ocean waves'],['wind','Wind']];
const BRAND=(()=>{try{return JSON.parse(document.getElementById('tt-brand').textContent)}catch(e){return{}}})();
if(BRAND.sounds)SOUND_LIST.forEach(x=>{if(BRAND.sounds[x[0]])x[1]=BRAND.sounds[x[0]]});
const NAME=Object.fromEntries(SOUND_LIST);
const needsF=t=>t==='tone'||t==='narrow'||t==='notch';
const needsBw=t=>t==='narrow'||t==='notch';

let pitch=store.get('tt_pitch',null), log=store.get('tt_log',[]), vL=store.get('tt_volL',store.get('tt_vol',25)), vR=store.get('tt_volR',store.get('tt_vol',25)), link=store.get('tt_link',true), vol=String(vL);
if(!Array.isArray(log)) log=[];

let toastT;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),1800)}
function chips(el,items,get,pick){el.innerHTML='';items.forEach(([v,l])=>{const b=document.createElement('button');b.className='chip'+(get()===v?' on':'');b.textContent=l;b.onclick=()=>{pick(v);chips(el,items,get,pick)};el.appendChild(b)})}

/* ---------- AUDIO ENGINE ---------- */
let ctx,master,gL,gR,comp,bufs={};
const curve=v=>Math.pow(v/100,2)*0.6;
function initAudio(){
  if(ctx){if(ctx.state==='suspended')ctx.resume();return}
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=1;master.channelCount=2;master.channelCountMode='explicit';master.channelInterpretation='speakers';
  comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=0;comp.ratio.value=20;comp.attack.value=0.003;comp.release.value=0.25;
  const split=ctx.createChannelSplitter(2),merge=ctx.createChannelMerger(2);
  gL=ctx.createGain();gR=ctx.createGain();gL.gain.value=curve(vL);gR.gain.value=curve(vR);
  master.connect(split);split.connect(gL,0,0);split.connect(gR,1,0);gL.connect(merge,0,0);gR.connect(merge,0,1);merge.connect(comp);
  comp.connect(ctx.destination);
  if(ctx.state==='suspended')ctx.resume();
}
function gen(kind,a,sr){
  const n=a.length,r=()=>Math.random()*2-1;
  if(kind==='white'){for(let i=0;i<n;i++)a[i]=r()}
  else if(kind==='pink'){let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;for(let i=0;i<n;i++){const w=r();b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;a[i]=b0+b1+b2+b3+b4+b5+b6+w*.5362;b6=w*.115926}}
  else if(kind==='brown'){let l=0;for(let i=0;i<n;i++){l=(l+.02*r())/1.02;a[i]=l}}
  else if(kind==='rain'){
    for(let i=0;i<n;i++)a[i]=r()*0.12;
    const drops=Math.floor(110*n/sr);
    for(let d=0;d<drops;d++){const pos=Math.floor(Math.random()*n),amp=.2+Math.pow(Math.random(),2)*1.2,tau=sr*(.002+Math.random()*.006),len=Math.floor(tau*6);for(let j=0;j<len;j++)a[(pos+j)%n]+=amp*r()*Math.exp(-j/tau)}
  }
}
function noiseBuf(kind){
  if(bufs[kind])return bufs[kind];
  const sr=ctx.sampleRate,n=Math.floor(sr*8),f=Math.floor(sr*.25),b=ctx.createBuffer(2,n,sr);
  for(let ch=0;ch<2;ch++){
    const a=new Float32Array(n+f);gen(kind,a,sr);
    const o=b.getChannelData(ch);
    for(let i=0;i<n;i++)o[i]=a[i];
    for(let i=0;i<f;i++){const w=i/f;o[i]=a[i]*Math.sin(w*Math.PI/2)+a[n+i]*Math.cos(w*Math.PI/2)}
    let s=0;for(let i=0;i<n;i++)s+=o[i]*o[i];
    const k=.2/(Math.sqrt(s/n)||1);for(let i=0;i<n;i++)o[i]*=k;
  }
  return bufs[kind]=b;
}
function loopSrc(kind){const s=ctx.createBufferSource();s.buffer=noiseBuf(kind);s.loop=true;s.start(0,Math.random()*7);return s}
const qOct=bw=>1/(2*Math.sinh(Math.LN2/2*bw));
function filt(type,f,q){const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null)b.Q.value=q;return b}
function lfo(freq,depth,target){const o=ctx.createOscillator();o.frequency.value=freq;const g=ctx.createGain();g.gain.value=depth;o.connect(g);g.connect(target);o.start();return o}
function build(type,p){
  const stops=[];let out,set=()=>{};const cur=Object.assign({},p),T=()=>ctx.currentTime;
  if(type==='tone'){
    const o=ctx.createOscillator();o.type='sine';o.frequency.value=cur.f;const g=ctx.createGain();g.gain.value=.28;o.connect(g);o.start();out=g;stops.push(o);
    set=q=>{Object.assign(cur,q);o.frequency.setTargetAtTime(cur.f,T(),.02)};
  }else if(type==='narrow'){
    const s=loopSrc('white'),bp=filt('bandpass',cur.f,qOct(cur.bw)),g=ctx.createGain();
    const apply=()=>{bp.frequency.setTargetAtTime(cur.f,T(),.02);bp.Q.setTargetAtTime(qOct(cur.bw),T(),.02);const B=cur.f*(Math.pow(2,cur.bw/2)-Math.pow(2,-cur.bw/2));g.gain.setTargetAtTime(Math.min(6,Math.sqrt((ctx.sampleRate/2)/B)),T(),.02)};
    apply();s.connect(bp);bp.connect(g);out=g;stops.push(s);set=q=>{Object.assign(cur,q);apply()};
  }else if(type==='notch'){
    const s=loopSrc('pink'),n1=filt('notch',cur.f,qOct(cur.bw)),n2=filt('notch',cur.f,qOct(cur.bw));
    s.connect(n1);n1.connect(n2);out=n2;stops.push(s);
    set=q=>{Object.assign(cur,q);[n1,n2].forEach(n=>{n.frequency.setTargetAtTime(cur.f,T(),.02);n.Q.setTargetAtTime(qOct(cur.bw),T(),.02)})};
  }else if(type==='white'||type==='pink'||type==='brown'){
    const s=loopSrc(type);out=s;stops.push(s);
  }else if(type==='rain'){
    const s=loopSrc('rain'),hp=filt('highpass',600,.7),lp=filt('lowpass',9000,.7);s.connect(hp);hp.connect(lp);out=lp;stops.push(s);
  }else if(type==='ocean'){
    const s=loopSrc('brown'),lp=filt('lowpass',800,.7),g=ctx.createGain();g.gain.value=.55;s.connect(lp);lp.connect(g);out=g;stops.push(s,lfo(.09,.45,g.gain));
  }else if(type==='wind'){
    const s=loopSrc('pink'),bp=filt('bandpass',500,.7),g=ctx.createGain();g.gain.value=1.1;s.connect(bp);bp.connect(g);out=g;stops.push(s,lfo(.05,250,bp.frequency),lfo(.13,.35,g.gain));
  }
  return{out,set,stop(){stops.forEach(n=>{try{n.stop()}catch(e){}})}};
}
const slots={};let timers=[];
function clearTimers(){timers.forEach(t=>{clearTimeout(t);clearInterval(t)});timers=[]}
function startSlot(name,type,p,level,ear){
  initAudio();stopSlot(name,.15);
  const b=build(type,p),g=ctx.createGain();g.gain.value=0;b.out.connect(g);
  // shortcut: single-ear routing sends only the source's left channel; for
  // stereo noise that still delivers decorrelated noise to the chosen ear
  let mg;if(ear==='left'||ear==='right'){mg=ctx.createChannelMerger(2);g.connect(mg,0,ear==='left'?0:1);mg.connect(master)}
  else g.connect(master);
  g.gain.setTargetAtTime(level==null?1:level,ctx.currentTime,.5);
  slots[name]={b,g,type,mg};refreshButtons();
}
function stopSlot(name,fade){
  const s=slots[name];if(!s)return;delete slots[name];fade=fade==null?.5:fade;
  s.g.gain.cancelScheduledValues(ctx.currentTime);s.g.gain.setTargetAtTime(0,ctx.currentTime,fade/4);
  setTimeout(()=>{s.b.stop();try{s.g.disconnect()}catch(e){}try{s.mg&&s.mg.disconnect()}catch(e){}},fade*1000+200);refreshButtons();
}
function stopAll(fade,hard){
  const playing=Object.keys(slots).length>0;
  Object.keys(slots).forEach(n=>stopSlot(n,fade==null?.3:fade));
  if(playing||hard){clearTimers();resetFlows()}
  refreshButtons();
}
function setVols(l,r){
  vL=l;vR=r;vol=l===r?String(l):l+'/'+r;store.set('tt_volL',l);store.set('tt_volR',r);
  if(gL){gL.gain.setTargetAtTime(curve(l),ctx.currentTime,.05);gR.gain.setTargetAtTime(curve(r),ctx.currentTime,.05)}
  $('#vl').value=l;$('#vr').value=r;
  [['#vlv',l],['#vrv',r]].forEach(([s,v])=>{$(s).textContent=v;$(s).className=v>70?'warn':''});
}
function refreshButtons(){
  $('#m-play').textContent=slots.match?'■ Pause':'▶ Play';
  $('#e-play').textContent=slots.A?'■ Stop':'▶ Play';
}

/* ---------- TABS ---------- */
const TABS=['match','explore','scan','inhibit','ab','results'];
function showTab(id){
  stopAll(.3,true);
  TABS.forEach(t=>{$('#tab-'+t).hidden=t!==id});
  $$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===id));
  if(id==='results')renderResults();
  window.scrollTo(0,0);
}
$$('#tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));

/* ---------- MATCH ---------- */
const M={type:'tone',f:1000,bw:.5,ear:'both'};
function mRefresh(){
  chips($('#m-type'),[['tone','Pure tone (whistle / ring)'],['narrow','Narrowband noise (hiss)']],()=>M.type,v=>{M.type=v;if(slots.match)startSlot('match',M.type,{f:M.f,bw:M.bw},null,M.ear);mRefresh()});
  $('#m-hz').textContent=fmtHz(M.f);$('#m-f').value=f2p(M.f);
  $('#m-bwbox').hidden=M.type!=='narrow';$('#m-bw').value=M.bw;$('#m-bwv').textContent=M.bw.toFixed(2);
  $('#m-saved').textContent=pitch?'Saved pitch: '+fmtHz(pitch)+' (used as the default in the other tabs)':'No pitch saved yet.';
}
function setMF(f){M.f=clamp(f,FMIN,FMAX);$('#m-hz').textContent=fmtHz(M.f);$('#m-f').value=f2p(M.f);if(slots.match)slots.match.b.set({f:M.f,bw:M.bw})}
$('#m-f').oninput=e=>setMF(p2f(+e.target.value));
$('#m-bw').oninput=e=>{M.bw=+e.target.value;$('#m-bwv').textContent=M.bw.toFixed(2);if(slots.match)slots.match.b.set({f:M.f,bw:M.bw})};
$('#m-odn').onclick=()=>setMF(M.f/2);$('#m-oup').onclick=()=>setMF(M.f*2);
$('#m-sdn').onclick=()=>setMF(M.f/Math.pow(2,1/12));$('#m-sup').onclick=()=>setMF(M.f*Math.pow(2,1/12));
$('#m-go').onclick=()=>{const v=+$('#m-num').value;if(v>=FMIN&&v<=FMAX)setMF(v);else toast('Enter '+FMIN+'–'+FMAX+' Hz')};
$('#m-ear').onchange=e=>{M.ear=e.target.value;if(slots.match)startSlot('match',M.type,{f:M.f,bw:M.bw},null,M.ear)};
$('#m-play').onclick=()=>{if(slots.match)stopSlot('match');else startSlot('match',M.type,{f:M.f,bw:M.bw},null,M.ear)};
$('#m-oct').onclick=()=>{
  if(!slots.match)startSlot('match',M.type,{f:M.f,bw:M.bw},null,M.ear);
  const base=M.f,seq=[[1,'Your pitch'],[2,'One octave higher'],[1,'Your pitch'],[.5,'One octave lower'],[1,'Back to your pitch']];
  seq.forEach(([m,l],i)=>timers.push(setTimeout(()=>{if(slots.match){slots.match.b.set({f:clamp(base*m,FMIN,FMAX)});$('#oct-msg').textContent=l}},i*1600)));
  timers.push(setTimeout(()=>{$('#oct-msg').textContent='Which one sounded closest to your tinnitus? Adjust if needed.'},seq.length*1600));
};
$('#m-save').onclick=()=>{
  pitch=Math.round(M.f);store.set('tt_pitch',pitch);E.f=R.f=AB.f=pitch;mRefresh();exRefresh();riRefresh();abRefresh();persist();toast('Pitch saved: '+fmtHz(pitch));
};

/* ---------- EXPLORE ---------- */
const E={a:'pink',f:pitch||1000,bw:.5,b:'none',bl:60,aEar:'both',bEar:'both'};
function exParams(){return{f:E.f,bw:E.bw}}
function exRefresh(){
  chips($('#e-sounds'),SOUND_LIST,()=>E.a,v=>{E.a=v;if(v==='notch')E.bw=1;if(v==='narrow')E.bw=.5;if(slots.A)startSlot('A',E.a,exParams(),null,E.aEar);exRefresh()});
  $('#e-fbox').hidden=!needsF(E.a);$('#e-bwbox').hidden=!needsBw(E.a);
  $('#e-f').value=f2p(E.f);$('#e-fv').textContent=fmtHz(E.f);
  $('#e-bw').value=E.bw;$('#e-bwv').textContent=E.bw.toFixed(2);$('#e-bwl').textContent=E.a==='notch'?'Notch width (octaves)':'Bandwidth (octaves)';
  $('#e-bl').value=E.bl;$('#e-blv').textContent=E.bl+'%';
}
const bOpts=[['none','None']].concat(SOUND_LIST.filter(s=>!needsF(s[0])));
$('#e-b').innerHTML=bOpts.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');
$('#e-b').onchange=e=>{E.b=e.target.value;if(slots.A){if(E.b==='none')stopSlot('B');else startSlot('B',E.b,{f:1000,bw:.5},E.bl/100,E.bEar)}};
$('#e-a-ear').onchange=e=>{E.aEar=e.target.value;if(slots.A)startSlot('A',E.a,exParams(),null,E.aEar)};
$('#e-b-ear').onchange=e=>{E.bEar=e.target.value;if(slots.B)startSlot('B',E.b,{f:1000,bw:.5},E.bl/100,E.bEar)};
$('#e-bl').oninput=e=>{E.bl=+e.target.value;$('#e-blv').textContent=E.bl+'%';if(slots.B)slots.B.g.gain.setTargetAtTime(E.bl/100,ctx.currentTime,.05)};
$('#e-f').oninput=e=>{E.f=p2f(+e.target.value);$('#e-fv').textContent=fmtHz(E.f);if(slots.A)slots.A.b.set(exParams())};
$('#e-bw').oninput=e=>{E.bw=+e.target.value;$('#e-bwv').textContent=E.bw.toFixed(2);if(slots.A)slots.A.b.set(exParams())};
$('#e-play').onclick=()=>{
  if(slots.A){stopSlot('A',.8);stopSlot('B',.8);clearTimers();return}
  startSlot('A',E.a,exParams(),null,E.aEar);
  if(E.b!=='none')startSlot('B',E.b,{f:1000,bw:.5},E.bl/100,E.bEar);
  const m=+$('#e-sleep').value;
  if(m>0)timers.push(setTimeout(()=>{stopSlot('A',10);stopSlot('B',10);toast('Sleep timer finished')},m*60000));
};
[['e-base','e-basev'],['e-l','e-lv'],['e-a','e-av'],['s-base','s-basev'],['s-r','s-rv'],['r-base','r-basev'],['r-r','r-rv']].forEach(([a,b])=>{$('#'+a).oninput=e=>{const v=+e.target.value;$('#'+b).textContent=(v>0&&+e.target.min<0?'+':'')+v}});
$('#e-save').onclick=()=>{
  if(!slots.A){toast('Play a sound first');return}
  addLog({mode:'explore',sound:E.a,f:needsF(E.a)?Math.round(E.f):null,bw:needsBw(E.a)?E.bw:null,bg:E.b!=='none'?E.b:null,ear:E.aEar!=='both'?E.aEar:null,bgEar:E.b!=='none'&&E.bEar!=='both'?E.bEar:null,vol,baseline:+$('#e-base').value,delta:+$('#e-l').value,annoy:+$('#e-a').value,notes:$('#e-notes').value.trim()});
  $('#e-notes').value='';
};

/* ---------- SCAN ---------- */
const SCAN_F=[250,500,750,1000,1500,2000,3000,4000,5000,6000,8000,10000];
// saved pitch: bounce out in semitone steps, starting at the pitch
const SEMIS=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6];
function scanFreqs(){
  if(!pitch)return SCAN_F;
  const seen=new Set(),out=[];
  SEMIS.forEach(st=>{const f=Math.round(clamp(pitch*Math.pow(2,st/12),FMIN,FMAX));if(!seen.has(f)){seen.add(f);out.push(f)}});
  return out;
}
const S={type:'narrow',i:-1,freqs:SCAN_F,flat:0};
function sRefresh(){chips($('#s-type'),[['narrow','Narrowband noise'],['tone','Pure tones']],()=>S.type,v=>{S.type=v})}
function sUI(){$('#s-setup').hidden=S.i>=0;$('#s-run').hidden=S.i<0}
function sStep(){
  const f=S.freqs[S.i];$('#s-step').textContent='Step '+(S.i+1)+' of '+S.freqs.length;$('#s-hz').textContent=fmtHz(f);
  const p={f,bw:.5};if(slots.scan)slots.scan.b.set(p);else startSlot('scan',S.type,p);
  S.t0=Date.now();$('#s-r').value=0;$('#s-rv').textContent=0;
}
$('#s-start').onclick=()=>{S.base=+$('#s-base').value;S.i=0;S.freqs=scanFreqs();S.flat=0;sUI();sStep();timers.push(setInterval(()=>{$('#s-el').textContent=Math.round((Date.now()-S.t0)/1000)+' s on this step – give it 10–15 s'},500))};
function sFinish(msg){stopAll(.8,true);toast(msg||'Scan finished');showTab('results')}
function sAdvance(){S.i++;if(S.i>=S.freqs.length)sFinish('Scan complete');else sStep()}
$('#s-next').onclick=()=>{const r=+$('#s-r').value;addLog({mode:'scan',sound:S.type,f:S.freqs[S.i],bw:S.type==='narrow'?.5:null,vol,baseline:S.base,delta:r},true);S.flat=r<=0?S.flat+1:0;if(S.flat>=2){sFinish('Scan ended early — the last two steps gave no reduction');return}sAdvance()};
$('#s-skip').onclick=sAdvance;
$('#s-end').onclick=()=>sFinish('Scan ended');

/* ---------- INHIBIT ---------- */
const R={type:'narrow',f:pitch||4000,bw:.5,dur:60,phase:'idle',post:[]};
function riRefresh(){
  chips($('#r-type'),[['narrow','Narrowband noise'],['tone','Pure tone'],['white','White noise']],()=>R.type,v=>{R.type=v;riRefresh()});
  chips($('#r-dur'),[[30,'30 s'],[60,'60 s'],[120,'2 min']],()=>R.dur,v=>{R.dur=v});
  $('#r-fbox').hidden=!needsF(R.type);$('#r-f').value=f2p(R.f);$('#r-fv').textContent=fmtHz(R.f);
  $('#r-setup').hidden=R.phase!=='idle';$('#r-run').hidden=R.phase!=='playing';$('#r-after').hidden=R.phase!=='after';
  $('#r-list').textContent=R.post.length?R.post.map(p=>p.s+' s: '+p.r).join('   ·   '):'';
}
$('#r-f').oninput=e=>{R.f=p2f(+e.target.value);$('#r-fv').textContent=fmtHz(R.f)};
function riTick(){
  const now=Date.now();
  if(R.phase==='playing'){
    const el=(now-R.t0)/1000,left=Math.max(0,R.dur-el);
    $('#r-left').textContent=Math.ceil(left)+' s left';$('#r-bar').style.width=Math.min(100,el/R.dur*100)+'%';
    if(left<=0){stopSlot('ri',1.2);R.phase='after';R.t1=now;$('#r-r').value=0;$('#r-rv').textContent=0;riRefresh()}
  }else if(R.phase==='after'){$('#r-since').textContent=Math.round((now-R.t1)/1000)+' s since the sound ended. Record now, then again at about 30 s and 60 s.'}
}
$('#r-start').onclick=()=>{
  R.base=+$('#r-base').value;R.post=[];R.phase='playing';R.t0=Date.now();
  startSlot('ri',R.type,{f:R.f,bw:R.bw});riRefresh();riTick();R.iv=setInterval(riTick,250);
};
$('#r-rec').onclick=()=>{R.post.push({s:Math.round((Date.now()-R.t1)/1000),r:+$('#r-r').value});riRefresh()};
$('#r-save').onclick=()=>{
  if(!R.post.length){toast('Record at least one rating');return}
  addLog({mode:'ri',sound:R.type,f:needsF(R.type)?Math.round(R.f):null,bw:R.type==='narrow'?R.bw:null,dur:R.dur,vol,baseline:R.base,deltas:true,post:R.post.slice()});
  riReset();
};
$('#r-discard').onclick=riReset;
$('#r-cancel').onclick=()=>{stopSlot('ri',.4);riReset()};
function riReset(){clearInterval(R.iv);R.phase='idle';R.post=[];riRefresh()}
function resetFlows(){S.i=-1;sUI();if(R.phase!=='idle')riReset();AB.i=-1;abRefresh()}

/* ---------- BLIND A/B ---------- */
const AB={a:'pink',b:'notch',f:pitch||1000,n:6,i:-1,map:['a','b'],w:{a:0,b:0,tie:0},cur:0};
const abOpts=SOUND_LIST.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');
$('#ab-a').innerHTML=abOpts;$('#ab-b').innerHTML=abOpts;$('#ab-a').value=AB.a;$('#ab-b').value=AB.b;
const abParams=t=>({f:AB.f,bw:t==='notch'?1:.5});
function abRefresh(){
  chips($('#ab-n'),[[4,'4'],[6,'6'],[8,'8']],()=>AB.n,v=>{AB.n=v});
  $('#ab-fbox').hidden=!(needsF(AB.a)||needsF(AB.b));$('#ab-f').value=f2p(AB.f);$('#ab-fv').textContent=fmtHz(AB.f);
  $('#ab-setup').hidden=AB.i!==-1;$('#ab-run').hidden=!(AB.i>=0&&AB.i<AB.n);$('#ab-done').hidden=AB.i!==AB.n;
  $('#ab-p1').classList.toggle('primary',AB.cur===1);$('#ab-p2').classList.toggle('primary',AB.cur===2);
  $('#ab-now').textContent=AB.cur?'Playing Sound '+AB.cur:'Tap a sound, then switch back and forth.';
  if(AB.i>=0&&AB.i<AB.n)$('#ab-round').textContent='Round '+(AB.i+1)+' of '+AB.n;
}
$('#ab-a').onchange=e=>{AB.a=e.target.value;abRefresh()};
$('#ab-b').onchange=e=>{AB.b=e.target.value;abRefresh()};
$('#ab-f').oninput=e=>{AB.f=p2f(+e.target.value);$('#ab-fv').textContent=fmtHz(AB.f)};
function abRound(){AB.map=Math.random()<.5?['a','b']:['b','a'];AB.cur=0;abRefresh()}
function abPlay(k){const t=AB[AB.map[k-1]];AB.cur=k;startSlot('ab',t,abParams(t));abRefresh()}
$('#ab-start').onclick=()=>{
  if(AB.a===AB.b){toast('Pick two different sounds');return}
  AB.w={a:0,b:0,tie:0};AB.i=0;abRound();
};
$('#ab-p1').onclick=()=>abPlay(1);$('#ab-p2').onclick=()=>abPlay(2);
function abPick(k){
  AB.w[k===0?'tie':AB.map[k-1]]++;AB.i++;stopSlot('ab',.3);
  if(AB.i>=AB.n){
    const w=AB.w;
    $('#ab-res').textContent=NAME[AB.a]+' (A) won '+w.a+' · '+NAME[AB.b]+' (B) won '+w.b+' · no difference '+w.tie+'. With only '+AB.n+' rounds a split like '+Math.ceil(AB.n*.67)+'–'+Math.floor(AB.n*.33)+' can happen by chance, so repeat it on another day.';
    addLog({mode:'ab',sound:AB.a,soundB:AB.b,f:(needsF(AB.a)||needsF(AB.b))?Math.round(AB.f):null,vol,rounds:AB.n,winsA:w.a,winsB:w.b,ties:w.tie},true);
    AB.cur=0;abRefresh();
  }else abRound();
}
$('#ab-w1').onclick=()=>abPick(1);$('#ab-w2').onclick=()=>abPick(2);$('#ab-tie').onclick=()=>abPick(0);
$('#ab-quit').onclick=()=>{stopSlot('ab',.3);AB.i=-1;AB.cur=0;abRefresh()};
$('#ab-again').onclick=()=>{AB.i=-1;AB.cur=0;abRefresh()};

/* ---------- LOG / RESULTS ---------- */
let tomb=store.get('tt_tomb',[]);if(!Array.isArray(tomb))tomb=[];
const ekey=e=>e.t+'|'+e.mode;
function persist(){store.set('tt_log',log);store.set('tt_tomb',tomb)}
function addLog(e,quiet){e.t=Date.now();log.push(e);persist();toast(quiet?'Saved':'Saved to log')}
const nice=f=>f<1000?Math.round(f/10)*10:Math.round(f/100)*100;
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
function barRow(label,right,val,max){
  const w=Math.min(100,Math.abs(val)/max*100);
  return `<div class="bar-row"><div class="t"><span>${esc(label)}</span><span>${esc(right)}</span></div><div class="b"><div class="${val<0?'neg':''}" style="width:${w}%"></div></div></div>`;
}
function renderResults(){
  const mask=log.filter(e=>e.mode==='explore'||e.mode==='scan'),ri=log.filter(e=>e.mode==='ri'),ab=log.filter(e=>e.mode==='ab');
  $('#res-ab').innerHTML=ab.length?ab.slice().reverse().map(e=>`<div class="bar-row"><div class="t"><span>${esc(NAME[e.sound])} vs ${esc(NAME[e.soundB])}${e.f?' @ '+esc(fmtHz(e.f)):''}</span><span>${e.winsA}–${e.winsB}${e.ties?' ('+e.ties+' tie)':''}</span></div><div class="b"><div style="width:${e.rounds?Math.round(e.winsA/e.rounds*100):0}%"></div></div></div>`).join('')+'<p class="muted">Bar = share of rounds the first-named sound won.</p>':'<p class="muted">No blind A/B tests yet.</p>';
  const g={};
  mask.forEach(e=>{const k=e.sound+'|'+(e.f?Math.round(3*Math.log2(e.f/125)):'');(g[k]=g[k]||{sound:e.sound,fs:[],loud:[],red:[]});const o=g[k];if(e.f)o.fs.push(e.f);o.loud.push(e.loud);if(e.delta!=null)o.red.push(e.delta);else if(e.baseline!=null)o.red.push(e.baseline-e.loud)});
  const rows=Object.values(g).map(o=>({label:NAME[o.sound]+(o.fs.length?' ~'+fmtHz(nice(Math.exp(avg(o.fs.map(Math.log))))):''),n:o.loud.length,loud:avg(o.loud),red:o.red.length?avg(o.red):null})).sort((a,b)=>(b.red==null?-b.loud:b.red)-(a.red==null?-a.loud:a.red));
  $('#res-mask').innerHTML=rows.length?'<p class="muted">Average annoyance change vs before the sound (positive = less annoying; red bar = made it worse).</p>'+rows.map(r=>barRow(r.label,(r.red!=null?'Δ '+(r.red>0?'+':'')+r.red.toFixed(1)+' · ':'')+'n='+r.n,r.red!=null?r.red:10-r.loud,10)).join(''):'<p class="muted">No trials yet. Use Explore or Scan to add some.</p>';
  const rg={};
  ri.forEach(e=>{if(!e.post||!e.post.length)return;const k=e.sound+'|'+(e.f?Math.round(3*Math.log2(e.f/125)):'');(rg[k]=rg[k]||{sound:e.sound,fs:[],drop:[],per:[]});const o=rg[k];if(e.f)o.fs.push(e.f);o.drop.push(e.deltas?e.post[0].r:e.baseline-e.post[0].r);let per=0;e.post.forEach(p=>{if(e.deltas?p.r>0:p.r<e.baseline)per=Math.max(per,p.s)});o.per.push(per)});
  const rr=Object.values(rg).map(o=>({label:NAME[o.sound]+(o.fs.length?' ~'+fmtHz(nice(Math.exp(avg(o.fs.map(Math.log))))):''),n:o.drop.length,drop:avg(o.drop),per:avg(o.per)})).sort((a,b)=>b.drop-a.drop);
  $('#res-ri').innerHTML=rr.length?rr.map(r=>barRow(r.label,'drop '+r.drop.toFixed(1)+' · lower for ~'+Math.round(r.per)+' s · n='+r.n,r.drop,10)).join(''):'<p class="muted">No residual inhibition sessions yet.</p>';
  const recent=log.map((e,i)=>({e,i})).slice(-30).reverse();
  $('#res-log').innerHTML=recent.length?'<table><tr><th>When</th><th>Sound</th><th>Result</th><th></th></tr>'+recent.map(({e,i})=>{
    const d=new Date(e.t),when=d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
    const snd=e.mode==='ab'?NAME[e.sound]+' vs '+NAME[e.soundB]+(e.f?' '+fmtHz(e.f):''):NAME[e.sound]+(e.f?' '+fmtHz(e.f):'')+(e.bg?' + '+NAME[e.bg]:'');
    const res=e.mode==='ab'?'A/B: '+e.winsA+'–'+e.winsB+(e.ties?' ('+e.ties+' tie)':''):e.mode==='ri'?'RI: '+(e.post||[]).map(p=>p.s+'s='+p.r).join(', ')+' (base '+e.baseline+')':(e.delta!=null?'Δ '+(e.delta>0?'+':'')+e.delta:'annoy '+e.loud)+(e.annoy!=null?', distress '+e.annoy:'')+(e.baseline!=null?' (base '+e.baseline+')':'')+(e.notes?' – '+esc(e.notes):'');
    return `<tr><td>${esc(when)}</td><td>${esc(snd)}</td><td>${res}</td><td><button class="x" data-i="${i}" aria-label="Delete">×</button></td></tr>`}).join('')+'</table>':'<p class="muted">Empty.</p>';
  $$('#res-log .x').forEach(b=>b.onclick=()=>{const e=log.splice(+b.dataset.i,1)[0];if(e)tomb.push(ekey(e));persist();renderResults()});
}
function csv(){
  const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const head=['time','mode','sound','sound_b','freq_hz','bandwidth_oct','background','volume','annoyance_baseline','annoyance_delta','distress','duration_s','ri_ratings','ab_wins_a','ab_wins_b','ab_ties','notes'];
  return [head.join(',')].concat(log.map(e=>[new Date(e.t).toISOString(),e.mode,e.sound,e.soundB,e.f,e.bw,e.bg,e.vol,e.baseline,e.delta!=null?e.delta:e.loud,e.annoy,e.dur,e.post?e.post.map(p=>p.s+'s:'+p.r).join(' '):'',e.winsA,e.winsB,e.ties,e.notes].map(q).join(','))).join('\n');
}
$('#x-copy').onclick=()=>{
  const t=csv(),box=$('#x-csv');box.value=t;
  const fallback=()=>{box.hidden=false;box.focus();box.select();toast('Select and copy the text below')};
  try{navigator.clipboard.writeText(t).then(()=>toast('CSV copied'),fallback)}catch(e){fallback()}
};
let clr=0;
$('#x-clear').onclick=function(){
  if(!clr){this.textContent='Tap again to confirm';clr=setTimeout(()=>{clr=0;this.textContent='Clear all'},4000);return}
  clearTimeout(clr);clr=0;this.textContent='Clear all';log.forEach(e=>tomb.push(ekey(e)));log=[];persist();renderResults();toast('Cleared');
};

/* ---------- BAR / INIT ---------- */
$('#stop').onclick=()=>{stopAll(.1);toast('Stopped')};
const clampV=v=>Math.max(0,Math.min(100,v));
$('#vl').oninput=e=>{const v=+e.target.value;link?setVols(v,clampV(vR+v-vL)):setVols(v,vR)};
$('#vr').oninput=e=>{const v=+e.target.value;link?setVols(clampV(vL+v-vR),v):setVols(vL,v)};
function linkUI(){$('#link').classList.toggle('on',link);$('#link').setAttribute('aria-pressed',link)}
$('#link').onclick=()=>{link=!link;store.set('tt_link',link);linkUI()};
$('#lock-up').onclick=()=>setVols(clampV(vL+5),clampV(vR+5));
$('#lock-dn').onclick=()=>setVols(clampV(vL-5),clampV(vR-5));
setVols(vL,vR);linkUI();
if(pitch){M.f=pitch}
mRefresh();exRefresh();sRefresh();sUI();riRefresh();abRefresh();refreshButtons();
})();
