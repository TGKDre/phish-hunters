/* Lockdown sound. Every sound is synthesised in the browser with the Web Audio API: no audio files, so nothing to
   license or credit. Three layers: music (a quiet looping track), room ambience (crossfades per room) and effects.
   Modes, cycled by the speaker button: all on, music off (ambience + effects), muted. Saved per browser.
   Browsers only allow sound after a click, so SND.init() runs on the first click in the game. */
const SND=(()=>{
 let ac=null,master,mus,amb,fx,nbuf,mode=LS.get('ph-sound','all'),musOn=false,musT=null,step=0,next=0,amRoom=null,amNodes=[],amT=null;
 const MODES={all:'Sound on',nomusic:'Music off',off:'Muted'},ORDERM=['all','nomusic','off'];
 const ok=()=>ac&&ac.state==='running';
 function init(){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  if(!ac){ac=new C();master=ac.createGain();master.gain.value=.9;master.connect(ac.destination);
   mus=ac.createGain();amb=ac.createGain();fx=ac.createGain();[mus,amb,fx].forEach(g=>{g.gain.value=0;g.connect(master)});
   nbuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():ac.resume()})}
  if(ac.state==='suspended')ac.resume();apply()}
 function apply(){if(!ac)return;const t=ac.currentTime;
  mus.gain.setTargetAtTime(mode==='all'?.13:0,t,.4);amb.gain.setTargetAtTime(mode==='off'?0:.55,t,.4);fx.gain.setTargetAtTime(mode==='off'?0:.7,t,.03)}
 function cycle(){mode=ORDERM[(ORDERM.indexOf(mode)+1)%ORDERM.length];LS.set('ph-sound',mode);init();apply();return mode}

 /* building blocks */
 function tone(f,dur,o={}){if(!ok())return;const{type='sine',vol=.3,at=0,attack=.005,slide=0,dest=fx,detune=0}=o,t=ac.currentTime+at,os=ac.createOscillator(),g=ac.createGain();
  os.type=type;os.frequency.setValueAtTime(f,t);os.detune.value=detune;if(slide)os.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);os.connect(g);g.connect(dest);os.start(t);os.stop(t+dur+.05)}
 function noise(dur,o={}){if(!ok())return;const{vol=.3,at=0,type='lowpass',freq=1000,q=1,attack=.005,dest=fx,sweep=0}=o,t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  s.buffer=nbuf;s.loop=true;f.type=type;f.frequency.setValueAtTime(freq,t);f.Q.value=q;if(sweep)f.frequency.exponentialRampToValueAtTime(freq*sweep,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*1.5);s.stop(t+dur+.05)}
 const notes=(fs,gap,o)=>fs.forEach((f,i)=>tone(f,o.dur||.25,{...o,at:(o.at||0)+i*gap}));

 /* effects, named for what makes them */
 const DTMF={1:[697,1209],2:[697,1336],3:[697,1477],4:[770,1209],5:[770,1336],6:[770,1477],7:[852,1209],8:[852,1336],9:[852,1477],C:[941,1209],0:[941,1336],OK:[941,1477]};
 const E={
  bell(n=1){const f=1318*(1+Math.min(n-1,4)*.003);tone(f,1.8,{vol:.32,attack:.002});tone(f*2.76,1,{vol:.09,attack:.002});tone(f*5.4,.45,{vol:.04,attack:.002})},
  key(k){(DTMF[k]||DTMF[0]).forEach(f=>tone(f,.1,{vol:.09,attack:.003}))},
  keyOk(){notes([880,1175,1760],.09,{type:'square',vol:.06,dur:.14})},
  keyBad(){tone(180,.4,{type:'square',vol:.08});tone(150,.4,{type:'square',vol:.08,at:.18})},
  beep(){tone(1560,.13,{type:'square',vol:.06})},
  deny(){tone(330,.16,{type:'square',vol:.06});tone(250,.22,{type:'square',vol:.06,at:.16})},
  clunk(){noise(.06,{freq:2400,type:'bandpass',vol:.25});tone(140,.35,{vol:.55,slide:.35,at:.04});noise(.25,{freq:420,vol:.45,at:.05});tone(72,.3,{vol:.35,at:.12,slide:.6})},
  unplug(){noise(.05,{type:'bandpass',freq:2600,q:2,vol:.35});tone(700,.09,{vol:.2,slide:.3})},
  plug(){tone(1900,.03,{type:'square',vol:.12});noise(.04,{type:'highpass',freq:3000,vol:.2,at:.01});tone(240,.08,{vol:.18,at:.02})},
  click(){tone(2600,.025,{type:'square',vol:.07});noise(.02,{type:'highpass',freq:4000,vol:.15})},
  type(){tone(1800+Math.random()*900,.02,{type:'square',vol:.035});noise(.025,{type:'highpass',freq:3500,vol:.12})},
  pickup(){notes([660,990],.06,{type:'triangle',vol:.12,dur:.12})},
  award(){notes([523,659,784,1047],.09,{type:'triangle',vol:.16,dur:.35})},
  habit(){notes([784,1175],.1,{type:'triangle',vol:.14,dur:.3})},
  ach(){notes([523,659,784,1047,1319],.08,{type:'triangle',vol:.15,dur:.4});[523,659,784].forEach(f=>tone(f,1.4,{type:'sine',vol:.07,at:.45,attack:.05}))},
  wrong(){tone(220,.38,{type:'sawtooth',vol:.07,slide:.7});tone(165,.42,{type:'sawtooth',vol:.06,at:.12,slide:.7})},
  shred(){noise(1.1,{type:'bandpass',freq:900,q:.8,vol:.32,attack:.04});tone(85,1.1,{type:'sawtooth',vol:.05,attack:.04});noise(.6,{type:'highpass',freq:3000,vol:.08,at:.3})},
  brew(){for(let i=0;i<9;i++)noise(.12,{freq:300+Math.random()*300,vol:.25,at:i*.17+Math.random()*.05,q:4,type:'bandpass'});noise(1.6,{freq:6000,type:'highpass',vol:.04,at:.2})},
  fridge(){noise(.12,{freq:250,vol:.35});tone(95,.25,{vol:.2,slide:.7});noise(.4,{type:'highpass',freq:2500,vol:.05,at:.1})},
  rustle(){for(let i=0;i<4;i++)noise(.1,{type:'highpass',freq:2500+Math.random()*2000,vol:.12,at:i*.07})},
  door(){noise(.5,{type:'bandpass',freq:500,q:.7,vol:.18,sweep:2.5,attack:.08});tone(110,.2,{vol:.12,at:.38})},
  vibrate(){for(let i=0;i<2;i++)tone(165,.32,{type:'square',vol:.035,at:i*.45,attack:.02})},
  ring(){for(let i=0;i<2;i++){tone(440,.38,{vol:.08,at:i*.55});tone(480,.38,{vol:.08,at:i*.55})}},
  whoosh(){noise(.45,{type:'bandpass',freq:700,q:1.2,vol:.2,sweep:4,attack:.1})},
  step(){noise(.07,{freq:420+Math.random()*260,vol:.13,attack:.004});tone(85+Math.random()*20,.07,{vol:.06})},
  radio(){noise(.28,{type:'bandpass',freq:1900,q:2.5,vol:.16,attack:.01});tone(1250,.07,{type:'square',vol:.035,at:.26})},
  talk(){tone(520,.06,{type:'triangle',vol:.06});tone(700,.06,{type:'triangle',vol:.05,at:.07})},
  unlock(){tone(300,.08,{type:'square',vol:.07});noise(.18,{freq:900,vol:.25,at:.06});tone(150,.35,{vol:.25,at:.12,slide:.7})},
  chime(){notes([988,1319],.12,{vol:.12,dur:.5})},
  alarm(){for(let i=0;i<6;i++){tone(520,.17,{type:'sawtooth',vol:.09,at:i*.34,slide:1.7});tone(880,.17,{type:'square',vol:.04,at:i*.34+.17,slide:.6})}
   noise(.5,{type:'bandpass',freq:1200,q:3,vol:.18});tone(140,2.2,{type:'sawtooth',vol:.11,slide:.25,at:.2});tone(147,2.2,{type:'sawtooth',vol:.09,slide:.25,at:.2})},
  glitch(){for(let i=0;i<8;i++)tone(200+Math.random()*1800,.04,{type:'square',vol:.05,at:i*.05})},
  win(){notes([523,659,784,1047],.12,{type:'triangle',vol:.16,dur:.5});[523,659,784,1047].forEach(f=>tone(f,2,{vol:.06,at:.55,attack:.08}))}};

 /* music: a slow, slightly tense loop (A minor, F, C, G), an arpeggio over soft bass, scheduled a little ahead */
 const PROG=[[110,220,261.6,329.6],[87.3,220,261.6,349.2],[130.8,261.6,329.6,392],[98,246.9,293.7,392]],SPB=60/88/2;
 function sched(){if(!musOn||!ok())return;while(next<ac.currentTime+.35){const bar=Math.floor(step/16)%4,c=PROG[bar],s=step%16,t=next-ac.currentTime;
   if(s===0||s===8)tone(c[0],SPB*7.5,{type:'triangle',vol:.32,at:t,attack:.02,dest:mus});
   const arp=[1,2,3,2,1,3,2,3][s%8],oct=s>=8&&s%4===3?2:1;tone(c[arp]*oct,SPB*1.6,{type:'sine',vol:.2,at:t,attack:.01,dest:mus});
   if(s%4===2)noise(.05,{type:'highpass',freq:7000,vol:.05,at:t,dest:mus});
   step++;next+=SPB}}
 function music(on){if(on&&!musOn){if(!ok())return;musOn=true;next=ac.currentTime+.1;step=0;musT=setInterval(sched,90)}else if(!on&&musOn){musOn=false;clearInterval(musT)}}

 /* room ambience: a steady bed plus occasional details */
 const ROOMS={
  lobby:{n:[380,.10],h:[60,.025],tick:()=>Math.random()<.3&&noise(.35,{type:'bandpass',freq:900,q:.6,vol:.05,dest:amb,sweep:.6})},
  office:{n:[420,.09],h:[120,.012],tick:()=>{const k=3+Math.floor(Math.random()*7);for(let i=0;i<k;i++)tone(1700+Math.random()*900,.018,{type:'square',vol:.012,at:i*(.09+Math.random()*.08),dest:amb})}},
  breakroom:{n:[300,.08],h:[118,.03],tick:()=>Math.random()<.5?noise(.08,{type:'bandpass',freq:1800,q:6,vol:.06,dest:amb}):tone(820,.5,{vol:.01,dest:amb})},
  itroom:{n:[1700,.16,.7],h:[120,.04],h2:[240,.015],tick:()=>notes([2100,2600],.08,{type:'square',vol:.012,dur:.05,dest:amb})}};
 function room(r){if(!ok()||r===amRoom)return;amRoom=r;const t=ac.currentTime;amNodes.forEach(([n,g])=>{g.gain.setTargetAtTime(0,t,.25);n.stop(t+1.5)});amNodes=[];clearInterval(amT);
  const R=ROOMS[r];if(!R)return;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;s.loop=true;f.type=R.n[2]?'bandpass':'lowpass';f.frequency.value=R.n[0];f.Q.value=R.n[2]||.7;
  g.gain.value=0;g.gain.setTargetAtTime(R.n[1],t,.5);s.connect(f);f.connect(g);g.connect(amb);s.start();amNodes.push([s,g]);
  [R.h,R.h2].filter(Boolean).forEach(([hz,v])=>{const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=hz;og.gain.value=0;og.gain.setTargetAtTime(v,t,.5);o.connect(og);og.connect(amb);o.start();amNodes.push([o,og])});
  amT=setInterval(()=>{if(ok()&&Math.random()<.45)R.tick()},2200)}
 function stopAll(){music(false);if(ac){const t=ac.currentTime;amNodes.forEach(([n,g])=>{g.gain.setTargetAtTime(0,t,.3);n.stop(t+1.5)})}amNodes=[];amRoom=null;clearInterval(amT)}

 const play=new Proxy({},{get:(_,k)=>(...a)=>{try{if(E[k])E[k](...a)}catch(e){}}});
 return{init,cycle,music,room,stopAll,play,mode:()=>mode,label:()=>MODES[mode]};
})();
