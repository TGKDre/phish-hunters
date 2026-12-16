/* local-only version: no backend, scores stay in this browser */
{const w=$('#who');if(w){w.innerHTML=`<label for="dept">Playing for</label><select id="dept">${DEPTS.map(d=>`<option>${esc(d)}</option>`).join('')}</select>`;const s=$('#dept');s.value=LS.get('ph-dept','Other');s.onchange=()=>LS.set('ph-dept',s.value)}}
const myDept=()=>($('#dept')||{}).value||'Other';
const PH={db:null,user:null,uid:null,rows:{},cfg:{},
 potmWatch(cb){try{PH.db.doc('potm/current').onSnapshot(s=>{if(s.exists)cb(s.data())},()=>{})}catch(e){}},
 potmSave(d){return PH.db.doc('potm/current').set({...d,at:Date.now()})},
 async canEdit(){try{return !!(await PH.user.canEdit())}catch(e){return false}}};
async function lbDraw(col){const c=PH.cfg[col];const list=(PH.rows[col]||[]).filter(r=>r&&typeof r.at==='number'&&(!c.filter||c.filter(r))).sort(c.sort).slice(0,10);
 const ol=$(c.el);let ps={};if(PH.user&&PH.db&&list.length){try{ps=await PH.user.profiles(list.map(r=>r.id))||{}}catch(e){}}
 ol.innerHTML=list.length?list.map((r,i)=>`<li class="${r.id===PH.uid||r.id==='me'?'me':''}"><span class="n">${i+1}</span><span>${esc((ps[r.id]&&ps[r.id].name)||(r.id==='me'?'You':'Someone'))}<span class="d">${esc(r.dept||'')}</span></span><span class="v">${esc(c.val(r))}</span></li>`).join(''):'<li><span class="empty">No scores yet. Be the first.</span></li>';
 if(c.teams){const by={};(PH.rows[col]||[]).forEach(r=>{if(r&&r.dept&&typeof r.s==='number')(by[r.dept]=by[r.dept]||[]).push(r.s)});const t=Object.entries(by).map(([d,a])=>[d,Math.round(a.reduce((x,y)=>x+y,0)/a.length)]).sort((a,b)=>b[1]-a[1]);const mx=(t[0]||[0,1])[1]||1;
  $(c.teams).innerHTML=t.length?'<h3>Department average</h3>'+t.map(([d,v])=>`<div class="tm"><span>${esc(d)}</span><i style="width:${Math.max(4,v/mx*100)}%"></i><b>${v}</b></div>`).join(''):''}}
function lbLocal(){for(const col in PH.cfg){const me=LS.get('ph-'+col,null);PH.rows[col]=me?[{...me,id:'me'}]:[];lbDraw(col);$(PH.cfg[col].note).textContent='This demo keeps scores on your own device.'}}
async function lbSave(col,data){data.dept=myDept();data.at=Date.now();const c=PH.cfg[col],mine=LS.get('ph-'+col,null);
 if(!mine||c.better(data,mine))LS.set('ph-'+col,data);
 if(!PH.db||!PH.uid){lbLocal();return}
 try{const ref=PH.db.collection(col).doc(PH.uid),s=await ref.get();if(!s.exists||c.better(data,s.data()))await ref.set(data)}catch(e){$(c.note).textContent='Your score could not be posted. You may only have view access to this page.'}}
async function lbConnect(cfg,after){PH.cfg=cfg;for(const col in cfg)PH.rows[col]=[];lbLocal();
 try{PH.db=await window.claude?.use?.('db');PH.user=await window.claude?.use?.('user');if(PH.user)PH.uid=await PH.user.id()}catch(e){PH.db=null}
 if(!PH.db||!PH.uid){PH.db=null;return}
 for(const col in cfg){let got=false;const n=$(cfg[col].note);const tm=setTimeout(()=>{if(!got)n.textContent='The leaderboard is slow to load.'},10000);
  try{PH.db.collection(col).onSnapshot(q=>{got=true;clearTimeout(tm);n.textContent='Best score per person. Your name shows to everyone who can open this page.';PH.rows[col]=q.docs.map(d=>({...d.data(),id:d.id}));lbDraw(col)},()=>{got=true;clearTimeout(tm);n.textContent='Leaderboard unavailable right now.'})}catch(e){n.textContent='Leaderboard unavailable right now.'}}
 after&&after(PH)}
