const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const MEM={};
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));if(v!=null)return v}catch(e){}return MEM[k]??d},set(k,v){MEM[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const DEPTS=['Sales','Customer Service','Finance','Technology','Operations','Supply Chain','Human Resources','Marketing','Administration','Other'];
const monthName=m=>{const [y,n]=String(m).split('-');return ['January','February','March','April','May','June','July','August','September','October','November','December'][+n-1]+' '+y};

/* motion helpers: rare moments only (finishing a game), all skipped under reduced motion */
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(el,to,fmtFn){fmtFn=fmtFn||(v=>String(v));if(!el)return;if(RM){el.textContent=fmtFn(to);return}const t0=performance.now(),d=900;
 const step=t=>{const p=Math.min(1,(t-t0)/d),e=1-Math.pow(1-p,4);el.textContent=fmtFn(Math.round(to*e));if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
function burst(el){if(RM||!el)return;const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,cols=['#f28726','#e0483b','#0021a0','#1a9e94'];
 for(let i=0;i<18;i++){const d=document.createElement('i');d.className='burst';const a=Math.PI*2*i/18+Math.random()*.3,dist=70+Math.random()*90;
  d.style.cssText=`left:${cx-6}px;top:${cy-6}px;background:${cols[i%4]};--x:${(Math.cos(a)*dist).toFixed(0)}px;--y:${(Math.sin(a)*dist).toFixed(0)}px;animation-delay:${i*12}ms`;document.body.appendChild(d);setTimeout(()=>d.remove(),1200)}}

/* clickable email text: [[phrase|why it's a red flag]] */
function segs(str){const out=[],re=/\[\[(.+?)\|(.+?)\]\]/g;let i=0,m;const plain=s=>s.split(/(?<=[.!?,:])\s+/).forEach(p=>{if(p.trim())out.push({t:p.trim()})});
 while((m=re.exec(str))){plain(str.slice(i,m.index));out.push({t:m[1],w:m[2]});i=re.lastIndex}plain(str.slice(i));return out}
function mailHTML(m,S){const sp=str=>segs(str).map(s=>{S.push(s);return `<span class="seg" role="button" tabindex="0" aria-pressed="false" data-i="${S.length-1}">${esc(s.t)}</span>`}).join(' ');
 return `<div class="mail"><div class="mh"><div><b>From</b> ${sp(m.from)}</div><div><b>Subject</b> ${sp(m.subj)}</div></div><div class="mb">${m.body.map(p=>`<p>${sp(p)}</p>`).join('')}</div></div>`}
function bindSegs(el,cb){const tog=e=>{const s=e.target.closest('.seg');if(!s||el.classList.contains('done'))return;s.classList.toggle('on');s.setAttribute('aria-pressed',s.classList.contains('on'));cb&&cb()};
 el.onclick=tog;el.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('.seg')){e.preventDefault();tog(e)}}}
function grade(el,S){let found=0,wrong=0;const nodes=[...el.querySelectorAll('.seg')];el.classList.add('done');
 let k=0;nodes.forEach(n=>{const s=S[+n.dataset.i],on=n.classList.contains('on');if(s.w){n.style.setProperty('--k',k++);n.classList.add('flag');if(on)found++}else if(on){wrong++;n.classList.add('miss')}});
 const list=nodes.filter(n=>S[+n.dataset.i].w).map(n=>({t:S[+n.dataset.i].t,w:S[+n.dataset.i].w,got:n.classList.contains('on')}));
 return{found,wrong,total:list.length,list}}
const flagList=l=>`<ul class="flags">${l.map(f=>`<li><span class="${f.got?'ok':'no'}">${f.got?'Found':'Missed'}</span> “${esc(f.t)}”. ${esc(f.w)}</li>`).join('')}</ul>`;
