/* Azure Static Web Apps version: players sign in with their work Microsoft account;
   scores go to /api and are kept per person per month. */
const GAME={escape:'escape',spot:'spot',habits:'habits',potmEntries:'potm'};
const PH={cfg:{},me:null,
 potmWatch(cb){api('potm').then(d=>{if(d.potm)cb(d.potm)}).catch(()=>{})},
 potmSave(d){return api('potm',{method:'POST',body:JSON.stringify(d)})},
 escStart(){return api('escape/start',{method:'POST',body:'{}'})},
 async canEdit(){return !!(PH.me&&PH.me.admin)}};
async function api(path,opt){const r=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},...(opt||{})});
 const d=await r.json().catch(()=>({}));
 if(r.status===401){location.href='/.auth/login/aad?post_login_redirect_uri='+encodeURIComponent(location.pathname);throw new Error('Signing you in…')}
 if(!r.ok)throw new Error(d.error||'Something went wrong. Try again in a minute.');return d}
const myDept=()=>(PH.me&&PH.me.dept)||'Other';
function whoDraw(){const w=$('#who');if(!w||!PH.me)return;const m=PH.me;
 const none=m.dept==='Department not set';
 w.innerHTML=`<span>Signed in as <b>${esc(m.name||m.email)}</b> · <a href="/.auth/logout?post_logout_redirect_uri=/">Sign out</a></span><span>Playing for <b>${esc(m.dept)}</b></span>${none?'<span class="pick">Your Microsoft account has no department listed, so your scores count for you but not a team. Ask IT to add it.</span>':''}`}
async function lbDraw(col){const c=PH.cfg[col],n=$(c.note);
 try{const b=await api('board?game='+GAME[col]);
  $(c.el).innerHTML=b.top.length?b.top.map(r=>`<li class="${r.me?'me':''}"><span class="n">${r.rank}</span><span>${esc(r.name)}<span class="d">${esc(r.dept)}</span></span><span class="v">${esc(r.value)}</span></li>`).join(''):'<li><span class="empty">No scores yet this month. Be the first.</span></li>';
  n.textContent=`${monthName(b.month)}. Best result per person; the board starts fresh each month.`+(b.mine?` You’re number ${b.mine.rank} of ${b.players}.`:'');
  const t=b.teams||[];if(c.teams!==false){const box=$(c.teams||'#teams');if(box){const mx=(t[0]&&t[0].avg)||1;
   box.innerHTML=t.length?'<h3>Department average</h3>'+t.map(x=>`<div class="tm"><span>${esc(x.dept)}</span><i style="width:${Math.max(4,x.avg/mx*100)}%"></i><b>${x.avg}</b></div>`).join('')+'<p class="note">Average standings points (out of 1000) per player.</p>':''}}}
 catch(e){n.textContent=e.message}}
async function lbSave(col,data){const c=PH.cfg[col],mine=LS.get('ph-'+col,null);data.at=Date.now();
 try{const r=await api('score',{method:'POST',body:JSON.stringify({...data,game:GAME[col]})});const kept={...data};delete kept.run;if(r.adjusted&&'t' in kept){const[m,s]=r.posted.split(':');kept.t=+m*60+ +s}if(!mine||c.better(kept,mine))LS.set('ph-'+col,kept);$(c.note).textContent=(r.saved?'Saved. Your best this month: '+r.best+'.':'Your best this month is still '+r.best+'.')+(r.adjusted?' This run counts as '+r.posted+', timed by the server from when your building started loading.':'');lbDraw(col)}
 catch(e){$(c.note).textContent='Your score could not be saved: '+e.message}}
async function lbConnect(cfg,after){PH.cfg=cfg;for(const col in cfg){$(cfg[col].el).innerHTML='<li><span class="empty">Loading…</span></li>'}
 try{PH.me=await api('me');
  const prev=LS.get('ph-owner','');if(prev!==PH.me.email){['escape','spot','habits','potmEntries','potm-done'].forEach(k=>{delete MEM['ph-'+k];try{localStorage.removeItem('ph-'+k)}catch(e){}});LS.set('ph-owner',PH.me.email);if(prev){location.reload();return}}
  try{const a=await (await fetch('/.auth/me',{cache:'no-store'})).json(),cl=(a.clientPrincipal&&a.clientPrincipal.claims)||[];const nm=(cl.find(x=>x.typ==='name')||{}).val;if(nm&&nm!==PH.me.name)PH.me={...PH.me,...await api('me',{method:'POST',body:JSON.stringify({name:nm})})}}catch(e){}
  whoDraw()}catch(e){for(const col in cfg){$(cfg[col].el).innerHTML='';$(cfg[col].note).textContent=e.message}const w=$('#who');if(w)w.innerHTML='<a href="/.auth/logout?post_logout_redirect_uri=/">Sign out</a>';return}
 for(const col in cfg)lbDraw(col);
 after&&after(PH)}
