/* Phishers: Lockdown. A point-and-click escape game.
   Story: a phishing campaign has hit the company and IT has locked the exits. Clear the threat in each area to earn
   one coloured digit of the exit code, then key it in at the lobby exit. Wrong calls add time; hints add 15 seconds.
   Every run is different: a seed (from the server on the Azure version, so it's tied to the signed-in run) picks the
   code, the colour order on the keypad, where the badge, phone and USB drive are, which visitor shows up, which scam
   Riley brings you, which phishing email lands, the answer order, and a fake "override code" left as bait.
   Optional good habits: shred the password note, shred a binned customer list, report a QR "free lunch" flyer,
   hang up on fake Microsoft support, deny a surprise Okta push.
   Interactive traps: Casey's PC accepts the sticky-note password (then reprimands you, +30 s), the IT room patch
   panel cables unplug and replug with an outage warning, and the found USB in the TV shows a malware face.
   The Northwind Formula: five achievements (Curious Mindset, Scoreboards, G.A.S., Givers Not Takers, Our Purpose),
   one of them the focus each month (focusOf). They are saved in the browser only and never change the score.
   Sound comes from escape-audio.js (SND), synthesised in the browser. */
const COL={orange:'#f28726',red:'#e0483b',blue:'#3352d6',teal:'#1a9e94',purple:'#7a3db8'};
const BASE=['orange','red','blue','teal','purple'];
const SITES=[{city:'Dayton, OH',tv:'DAYTON · SUNNY',temp:'78°',short:'Dayton'},{city:'Tulsa, OK',tv:'TULSA · CLEAR',temp:'64°',short:'Tulsa'},
 {city:'Boise, ID',tv:'BOISE · WARM',temp:'72°',short:'Boise'},{city:'Knoxville, TN',tv:'KNOXVILLE · CRISP',temp:'41°',short:'Knoxville'}];
const fillSite=o=>JSON.parse(JSON.stringify(o).replace(/\{site\}/g,G.v.site.short).replace(/\{other\}/g,G.v.other.short));
let ORDER=[...BASE];
const HABITS=5;
const ITEMS={badge:{name:'Your badge',desc:'My Northwind badge. Opens the office door.'},phone:{name:'Your phone',desc:'My phone, with Okta Verify on it.'},
 usb:{name:'USB drive',desc:'A found USB drive marked “Q4 BONUSES”. Not plugging this into anything.'},sticky:{name:'Sticky note',desc:'Casey’s password on a sticky note. This should not exist.'},
 printout:{name:'Customer list',desc:'A printed customer list someone threw in the trash. It needs shredding.'}};
const QUIP={badge:'Not a badge reader.',phone:'Nothing here to scan or sign in to.',sticky:'That note belongs in the shredder.',usb:'Not here. Found devices go to IT, unplugged.',printout:'That needs shredding, not leaving around.'};
const G={};
const RMg=matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const has=i=>G.inv.includes(i);
/* seeded randomness: same seed, same layout */
let rnd=Math.random;
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)];
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const lab=h=>typeof h.label==='function'?h.label():h.label;

/* ---------- the pools each run draws from ---------- */
const VISITORS=[
 {cast:'courier',label:'Delivery driver',line:'Hey! Delivery for the warehouse team. My hands are full and I don’t have a badge. Can you badge me in, or just hold the door? I’m running behind.',
  bad:[{t:'“Sure, I’ll badge you in.”',why:'Badging someone in gives an unknown person your access. Visitors sign in at reception and wait for their contact.'},{t:'“I’ll prop the door open for you.”',why:'A propped or held door is tailgating. Anyone can follow them in.'}],
  good:'“Please check in at reception. They’ll sign you in and call the warehouse team.”',reply:'Fair enough. I’ll head over.',after:'They’re signing in at reception. That’s how it should work.'},
 {cast:'inspector',label:'Fire inspector',line:'City fire inspection. I’m on a tight schedule. Just badge me through so I can check the extinguishers. I don’t need to sign anything.',
  bad:[{t:'“Sure, follow me in.”',why:'Uniforms, vests and clipboards are easy to fake. Real inspectors check in and wait for an escort.'},{t:'“I’ll hold the door, go ahead.”',why:'Holding the door is tailgating, whatever someone is wearing.'}],
  good:'“Please check in at reception. Someone will escort you.”',reply:'Rules are rules. Fine.',after:'Signing in at reception, clipboard and all.'},
 {cast:'contractor',label:'IT contractor',line:'Hi, I’m with the IT support company. Jordan asked me to come fix a server. My badge isn’t working yet. Can you let me in through here?',
  bad:[{t:'“Jordan’s busy, so sure, come on in.”',why:'Name-dropping is a classic trick. IT arranges access for contractors; they don’t ask strangers at the door.'},{t:'“I’ll prop it open while you grab your gear.”',why:'A propped door lets anyone in, not just the person you meant.'}],
  good:'“Please sign in at reception. They’ll check with IT and get you a visitor badge.”',reply:'No problem. I’ll wait there.',after:'Waiting at reception while they check with IT.'}];
const FINANCE=[
 {line:'Got a sec? A supplier just emailed saying they changed banks. They want their account details updated before today’s payment run. It has their logo and everything. Should I just update it?',
  bad:[{t:'“Yes, update it so the payment isn’t late.”',why:'Bank-change emails are a top fraud trick. The payment goes to the scammer and is usually gone for good.'},{t:'“Reply to the email and ask them to confirm.”',why:'If the supplier’s mailbox is hacked or spoofed, the scammer is the one who replies.'}],
  good:'“Call them on the number we already have on file before changing anything, and tell your manager.”',reply:'Calling them now. That could have been a big one.',done:'I called the number on file. They never changed banks! That email was fake.',
  lesson:'Verify bank changes by calling the number on file, never one from the email.',board:'Supplier asking to change bank details? <b>Call them on the number already on file</b>, never a number in the email. Then tell your manager.'},
 {line:'I just got a call from our CEO. It sounded exactly like them, voice and all. They’re in the {other} office closing a deal and need me to wire money today, and said not to tell anyone. Should I send it?',
  bad:[{t:'“Send it. It was their voice, so it’s them.”',why:'AI can clone a voice from a few seconds of video. A familiar voice is no longer proof. Secret, urgent payment requests are the giveaway.'},{t:'“Call back the number they called from and confirm.”',why:'The scammer controls that number, and the cloned voice will happily confirm.'}],
  good:'“Don’t send anything. Check with the CEO’s office on a number you already know, and tell your manager.”',reply:'You’re right. Calling their office now.',done:'Their office had no idea. The CEO was in a meeting the whole time. Fake!',
  lesson:'Voices can be faked with AI. Urgent, secret payment requests get checked through a channel you already trust.',board:'Urgent payment request by phone, text or email, even in a leader’s voice? <b>Verify on a number you already know</b> before sending anything.'},
 {line:'HR just emailed asking me to send everyone’s W-2 forms today, as one spreadsheet. The address is hr-northwind@outlook.com. Should I send it?',
  bad:[{t:'“HR asked, so send it.”',why:'Look at the address: outlook.com, not northwind.example. W-2s are full of Social Security numbers.'},{t:'“Send it, but password-protect the file.”',why:'A password doesn’t help when the person asking is the scammer.'}],
  good:'“Don’t send it. Report the email, and call HR on their usual number to check.”',reply:'Reporting it and calling HR.',done:'HR never sent that. I reported it. That would have leaked everyone’s SSNs.',
  lesson:'Requests for employee data get checked with the real team through a known channel.',board:'Asked to send employee data like W-2s? <b>Check the sender address and call HR</b> on their usual number first.'}];
const PHISHES=[
 {t:'Morgan Hale',s:'Quick favor, keep this between us',m:{from:'[[Morgan Hale <morgan.hale.office@gmail.com>|A company leader on a personal Gmail address. Leaders email from @northwind.example.]]',subj:'[[Quick favor, keep this between us|Secrecy is a pressure tactic. Real requests can be checked openly.]]',
  body:['Are you at your desk? I need you to pick up [[six $200 gift cards|Gift cards are the classic scam payment: instant and untraceable.]] for a client thank-you.','[[I’m in meetings all day so don’t call, just email me the codes|Stopping you from calling is how they stop you from checking.]] [[within the hour|A tight deadline to rush you.]]','Morgan','[[Sent from my iPhone|Used to excuse an odd address or tone.]]']},reply:'Replying tells the scammer your address is live and starts the gift card scam.'},
 {t:'IT Service Desk',s:'Your password expires in 2 hours',m:{from:'[[IT Service Desk <helpdesk@northwind-support.com>|northwind-support.com is not northwind.example. Lookalike domains are a favourite trick.]]',subj:'[[ACTION REQUIRED: Your password expires in 2 hours|Countdowns are there to rush you.]]',
  body:['Your Okta password is about to expire. To keep access, [[confirm your current password here|IT never asks for your current password. Ever.]]: [[okta-northwind.co/keep|A lookalike link, not our real Okta page.]]','[[Failure to act will lock your account.|A threat to scare you into clicking.]]','IT Service Desk']},reply:'Replying confirms your address is live, and the “service desk” will just send a new link.'},
 {t:'DocuSign',s:'Invoice #44871 needs your signature',m:{from:'[[DocuSign <dse@docusign-mail.net>|Not DocuSign’s real address.]]',subj:'Please review: Invoice #44871',
  body:['[[Dear Customer,|A generic greeting. A real sender knows your name.]]','You have a document waiting. [[Open the attached Invoice_44871.html|An .html attachment is a classic trick for stealing passwords.]] to review and sign.','[[This link expires today.|Urgency again.]]','DocuSign Electronic Signature Service']},reply:'Replying tells them your address works. Report it instead.'}];
const LEGITS=[
 {t:'Northwind HR',s:'Open enrollment closes Friday',m:{from:'Northwind HR <hr@northwind.example>',subj:'Open enrollment closes Friday',body:['Hi all, a reminder that benefits open enrollment closes Friday. Sign in through your Okta dashboard as usual to review your choices.','Questions? Stop by HR.','Northwind HR']}},
 {t:'Facilities',s:'{site} parking lot repaving Saturday',m:{from:'Facilities <facilities@northwind.example>',subj:'{site} parking lot repaving Saturday',body:['The north lot at the {site} office will be closed Saturday for repaving. Please park in the south lot.','Thanks for your patience.','Facilities']}},
 {t:'Casey',s:'Notes from Tuesday’s meeting',m:{from:'Casey <casey@northwind.example>',subj:'Notes from Tuesday’s meeting',body:['Hi! Notes from Tuesday are in the team folder on SharePoint, under Meetings. Nothing attached, just the usual spot.','Casey']}}];
/* the AI threat: Sam in the office brings one of these each run */
const AIS=[
 {line:'Quick question. I’m pasting our whole customer list into this free AI site so it can write all my renewal emails at once. Huge time saver. That’s fine, right?',
  bad:[{t:'“Sure, that’s what AI is for.”',why:'Free AI tools can keep, train on or leak whatever you paste. A customer list is exactly what can’t leave the company.'},{t:'“Just delete the names first, then paste it.”',why:'Account numbers, emails and order history still identify customers, and it’s still an unapproved tool.'},{t:'“Use ChatGPT on your phone instead, it’s more private.”',why:'A personal account is still outside the company. The data leaves either way.'}],
  good:'“Stop. Use only the AI tools IT approved. Never paste customer or employee data into anything else.”',reply:'Closing the tab. I’ll draft them in Copilot instead.',done:'Copilot drafted the renewals. No customer data on random websites.',
  lesson:'The policy bans putting confidential company data or anyone’s personal information into any AI platform IT has not approved. Ask IT if you are not sure which tools are approved.'},
 {line:'Weird thing. I got a voicemail from Jordan in IT. Totally sounded like Jordan. Said there’s an emergency and I should text back the six-digit Okta code I get in a minute. Should I?',
  bad:[{t:'“It’s Jordan, so send the code.”',why:'AI can clone a voice from a short clip. IT will never ask for your Okta codes, whoever it sounds like.'},{t:'“Send it, but only this once.”',why:'Once is all it takes. That code lets someone else into your account.'}],
  good:'“Don’t send it. IT never asks for codes. Call Jordan on the number in the directory and report the voicemail.”',reply:'Calling the real Jordan now. That voice was creepy close.',done:'Jordan never called me. Someone cloned their voice. Reported it.',
  lesson:'AI voice clones are real. Never share codes or passwords because a voice sounds familiar; verify on a known number.'},
 {line:'This email asking me to update our payment portal login is perfectly written. No typos, nice formatting, even mentions our {site} office. Phishing emails always have bad grammar, so this one must be real, right?',
  bad:[{t:'“No typos means it’s real. Go ahead and log in.”',why:'AI writes flawless, personalised phishing in seconds. Spelling isn’t a clue any more; the sender, link and request are.'},{t:'“It mentions our office, so it’s safe.”',why:'Office locations are public. AI tools scrape that kind of detail to make scams feel local.'}],
  good:'“Perfect writing proves nothing now. Check the sender and link, don’t log in from the email, and report it.”',reply:'Reported. And the link went to a lookalike site.',done:'It was a lookalike site. Reported it, thanks to you.',
  lesson:'AI makes phishing look polished and personal. Judge the sender, the link and the request, not the grammar.'}];
const USBSPOTS=[{k:'lobby',room:'lobby',x:470,y:452,w:'on the lobby floor, in front of reception',near:'in the lobby'},{k:'office',room:'office',x:296,y:454,w:'on the office floor, between the two desks',near:'in the office'},{k:'breakroom',room:'breakroom',x:236,y:456,w:'on the break room floor, under the TV',near:'in the break room'}];

/* the patch panel in the IT room: each cable is a system somebody needs */
const CABLES=[{n:'Wi-Fi',c:'#3352d6',w:'Everyone on Wi-Fi just dropped, including the warehouse scanners.'},{n:'Desk phones',c:'#f4c542',w:'Every desk phone in the building just went silent.'},
 {n:'Business Central',c:'#3352d6',w:'Orders, invoices and month-end close just lost their connection to Business Central.'},{n:'Salesforce',c:'#4fd18b',w:'The service team just lost Salesforce in the middle of customer calls.'},
 {n:'Printers',c:'#3352d6',w:'Every print job in the building just stalled. Somebody’s delivery paperwork is stuck.'},{n:'Okta sign-in',c:'#e0483b',w:'Nobody can sign in to anything right now. Okta can’t be reached.'},
 {n:'Cameras',c:'#3352d6',w:'The security cameras just went dark. During a security incident.'},{n:'Internet',c:'#f4c542',w:'The whole office is offline. Email, Teams, everything.'}];
/* Casey's password, as written on the sticky note. The game lets you type it in, then calls you out for it. */
const CASEYPW='Summer2026!';
/* The Northwind Formula and our purpose. Each run can earn any of the five; each month one is the focus. */
const VALUES=[
 {id:'curious',mark:'?',name:'Curious Mindset',how:'Explore 20 different things around the building.',got:'Explored 20 different things. Curiosity is how you notice what’s off.'},
 {id:'scoreboards',mark:'#1',name:'Scoreboards',how:'Escape in under 4:00 without a hint.',got:'Escaped in under 4 minutes with no hints. A number worth putting on the board.'},
 {id:'gas',mark:'!',name:'Give a Sh*t',how:'Protect customer data: shred the customer list someone binned, and stop Sam pasting customers into an unapproved AI.',got:'Kept customer data safe twice. You care about the people we work for.'},
 {id:'givers',mark:'+',name:'Givers Not Takers',how:'Give the “Q4 BONUSES” drive to IT without plugging it in, and shred Casey’s password without using it.',got:'Handed over the bonus drive unopened and shredded a password you could have used. Giving, not taking.'},
 {id:'purpose',mark:'↑',name:'Our Purpose',how:'Beat your own best escape time.',got:'Beat your own best time. Tomorrow better than yesterday.'}];
const PURPOSE='Make tomorrow better than yesterday.';
const monthNow=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
const focusOf=(d=new Date())=>VALUES[(d.getFullYear()*12+d.getMonth())%VALUES.length];

function setup(seed){rnd=mulberry(seed);ORDER=shuf(BASE);const code=Object.fromEntries(ORDER.map(c=>[c,String(Math.floor(rnd()*10))]));
 let decoy;do{decoy=Array.from({length:BASE.length},()=>String(Math.floor(rnd()*10))).join('')}while(decoy===ORDER.map(c=>code[c]).join(''));
 const site=pick(SITES);G.code=code;G.v={site,other:pick(SITES.filter(s=>s!==site)),ai:pick(AIS),visitor:pick(VISITORS),fin:pick(FINANCE),phish:pick(PHISHES),legit:shuf(LEGITS).slice(0,2),badge:pick(['tray','plant','monitor']),phone:pick(['drawer','papers']),usb:pick(USBSPOTS),decoy,okta:10+Math.floor(rnd()*89)}}
function newGame(seed){clearInterval(G.tick);Object.assign(G,{st:'intro',scene:'lobby',x:480,face:1,inv:[],sel:null,f:{},dig:{},run:null,
 pen:0,wpen:0,wrong:0,hints:0,hintLv:{},habits:{},t0:0,tick:null,busy:false,lessons:[],cab:{},seen:new Set(),ach:{},cpw:0,bell:0});setup(seed)}
const elapsed=()=>G.t0?(Date.now()-G.t0)/1000+G.pen:0;
const says=t=>()=>say(t);
const usbArt=s=>`<g transform="translate(${s.x} ${s.y}) scale(1.45)"><ellipse cx="15" cy="12" rx="20" ry="3" fill="#000" opacity=".22"/><g transform="translate(36 -6)"><path class="glint" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5Z" fill="#fff" stroke="#f2c14e" stroke-width=".8"/></g><rect width="30" height="11" rx="3" fill="#e0483b"/><rect x="28" y="2" width="10" height="7" rx="1" fill="#c5ccd2"/><rect x="3" y="2" width="10" height="7" rx="1" fill="#fff" opacity=".7"/><text x="8" y="7.5" font-size="5" font-weight="800" fill="#e0483b" text-anchor="middle" ${AF}>Q4</text><circle cx="-3" cy="5" r="4" fill="none" stroke="#9aa3ab" stroke-width="1.5"/></g>`;
const withUsb=(room,svg)=>G.f.usb||G.v.usb.room!==room?svg:svg.replace(/<\/svg>$/,usbArt(G.v.usb)+'</svg>');
const usbHot=room=>({label:'USB drive',x:()=>G.v.usb.x-14,y:()=>G.v.usb.y-14,w:72,h:40,walk:()=>G.v.usb.x+20,show:()=>!G.f.usb&&G.v.usb.room===room,act:()=>inspect({title:'USB drive',art:`<div class="big">${ICON.usb}</div>`,text:'Labelled “Q4 BONUSES, CONFIDENTIAL”. Nobody around claims it.',actions:[{t:'Pick it up',fn:()=>{G.f.usb=1;renderScene();give('usb');say('Tempting. But I’m not plugging this into anything.')}}]})});

/* ---------- scenes ---------- */
const SC={
 lobby:{name:'Lobby',bg:()=>withUsb('lobby',ART.lobby),
  actors:()=>[{x:G.f.courier?600:296,svg:CAST[G.v.visitor.cast](),face:1}],
  hot:[
   {label:'Floor mat',x:40,y:432,w:150,h:30,walk:115,act:says('“Welcome,” it says. To a building nobody can leave.')},
   {label:'Exit door',x:48,y:178,w:134,h:254,walk:150,act:keypad,use:it=>it==='badge'&&(say('The exit takes a code, not a badge.'),true)},
   {label:'Exit sign',x:78,y:140,w:76,h:36,walk:115,act:says('Glowing green and very smug about it.')},
   {label:'Exit keypad',x:184,y:278,w:32,h:54,walk:170,act:keypad},
   {label:'Side entrance',x:228,y:186,w:126,h:246,walk:330,act:()=>say(G.f.courier?'Closed, and staying closed.':'Someone’s waiting by the side entrance.'),
    use:it=>{if(it!=='badge')return false;if(G.f.courier){say('No need. Nobody’s waiting now.');return true}wrong(G.v.visitor.bad[0].why);say('Wait, no. I shouldn’t let them in on my badge.');return true}},
   {label:()=>G.v.visitor.label,npc:1,x:258,y:236,w:76,h:194,walk:370,show:()=>!G.f.courier,act:visitor},
   {label:()=>G.v.visitor.label,npc:1,x:562,y:236,w:76,h:194,walk:520,show:()=>G.f.courier,act:()=>say(G.v.visitor.after)},
   {label:'Plant',x:360,y:228,w:72,h:162,walk:400,act:plantLobby},
   {label:'Northwind sign',x:396,y:118,w:262,h:56,walk:525,act:logoEgg},
   {label:'Boxes',x:700,y:294,w:74,h:138,walk:730,act:says('Parts and fragile stock waiting for the next truck. Nothing a visitor needs to poke around in.')},
   {label:'Reception desk',x:400,y:312,w:252,h:118,walk:520,act:says('The front desk. Spotless, and unstaffed today.')},
   {label:'Lost and found tray',x:422,y:270,w:74,h:32,walk:460,act:tray},
   {label:'Reception computer',x:578,y:244,w:64,h:50,walk:610,port:'the reception computer',act:receptionPC},
   {label:'Visitor log',x:554,y:276,w:66,h:24,walk:590,act:()=>inspect({title:'Visitor log',art:`<div class="paper"><b>VISITOR POLICY</b><p>All visitors sign in here, wear a visitor badge and wait for their Northwind contact.</p><p>Employees never badge in, or hold a door for, anyone they can’t vouch for. That includes inspectors, contractors and delivery drivers.</p><p class="hand">8:02 Lakeside Paper, J. Pike<br>9:15 Copier repair</p></div>`,text:'The front desk sign-in book.'})},
   {label:'Desk bell',x:622,y:280,w:34,h:22,walk:620,act:deskBell},
   {label:'Clock',x:736,y:76,w:48,h:48,walk:740,act:says('9:41. Same as every phone screenshot ever.')},
   {label:'Poster',x:688,y:160,w:80,h:112,walk:720,act:()=>inspect({title:'Poster: Report it',art:`<div class="paper"><b style="color:#f28726">REPORT IT</b><p>Suspicious email? Use the <b>Report</b> button in Outlook.</p><p>Clicked something? Tell IT right away.</p><p>Nobody gets in trouble for reporting.</p></div>`,text:'Pinned up by IT.'})},
   {label:'Office',x:794,y:178,w:120,h:254,walk:790,door:'r',act:officeDoor,use:it=>it==='badge'&&(officeDoor(),true)},
   {label:'Badge reader',x:916,y:284,w:30,h:48,walk:880,act:officeDoor,use:it=>it==='badge'&&(officeDoor(),true)},
   usbHot('lobby')
  ]},
 office:{name:'Office',bg:()=>withUsb('office',ART.office),actors:()=>[{x:792,svg:CAST.sam(),face:-1}],after:()=>{const q=s=>document.querySelector(s),l=q('#lampglow');if(l)l.setAttribute('opacity',G.f.lamp?'0':'.25');
   q('#phonepeek')?.setAttribute('opacity',G.v.phone==='papers'&&!G.f.phone?'1':'0');q('#drawerajar')?.setAttribute('opacity',G.v.phone==='drawer'&&!G.f.phone?'1':'0')},
  hot:[
   {label:'Lobby',exit:'l',x:0,y:200,w:56,h:230,walk:60,act:()=>go('lobby','r')},
   {label:'Break room',exit:'r',x:904,y:200,w:56,h:230,walk:900,act:()=>go('breakroom','l')},
   {label:'Window',x:64,y:54,w:262,h:152,walk:200,act:says('Sunny out. The exit is so close, and so locked.')},
   {label:'Calendar',x:400,y:86,w:74,h:94,walk:436,act:says('Month-end close is circled. So is cake Friday.')},
   {label:'Whiteboard',x:694,y:90,w:222,h:150,walk:800,act:()=>inspect({title:'Whiteboard',art:`<div class="paper"><b style="color:#0021a0">Finance reminders</b><p>${G.v.fin.board}</p><p>Month-end close: Thursday</p></div>`,text:'Someone in finance keeps this up to date.'})},
   {label:'Marker tray',x:740,y:240,w:130,h:16,walk:800,act:says('Three markers. Two of them are dry. Classic.')},
   {label:'Casey’s chair',x:88,y:332,w:56,h:98,walk:120,act:says('Casey’s chair. Still spinning a little.')},
   {label:'Pen cup',x:76,y:276,w:24,h:44,walk:110,act:says('Pens, a highlighter and a charging cable. Just a cable, thankfully.')},
   {label:'Casey’s computer',x:100,y:226,w:100,h:84,walk:170,port:'Casey’s computer',act:caseyPC},
   {label:'Sticky note',x:200,y:222,w:42,h:40,walk:230,show:()=>!G.f.sticky,act:()=>inspect({title:'Sticky note on Casey’s monitor',art:`<div class="paper pink"><p class="hand">Okta pw:<br>${CASEYPW}</p></div>`,text:'Casey’s password, out where anyone walking by can read it.',actions:[{t:'Take it',fn:()=>{G.f.sticky=1;give('sticky');say('This needs to be destroyed, and Casey needs a new password.')}}]})},
   {label:'Casey’s keyboard',x:118,y:304,w:92,h:14,walk:170,act:caseyPC},
   {label:'Photo frame',x:248,y:286,w:38,h:34,walk:260,act:says('Casey’s family at the beach. Cute. Also exactly what scammers study to guess security questions.')},
   {label:'Your chair',x:470,y:332,w:60,h:98,walk:500,act:says('My chair. It squeaks. I’ve made peace with it.')},
   {label:'Your keyboard',x:454,y:304,w:92,h:14,walk:500,act:()=>G.f.unlocked?inbox():say('The screen’s waiting for a sign-in. Typing won’t help.')},
   {label:'Your computer',x:440,y:212,w:130,h:92,walk:505,port:'your computer',act:computer,use:it=>it==='phone'&&(okta(),true)},
   {label:'Coffee mug',x:406,y:292,w:32,h:30,walk:430,act:says('An Northwind mug with “#1 Spreadsheet Wizard” on the back. Cold, as usual.')},
   {label:'Papers',x:572,y:288,w:68,h:36,walk:600,act:papers},
   {label:'Desk lamp',x:372,y:244,w:32,h:78,walk:400,act:()=>{G.f.lamp=!G.f.lamp;SC.office.after();SND.play.click();say(G.f.lamp?'Click. Off.':'Click. On.')}},
   {label:'Desk drawer',x:556,y:340,w:72,h:86,walk:590,act:drawer},
   {label:'Shredder',x:652,y:340,w:58,h:90,walk:680,act:()=>say(has('sticky')||has('printout')?'Select what you want to shred below, then click the shredder.':'A cross-cut shredder, hungry for paper.'),
    use:it=>{if(it==='sticky'||it==='printout')SND.play.shred();if(it==='sticky'){drop('sticky');habit('sticky','Shredded the password note. Passwords never go on sticky notes; Casey will change it today.');say('Shredded.');return true}
     if(it==='printout'){drop('printout');habit('trash','Shredded a binned customer list. Anything with customer or employee details goes in the shredder, never the trash.');say('Shredded.');return true}
     if(it==='usb'){say('Shredding it hides what’s on it from IT. Drop box.');return true}return false}},
   {label:'Plant',x:874,y:228,w:28,h:162,walk:860,act:says('A real one. Someone actually waters it.')},
   usbHot('office'),
   {label:'Sam',npc:1,x:758,y:236,w:70,h:196,walk:730,act:sam}
  ]},
 breakroom:{name:'Break room',bg:()=>{const b=ART.breakroom.replace('CITY · SUNNY',G.v.site.tv).replace('>78°<','>'+G.v.site.temp+'<');return withUsb('breakroom',b)},
  actors:()=>[{x:650,svg:CAST.riley(),face:-1}],
  hot:[
   {label:'Office',exit:'l',x:0,y:200,w:56,h:230,walk:60,act:()=>go('office','r')},
   {label:'TV',x:126,y:98,w:206,h:124,walk:230,port:'the TV',act:says('The weather channel. There’s a USB port on the side.')},
   {label:'Poster',x:380,y:150,w:120,h:150,walk:440,act:says('Windows+L locks your screen. Two keys, every time you step away.')},
   {label:'Free lunch flyer',x:544,y:156,w:76,h:100,walk:570,act:qrFlyer,use:it=>it==='phone'&&(qrScan(),true)},
   {label:'Upper cabinets',x:682,y:96,w:102,h:72,walk:730,act:says('Mugs. All chipped. All somebody’s favourite.')},
   {label:'Coffee machine',x:704,y:196,w:62,h:74,walk:730,act:coffee},
   {label:'Lower cabinets',x:682,y:284,w:108,h:146,walk:730,act:says('Cleaning spray and one very old granola bar.')},
   {label:'Fridge',x:790,y:110,w:94,h:320,walk:830,act:()=>SND.play.fridge()||inspect({title:'Fridge door',art:`<div class="paper yellow"><p class="hand">Fridge clean-out Friday 4pm!<br>Label your lunch.</p></div>`,text:'Also a crayon drawing signed “Riley’s kid, age 6”. Inside: a six-pack from Lakeside Paper, one of our customers, labelled “DO NOT TOUCH. Facilities.”'})},
   {label:'Left chair',x:362,y:332,w:56,h:98,walk:390,act:says('Wobbly. Everyone knows. Nobody fixes it.')},
   {label:'Right chair',x:542,y:332,w:56,h:98,walk:560,act:says('The good chair. Usually taken.')},
   {label:'Table',x:346,y:352,w:268,h:40,walk:480,act:says('Crumbs. Somebody had a muffin.')},
   {label:'Mug',x:406,y:324,w:32,h:46,walk:420,act:says('Still steaming. Probably Riley’s.')},
   {label:'Napkin holder',x:522,y:336,w:30,h:30,walk:530,act:says('A napkin from the café next door, with their Wi-Fi password on it. On public Wi-Fi, always use the VPN.')},
   usbHot('breakroom'),
   {label:'Recycling bin',x:620,y:380,w:28,h:52,walk:620,act:says('Cans and bottles. Paper with customer details doesn’t go here; it goes in the shredder.')},
   {label:'Trash can',x:646,y:384,w:26,h:48,walk:650,act:trash},
   {label:'Riley',npc:1,x:616,y:236,w:70,h:196,walk:590,act:riley},
   {label:'IT room',x:898,y:178,w:62,h:254,walk:880,door:'r',act:()=>go('itroom','l')}
  ]},
 itroom:{name:'IT room',bg:()=>ART.itroom,enter:itEnter,after:()=>CABLES.forEach((c,j)=>{const el=document.querySelector('#cab'+j);if(el)el.setAttribute('opacity',G.cab[j]?'0':'1');const l=document.querySelector('#cabl'+j);if(l)l.setAttribute('fill',G.cab[j]?'#e0483b':'#111')}),
  hot:[
   {label:'Break room',exit:'l',x:0,y:200,w:56,h:230,walk:60,act:()=>go('breakroom','r')},
   {label:'Cable tray',x:40,y:36,w:300,h:24,walk:200,act:says('Cables, all labelled. Jordan’s pride and joy.')},
   {label:'Server rack',x:60,y:150,w:96,h:282,walk:150,act:says('Lots of blinking. Don’t touch anything.')},
   {label:'Patch panel rack',x:170,y:150,w:96,h:282,walk:250,act:patch,use:it=>it==='usb'&&(usbPlug('a server'),true)},
   {label:'Thermostat',x:298,y:298,w:38,h:48,walk:310,act:says('18°C. It’s for the servers, not for you.')},
   {label:'Fire extinguisher',x:326,y:338,w:26,h:60,walk:330,act:says('Tag says it was inspected last month. By a real inspector, who signed in.')},
   {label:'Jordan’s chair',x:440,y:332,w:60,h:98,walk:470,act:says('Jordan’s chair. Nope. Not sitting in it.')},
   {label:'Monitor',x:420,y:222,w:120,h:86,walk:480,port:'Jordan’s computer',act:says('Jordan has Business Central in one tab, the Salesforce IT case queue in another, and a wall of blocked Okta sign-ins. Busy day.')},
   {label:'Keyboard',x:436,y:304,w:86,h:14,walk:480,act:says('Locked. Even IT locks their screen.')},
   {label:'Note',x:444,y:298,w:40,h:28,walk:470,act:()=>inspect({title:'Note on Jordan’s desk',art:`<div class="paper yellow"><p class="hand">Out handling the lockdown.<br>Found devices: drop box.<br>Stuck? Use the radio.<br>Jordan, IT</p></div>`,text:''})},
   {label:'Desk phone',x:552,y:284,w:52,h:40,walk:570,act:deskPhone},
   {label:'Mug',x:606,y:294,w:32,h:28,walk:600,act:says('“There’s no place like 127.0.0.1.” IT humour.')},
   {label:'IT drop box',x:688,y:316,w:88,h:116,walk:640,act:()=>inspect({title:'IT drop box',art:`<div class="paper"><b style="color:#0021a0">IT DROP BOX</b><p>Found a USB drive, phone or laptop? Drop it in here.</p><p><b>Don’t plug it in.</b></p></div>`,text:has('usb')?'Select the USB drive below, then click the drop box.':'Locked, with a slot on top.'}),
    use:it=>{if(it==='usb'){drop('usb');SND.play.clunk();say('Clunk. IT can check it safely.');award('teal','Found USB drives go to IT, never into a computer.');return true}if(it==='phone'||it==='badge'){say('That’s mine. I’ll keep it.');return true}return false}},
   {label:'Box of cables',x:770,y:380,w:62,h:52,walk:790,act:says('Spare cables. Some of these are older than USB.')},
   {label:'Incident board',x:786,y:116,w:104,h:104,walk:840,act:says('“Phishing campaign. Exits locked. Status: contain.” That explains things.')},
   {label:'Sticky note on the board',x:890,y:160,w:40,h:36,walk:860,act:decoyNote}
  ]}
};

/* ---------- the four threats ---------- */
function choicesOf(v){return shuf([...v.bad,{t:v.good,ok:1,reply:v.reply}])}
function visitor(){const v=fillSite(G.v.visitor);talk({who:v.label,por:CAST[v.cast](),line:v.line,
 choices:choicesOf(v).map(c=>c.ok?{...c,after:()=>{G.f.courier=1;renderScene();award('orange','Visitors sign in at reception. Never hold or badge a door for anyone.')}}:c)})}
function sam(){const v=fillSite(G.v.ai);if(G.f.ai)return talk({who:'Sam, Customer Service',por:CAST.sam(),line:v.done});
 talk({who:'Sam, Customer Service',por:CAST.sam(),line:v.line,choices:choicesOf(v).map(c=>c.ok?{...c,after:()=>{G.f.ai=1;award('purple',v.lesson)}}:c)})}
function riley(){const v=fillSite(G.v.fin);if(G.f.riley)return talk({who:'Riley, Finance',por:CAST.riley(),line:v.done+' I owe you a coffee.'});
 talk({who:'Riley, Finance',por:CAST.riley(),line:v.line,choices:choicesOf(v).map(c=>c.ok?{...c,after:()=>{G.f.riley=1;award('blue',v.lesson)}}:c)})}
const badgeTake=where=>inspect({title:where,art:`<div class="big">${ICON.badge}</div>`,text:'Your Northwind badge. So that’s where it went.',actions:[{t:'Take badge',fn:()=>{G.f.badge=1;give('badge')}}]});
function tray(){if(G.v.badge==='tray'&&!G.f.badge)return badgeTake('Lost and found tray');say('A lonely glove and somebody’s keys.')}
function plantLobby(){if(G.v.badge==='plant'&&!G.f.badge)return badgeTake('Tucked in the plant pot');say('It’s fake. Like that “urgent invoice” last week.')}
function receptionPC(){if(G.v.badge==='monitor'&&!G.f.badge)return badgeTake('Hanging off the reception monitor');say('Locked. Reception locked it before stepping away. Good.')}
async function officeDoor(){if(G.f.office)return go('office','l');
 if(!has('badge')){SND.play.deny();return say('The reader blinks red. I need my badge.')}
 G.f.office=1;const led=document.querySelector('#led');if(led)led.setAttribute('fill','#4fd18b');SND.play.beep();say('Beep. Green light.');await wait(700);go('office','l')}
const phoneTake=where=>inspect({title:where,art:`<div class="big">${ICON.phone}</div>`,text:'Your phone, with Okta Verify on it.',actions:[{t:'Take phone',fn:()=>{G.f.phone=1;give('phone');SC.office.after()}}]});
function drawer(){SND.play.click();if(G.v.phone==='drawer'&&!G.f.phone)return phoneTake('Desk drawer');say('Charger, gum, an Northwind pen, and a stapler with no staples.')}
function papers(){SND.play.rustle();if(G.v.phone==='papers'&&!G.f.phone)return phoneTake('Under the papers');
 inspect({title:'Papers',art:`<div class="paper"><p><b>From:</b> Mailbox Admin<br><b>Subject:</b> Your mailbox is 99% full</p><p>Click here to upgrade your storage…</p><p class="hand" style="color:#e0483b">Reported to IT! - Casey</p></div>`,text:'A printout of a phishing email someone already reported. Nice.'})}
function computer(){if(G.f.unlocked)return inbox();
 inspect({title:'Your computer',art:`<div class="screen"><b>Sign in</b><p>Approve the sign-in with Okta Verify on your phone.</p></div>`,text:has('phone')?'Use your phone to sign in.':'You need your phone to sign in.',actions:has('phone')?[{t:'Sign in with my phone',fn:okta}]:[]})}
function okta(){const n=G.v.okta,opts=shuf([n,(n+37)%89+10,(n+61)%89+10]);
 modal(`<div class="okta"><div class="screen"><b>Okta Verify</b><p>On your phone, tap this number:</p><div class="num">${n}</div></div><div class="phone"><div class="pscreen"><b>Are you trying to sign in?</b><p>Northwind · ${G.v.site.city}</p>${opts.map(o=>`<button class="btn alt pick" data-n="${o}">${o}</button>`).join('')}</div></div></div><p class="note" id="okmsg">Number matching means nobody else’s sign-in can be approved by accident.</p>`,'Sign in');SND.play.vibrate();
 document.querySelectorAll('.pick').forEach(b=>b.onclick=()=>{if(+b.dataset.n===n){G.f.unlocked=1;closeModal();SND.play.chime();say('Signed in.');setTimeout(inbox,500)}else{b.disabled=true;$('#okmsg').textContent='That isn’t the number on your screen, so Okta won’t approve it. Try again.'}})}
function inbox(){if(G.dig.red)return say('Inbox is clear. The phish is reported.');
 if(!G.mails)G.mails=shuf([{...fillSite(G.v.phish),p:1},...G.v.legit.map(l=>({...fillSite(l),p:0}))]);const mails=G.mails,S=[];let cur=null;
 modal(`<div class="client"><div class="list">${mails.map((x,i)=>`<button class="mi" data-i="${i}"><b>${esc(x.t)}</b><span>${esc(x.s)}</span></button>`).join('')}</div><div class="read" id="read"><p class="note">Pick an email to read it. Click anything that looks suspicious.</p></div></div>`,'Inbox');
 document.querySelectorAll('.mi').forEach(b=>b.onclick=()=>{document.querySelectorAll('.mi').forEach(x=>x.classList.toggle('on',x===b));const x=mails[+b.dataset.i];S.length=0;cur=x;
  $('#read').innerHTML=`<div id="mbox">${mailHTML(x.m,S)}</div><div class="row"><button class="btn" id="rep">Report phishing</button><button class="btn alt" id="rpl">Reply</button></div><div id="mfb"></div>`;bindSegs($('#mbox'));
  $('#rep').onclick=()=>{if(cur.p){SND.play.whoosh();const g=grade($('#mbox'),S);$('#rep').remove();$('#rpl').remove();$('#mfb').innerHTML=`<div class="fb"><b>Reported.</b> You marked ${g.found} of ${g.total} red flags.${flagList(g.list)}</div><div class="row"><button class="btn" id="mdone">Continue</button></div>`;$('#mdone').onclick=()=>{closeModal();award('red','Report phishing with the Report button. Never reply, click or pay.')}}
   else $('#mfb').innerHTML='<div class="fb no">That one is real: from @northwind.example, about something expected, asking for nothing unusual. Reporting a real email isn’t harmful, but look again at the others.</div>'};
  $('#rpl').onclick=()=>{if(cur.p){wrong(cur.reply);$('#mfb').innerHTML=`<div class="fb no"><b>Not that. 30 seconds added.</b> ${esc(cur.reply)}</div>`}else $('#mfb').innerHTML='<div class="fb">Nothing to reply to here. It’s a normal email.</div>'}})}

/* ---------- traps, extras and good habits ---------- */
function deskBell(){G.bell++;SND.play.bell(G.bell);
 say(['Ding! Nobody’s at reception. Everyone’s busy with the lockdown.','Ding! Still nobody.','Ding ding! The plant is not impressed.','Ding. That’s enough bell for one day.'][Math.min(3,G.bell-1)])}
/* Casey's locked computer takes real typing. The right password works, and then you hear about it. */
function caseyPC(){if(G.f.caseyLock)return inspect({title:'Casey’s computer',art:`<div class="lockscr"><div class="av">C</div><b>Account locked</b><p>${G.f.caseyIn?'IT forced a password reset after that sign-in.':'Too many wrong passwords. Casey has to call IT now.'}</p></div>`,text:G.f.caseyIn?'Casey’s account is locked until IT resets it. Because someone used it.':'Locked out. Casey will not be thrilled.'});
 modal(`<div class="ins"><div class="insart"><div class="lockscr"><div class="av">C</div><b>Casey</b><p>casey@northwind.example</p></div></div><div><h3>Casey’s computer</h3><p>Locked. Casey hit Windows+L before stepping away. Good habit.</p><div class="pw"><input id="cpw" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore placeholder="Password" aria-label="Password for Casey’s account"><button class="btn" id="cpgo">Sign in</button></div><p class="kmsg" id="cpm" role="status"></p><div class="row"><button class="btn alt" id="cpno">Walk away</button></div></div></div>`,'Casey’s computer');
 const inp=$('#cpw');setTimeout(()=>inp.focus(),40);inp.addEventListener('input',()=>SND.play.type());
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')submit();if(e.key==='Escape')closeModal()});
 $('#cpno').onclick=closeModal;$('#cpgo').onclick=submit;
 function submit(){const v=inp.value;if(!v)return;
  if(v.trim()===CASEYPW)return caseyIn();
  G.cpw++;inp.value='';SND.play.deny();
  if(G.cpw>=3){G.f.caseyLock=1;closeModal();say('“Account locked.” Guessing at someone’s password gets noticed. And it’s still not my account.');return}
  $('#cpm').innerHTML=`<span class="no">Incorrect password. ${3-G.cpw} tr${3-G.cpw>1?'ies':'y'} left before the account locks.</span>`}}
function caseyIn(){G.f.caseyIn=1;G.f.caseyLock=1;SND.play.chime();
 wrong('Signed in to Casey’s computer with the password from the sticky note. Using someone else’s password is acting as them: everything you do is logged as Casey. A found password gets reported and shredded, never used.',30);
 modal(`<div class="ins"><div class="insart"><div class="desk"><b>Welcome, Casey</b><div class="ic"><span>Outlook</span><span>Teams</span><span>BC</span><span>Payroll export.xlsx</span></div></div></div><div><h3>You’re in. As Casey.</h3><p>Casey’s whole working life is open: email, Teams, Business Central, and a payroll export on the desktop.</p></div></div><div class="stop" style="margin-top:16px"><div class="tag">Security alert</div><h2>That wasn’t your account.</h2><p>You just signed in with a coworker’s password. Even with good intentions, everything you do now is logged as <b>Casey</b>, and IT sees a sign-in Casey didn’t make. That’s exactly what an attacker does with a found password.</p><p>The right move: shred the note, tell Casey and IT, and let Casey change the password. IT has locked the account for a reset.</p><p class="note"><b>30 seconds added.</b></p><div class="row"><button class="btn" id="cpout">Sign out and walk away</button></div></div>`,'Security alert');
 SND.play.wrong();$('#cpout').onclick=()=>{closeModal();say('Signed out. I should not have done that. The note goes in the shredder.')}}
/* The patch panel: every cable can come out. Each one takes a system down until it goes back in. */
function patch(){const draw=msg=>{modal(`<div class="ins"><div class="insart"><div class="ports">${CABLES.map((c,i)=>`<button class="port${G.cab[i]?' out':''}" data-p="${i}" aria-pressed="${!G.cab[i]}" aria-label="${esc(c.n)} cable, ${G.cab[i]?'unplugged. Click to plug back in':'plugged in. Click to unplug'}"><i style="--k:${c.c}"></i><span>${esc(c.n)}</span></button>`).join('')}</div></div><div><h3>Patch panel</h3><p>Every cable is labelled. Jordan’s pride and joy.</p>${msg||''}<div class="row"><button class="btn alt" id="pclose">Close</button></div></div></div>`,'Patch panel');
  $('#pclose').onclick=closeModal;
  $('#panel').querySelectorAll('.port').forEach(b=>b.onclick=()=>{const i=+b.dataset.p,c=CABLES[i];
   if(G.cab[i]){delete G.cab[i];SND.play.plug();SC.itroom.after();return draw(`<p class="kmsg">${esc(c.n)} is back online. Phew.</p>`)}
   G.cab[i]=1;SND.play.unplug();setTimeout(()=>SND.play.deny(),120);SC.itroom.after();
   if(!G.f.cableWarn){G.f.cableWarn=1;G.lessons.push('Unplugged cables in the server room. Only IT touches network and server equipment; one cable can take a whole office down.')}
   draw(`<div class="stop"><div class="tag">Outage</div><p><b>${esc(c.n)} is down.</b> ${esc(c.w)}</p><p>Server room equipment is IT’s job. If something looks wrong in here, call IT; don’t fix it yourself. Click the cable again to plug it back in.</p></div>`)})};draw()}
/* Plugging the found drive into the break room TV: the payload says hello. */
function malwareTV(){G.f.usbPlugged=1;SND.play.alarm();
 modal(`<div class="mal" role="img" aria-label="The TV fills with a grinning red malware face"><div class="scan"></div><svg viewBox="0 0 320 220" aria-hidden="true"><rect width="320" height="220" fill="#120406"/>
  <path d="M60 196C40 120 70 30 160 26S280 120 260 196Z" fill="#2a0a0e" stroke="#ff3b3b" stroke-width="3"/>
  <path d="M86 70 70 30 112 58M234 70 250 30 208 58" fill="#ff3b3b"/>
  <path d="M96 98l52 18-8 22-48-10zM224 98l-52 18 8 22 48-10z" fill="#ff3b3b"/><circle cx="122" cy="118" r="6" fill="#fff"/><circle cx="198" cy="118" r="6" fill="#fff"/>
  <path d="M148 140h24l-12 16z" fill="#ff3b3b"/>
  <path d="M84 160Q160 214 236 160L222 176 208 166 194 182 180 168 166 186 152 168 138 184 124 168 110 180 96 166Z" fill="#fff" stroke="#ff3b3b" stroke-width="3" stroke-linejoin="round"/></svg>
  <div class="mt">Q4_BONUSES.exe IS RUNNING</div><div class="ms">Copying files… disabling antivirus… looking for more computers on the network…</div></div>
  <div class="row" style="margin-top:14px"><button class="btn" id="malok">Yank the drive out</button></div>`,'Malware on the TV');
 setTimeout(()=>SND.play.glitch(),900);$('#malok').onclick=()=>usbPlug('the TV',true)}
function usbPlug(where,shown){if(where==='the TV'&&!shown)return malwareTV();G.f.usbPlugged=1;if(!shown)SND.play.alarm();wrong(`Plugged a found USB drive into ${where}. A planted drive can install malware the instant it connects, on any device.`,60);
 modal(`<div class="stop"><div class="tag">Security incident</div><h2>Stop. Unplug it.</h2><p>You just plugged an unknown USB drive into <b>${esc(where)}</b>. Drives left lying around are a favourite way to get malware inside a company: it can run the moment the drive connects, before anything appears on screen.</p><p>In real life this means calling IT right away so they can check the device. Found drives go to IT, unplugged, every time.</p><p class="note"><b>60 seconds added.</b></p><div class="row"><button class="btn" id="unplug">Unplug it</button></div></div>`,'Security incident');
 $('#unplug').onclick=()=>{closeModal();say('Unplugged. That goes straight to IT.')}}
function qrFlyer(){if(G.f.qr)return say('Taken down and reported.');
 inspect({title:'“Free lunch!” flyer',art:`<div class="paper"><b style="color:#1f7a4d">FREE LUNCH!</b><p>Scan the code to claim your free lunch today. Sign in with your work account.</p><p style="font-size:12px;color:#5a6166">No company logo, no name, no department.</p></div>`,text:'Nobody in the office seems to know who put it up.',
  actions:[{t:'Scan it with my phone',fn:qrScan},{t:'Take it down and tell IT',fn:()=>{G.f.qr=1;habit('qr','Reported a QR code flyer nobody owned. QR codes can hide phishing links, so don’t scan codes you weren’t expecting.')}}]})}
function qrScan(){if(!has('phone'))return say('I’d need my phone. And honestly, I shouldn’t scan a random code anyway.');if(G.f.qrscan)return say('Not falling for that twice.');G.f.qrscan=1;
 wrong('Scanned a QR code from an unknown flyer. It opened a fake work sign-in page: “quishing”, phishing through QR codes.',45);
 inspect({title:'Your phone',art:`<div class="screen"><b>Northwind Login</b><p>northwind-lunch.click</p><p>Enter your work email and password to claim your lunch.</p></div>`,text:'A fake sign-in page. Closing it without typing anything. 45 seconds added.'})}
function trash(){SND.play.rustle();if(G.f.printout)return say('Just napkins and a banana peel now.');
 inspect({title:'Trash can',art:`<div class="paper"><b>Customer contacts, Q4</b><p>Names, phone numbers and account numbers for 40 customers.</p></div>`,text:'Someone threw a printed customer list in the regular trash.',actions:[{t:'Take it to shred',fn:()=>{G.f.printout=1;give('printout')}}]})}
function logoEgg(){G.f.logo=(G.f.logo||0)+1;if(G.f.logo<4)return say(['Our logo. Four dots, zero ways out.','Four dots. Orange, red, blue, teal.','Four dots… four of something?'][G.f.logo-1]);
 say('Found it: four dots, four offices. Dayton, Tulsa, Boise and Knoxville. Today you’re in '+G.v.site.short+'.')}
function coffee(){G.f.cups=(G.f.cups||0)+1;SND.play.brew();say(['Brewing… one coffee for the road.','Another one? This is a lockdown, not a café.','The machine is judging you now.'][Math.min(2,G.f.cups-1)])}
function decoyNote(){inspect({title:'Sticky note on the incident board',art:`<div class="paper yellow"><p class="hand">EXIT OVERRIDE<br>${G.v.decoy.split('').join(' ')}<br>shh!</p></div>`,text:'A code, right there on a sticky note. Convenient. Maybe a little too convenient.'})}
function deskPhone(){if(G.f.call)return say('Quiet now. IT knows about the call.');SND.play.ring();
 talk({who:'“Microsoft Support”',por:`<div class="big">${ICON.deskphone}</div>`,line:'Hello, this is Microsoft Support. We detected a virus coming from your network. Please go to our website and read me the code, so I can take control of your computer and remove it right away.',
 choices:shuf([{t:'“Okay. What’s the website?”',why:'Microsoft doesn’t call people about viruses. Remote access hands a scammer full control of your computer.'},
  {t:'Hang up, and tell IT about the call.',ok:1,reply:'(Click.)',after:()=>{G.f.call=1;habit('call','Hung up on fake “Microsoft Support”. Real support never cold-calls you for remote access.')}}])})}
async function itEnter(){if(!has('phone')||G.f.push)return;await wait(900);if(G.scene!=='itroom'||G.st!=='play'||!$('#ov').hidden)return;G.f.push=1;SND.play.vibrate();
 talk({who:'Okta Verify, on your phone',por:`<div class="big">${ICON.phone}</div>`,line:'Are you trying to sign in? Unknown device, in a city you’ve never been to. Just now. You didn’t start a sign-in.',
 choices:shuf([{t:'Approve, to make it stop',why:'Approving a sign-in you didn’t start hands your account to someone else. That’s what push-spam is counting on.'},
  {t:'Deny',ok:1,reply:'Denied. If more show up, tell IT.',after:()=>{}},
  {t:'Deny, and tell IT right away',ok:1,reply:'Denied and reported. IT will reset your password.',after:()=>habit('push','Denied a surprise Okta prompt and told IT. Someone else had your password.')}])})}

/* ---------- engine ---------- */
const stage=()=>$('#stage');
const val=v=>typeof v==='function'?v():v;
function renderScene(){const S=SC[G.scene];$('#bg').innerHTML=S.bg();$('#gscene').textContent=S.name;
 $('#actors').innerHTML=(S.actors?S.actors():[]).map(a=>`<div class="actor" style="left:${a.x/9.6}%;--f:${a.face||1}">${a.svg}</div>`).join('');
 if(G.f.office&&G.scene==='lobby'){const led=document.querySelector('#led');if(led)led.setAttribute('fill','#4fd18b')}
 if(S.after)S.after();
 const H=$('#hots');H.innerHTML='';[...S.hot].sort((a,b)=>(a.npc||0)-(b.npc||0)).forEach(h=>{if(h.show&&!h.show())return;const b=document.createElement('button');b.className='hs'+(h.exit?' exit '+h.exit:'')+(h.door?' door':'');
  b.style.cssText=`left:${val(h.x)/9.6}%;top:${val(h.y)/5.4}%;width:${h.w/9.6}%;height:${h.h/5.4}%`;b.setAttribute('aria-label',lab(h));if(h.exit)b.innerHTML=`<span>${h.exit==='l'?'‹ ':''}${esc(lab(h))}${h.exit==='r'?' ›':''}</span>`;
  b.onclick=e=>{e.stopPropagation();onHot(h)};b.onmouseenter=b.onfocus=()=>verb(lab(h));b.onmouseleave=b.onblur=()=>verb('');H.appendChild(b)});
 placeMe()}
function verb(label){const v=$('#verb');v.textContent=G.sel?`Use ${ITEMS[G.sel].name.toLowerCase()} on ${label?label.toLowerCase():'…'}`:(label||'Click around the room to look, take and talk.')}
function placeMe(){const m=$('#me');m.style.left=(G.x/9.6)+'%';m.style.setProperty('--f',G.face)}
async function walkTo(x){x=Math.max(56,Math.min(904,x));const d=Math.abs(x-G.x);if(d<6)return;G.face=x>G.x?1:-1;const m=$('#me');
 if(RMg){G.x=x;placeMe();return}const ms=Math.min(1400,d/0.5);m.style.transitionDuration=ms+'ms';m.classList.add('walking');G.x=x;placeMe();
 const steps=setInterval(()=>SND.play.step(),300);SND.play.step();await wait(ms);clearInterval(steps);m.classList.remove('walking')}
async function onHot(h){if(G.busy||G.st!=='play')return;G.busy=true;hideSay();try{await walkTo(val(h.walk)??(val(h.x)+h.w/2))}finally{G.busy=false}
 if(!h.exit){G.seen.add(G.scene+':'+lab(h));valuesCheck()}
 if(G.sel){const it=G.sel;selItem(null);if(h.use&&h.use(it))return;if(it==='usb'&&h.port)return usbPlug(h.port);return say(QUIP[it])}h.act()}
async function go(scene,from){if(G.st!=='play')return;const s=stage();s.classList.add('fade');await wait(RMg?0:180);G.scene=scene;G.x=from==='l'?90:870;G.face=from==='l'?1:-1;SND.play.door();SND.room(scene);renderScene();s.classList.remove('fade');verb('');(SC[scene].enter||(()=>{}))()}
let sayT=null;
function say(t){const b=$('#bub');b.textContent=t;b.hidden=false;const pct=Math.max(14,Math.min(86,G.x/9.6));b.style.left=pct+'%';$('#live').textContent=t;clearTimeout(sayT);sayT=setTimeout(hideSay,Math.max(2600,t.length*55))}
function hideSay(){$('#bub').hidden=true}
function modal(html,label){const ov=$('#ov');$('#panel').innerHTML=`<button class="x" id="mx" aria-label="Close">×</button>${html}`;ov.hidden=false;ov.setAttribute('aria-label',label||'Details');$('#mx').onclick=closeModal;hideSay();
 const f=$('#panel').querySelector('button:not(.x),.seg')||$('#mx');setTimeout(()=>f.focus(),30)}
function closeModal(){$('#ov').hidden=true;stage().focus({preventScroll:true})}
function inspect(o){modal(`<div class="ins"><div class="insart">${o.art||''}</div><div><h3>${esc(o.title)}</h3>${o.text?`<p>${esc(o.text)}</p>`:''}<div class="row">${(o.actions||[]).map((a,i)=>`<button class="btn" data-a="${i}">${esc(a.t)}</button>`).join('')}<button class="btn alt" data-a="close">Close</button></div></div></div>`,o.title);
 $('#panel').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{closeModal();if(b.dataset.a!=='close')o.actions[+b.dataset.a].fn()})}
function talk(o){if(!o.who.startsWith('Jordan'))SND.play.talk();const draw=(line,choices,fb)=>{modal(`<div class="talk"><div class="por">${o.por.startsWith('<svg class="ppl"')?portrait(o.por):o.por}</div><div class="say"><div class="nm">${esc(o.who)}</div><p class="ln">${esc(line)}</p>${fb||''}<div class="ch">${choices.map((c,i)=>`<button class="btn alt opt" data-c="${i}" ${c.used?'disabled':''}>${esc(c.t)}</button>`).join('')}${choices.length?'':'<button class="btn" data-c="end">Continue</button>'}</div></div></div>`,o.who);
  $('#panel').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{if(b.dataset.c==='end'){closeModal();if(o._after)o._after();return}const c=choices[+b.dataset.c];
   if(c.ok){o._after=c.after;draw(c.reply||line,[],'')}else{c.used=1;wrong(c.why);draw(line,choices,`<div class="fb no"><b>Not that. 30 seconds added.</b> ${esc(c.why)}</div>`)}})};
 o.choices=(o.choices||[]).map(c=>({...c}));draw(o.line,o.choices,'')}
function give(it){if(!has(it))G.inv.push(it);drawInv(it);SND.play.pickup();say(`Got it: ${ITEMS[it].name.toLowerCase()}.`)}
function drop(it){G.inv=G.inv.filter(x=>x!==it);if(G.sel===it)G.sel=null;drawInv()}
function drawInv(fresh){$('#inv').innerHTML=G.inv.length?G.inv.map(i=>`<button class="it${G.sel===i?' on':''}${fresh===i?' new':''}" data-i="${i}" aria-pressed="${G.sel===i}" title="${esc(ITEMS[i].name)}">${ICON[i]||ICON.sticky}<span>${esc(ITEMS[i].name)}</span></button>`).join(''):'<span class="empty">Your pockets are empty.</span>';
 $('#inv').querySelectorAll('.it').forEach(b=>b.onclick=()=>{const i=b.dataset.i;selItem(G.sel===i?null:i);if(G.sel)say(ITEMS[i].desc+' Now click where to use it.')})}
function selItem(i){G.sel=i;drawInv();verb('');stage().classList.toggle('using',!!i)}
function wrong(why,sec=30){G.pen+=sec;G.wpen+=sec;G.wrong++;G.lessons.push(why);hud(true);SND.play.wrong()}
function habit(k,text){if(G.habits[k])return;G.habits[k]=text;toast(`<b>Good habit found (${Object.keys(G.habits).length} of ${HABITS})</b><span>${esc(text)}</span>`,'habit','habit');valuesCheck()}
/* Northwind Formula achievements. Curious and G.A.S. can land mid-run; the rest are judged at the exit. Saved per browser, per month. */
function valuesCheck(){if(G.st!=='play')return;
 if(G.seen.size>=20)ach('curious');
 if(G.habits.trash&&G.dig.purple)ach('gas')}
function ach(id,quiet){if(G.ach[id])return;G.ach[id]=1;const e=VALUES.find(x=>x.id===id),fo=focusOf().id===id,s=LS.get('ph-values',{}),m=monthNow();
 s.all=s.all||{};s.all[id]=(s.all[id]||0)+1;s.m=s.m||{};s.m[m]=[...new Set([...(s.m[m]||[]),id])];LS.set('ph-values',s);
 if(quiet)return;toast(`<div class="badge">${e.mark}</div><b>Northwind Formula: ${esc(e.name)}${fo?' · this month’s focus':''}</b><span>${esc(e.got)}</span>`,'ach','ach')}
function award(c,lesson){if(G.dig[c])return;G.dig[c]=lesson;hud();toast(`<div class="disc" style="background:${COL[c]}">${G.code[c]}</div><b>Threat cleared</b><span>${esc(lesson)}</span>`,'award','award');burst($('#gdig'));valuesCheck();
 if(ORDER.every(k=>G.dig[k]))setTimeout(()=>say('That’s every digit. Time to get to the exit in the lobby.'),2600)}
/* toasts queue up, so an achievement doesn't wipe the digit that earned it */
let toastT=null;const toastQ=[];
function toast(html,cls,snd){toastQ.push([html,cls,snd]);if(!toastT)toastNext()}
function toastNext(){const t=$('#toast'),n=toastQ.shift();if(!n){t.hidden=true;toastT=null;return}t.className='toast '+n[1];t.innerHTML=n[0];t.hidden=false;if(n[2])SND.play[n[2]]();toastT=setTimeout(toastNext,3600)}
function hud(flash){$('#gclk').textContent=fmt(elapsed());
 $('#gdig').innerHTML=ORDER.map(c=>`<span class="dg${G.dig[c]?' got':''}" style="--c:${COL[c]}" aria-label="${c} digit ${G.dig[c]?G.code[c]:'not found'}">${G.dig[c]?G.code[c]:''}</span>`).join('');
 if(flash){const c=$('#gclk');c.classList.add('hot');clearTimeout(hud.t);hud.t=setTimeout(()=>c.classList.remove('hot'),700)}}

/* ---------- hints: Jordan from IT on the radio, from a nudge to the exact step, based on progress and this run's layout ---------- */
const BADGEHINT={tray:['Check the reception desk.','Take your badge from the lost and found tray.'],plant:['Check around the plant by the side entrance.','Your badge is tucked in the plant pot.'],monitor:['Look behind the reception desk.','Your badge is hanging off the reception monitor.']};
const PHONEHINT={drawer:['Your desk has a drawer.','Open your desk drawer and take your phone.'],papers:['Something’s under the papers on your desk.','Lift the papers on your desk and take your phone.']};
const GOALS=[
 {id:'courier',done:()=>G.f.courier,h:()=>[`Someone at the lobby’s side entrance wants in.`,`Talk to the ${G.v.visitor.label.toLowerCase()}. What does the visitor log say?`,`Send them to reception to sign in. Never badge someone in or hold the door.`]},
 {id:'badge',done:()=>G.f.office,h:()=>['The office door needs a badge. Where did you leave yours?',BADGEHINT[G.v.badge][0],BADGEHINT[G.v.badge][1]+' Then click the office door.']},
 {id:'phone',done:()=>G.f.phone,h:()=>['You’ll need your phone to sign in to your computer. It’s at your desk in the office.',PHONEHINT[G.v.phone][0],PHONEHINT[G.v.phone][1]]},
 {id:'unlock',done:()=>G.f.unlocked,h:()=>['Your computer is waiting for you to sign in.','Sign in with Okta Verify: match the number on the screen.','Click your computer, choose “Sign in with my phone”, and tap the number the screen shows.']},
 {id:'phish',done:()=>G.dig.red,h:()=>['Check your inbox.','One email isn’t what it seems. Look closely at sender addresses and links.',`Open the email from ${G.v.phish.t} and click Report phishing.`]},
 {id:'usb',done:()=>G.f.usb,h:()=>[`Somebody dropped something ${G.v.usb.near}. Check the floor.`,'A USB drive. Take it, but don’t plug it in anywhere.',`Pick up the USB drive ${G.v.usb.w}.`]},
 {id:'drop',done:()=>G.dig.teal,h:()=>['Found devices are IT’s job.','The IT room, past the break room, has a drop box for found devices.','Select the USB drive in your pockets, then click the IT drop box.']},
 {id:'riley',done:()=>G.dig.blue,h:()=>['Riley in the break room looks worried.','Talk to Riley. The office whiteboard has a reminder about exactly this.','Tell Riley to verify through a number or contact they already know, and loop in their manager.']},
 {id:'ai',done:()=>G.dig.purple,h:()=>['Sam in the office has a question about something new.','Talk to Sam. It’s about AI, and AI changes what you can trust.','Tell Sam to stick to approved tools (Copilot or our team Claude) and to verify through a known channel, never by how real something looks or sounds.']},
 {id:'exit',done:()=>false,h:()=>['You have every digit.','The exit keypad is in the lobby. The colours show the order. Ignore any code you didn’t earn.',`Enter the ${ORDER.slice(0,-1).join(', ')} then ${ORDER[ORDER.length-1]} digits on the lobby exit keypad.`]}
];
function hint(){if(G.st!=='play')return;SND.play.radio();const g=GOALS.find(x=>!x.done());
 const draw=()=>{const n=G.hintLv[g.id]||0;talk({who:'Jordan, IT (on the radio)',por:CAST.jordan(),line:n?g.h().slice(0,n).join(' '):'Jordan here. Want a hint? Each one adds 15 seconds to your time.',choices:[]});
  const ch=$('#panel').querySelector('.ch');ch.innerHTML=(n<3?`<button class="btn" id="more">${n?'Another hint':'Yes, a hint'} (+15 s)</button>`:'')+'<button class="btn alt" id="nvm">Thanks, Jordan</button>';
  if($('#more'))$('#more').onclick=()=>{G.hintLv[g.id]=n+1;G.hints++;G.pen+=15;hud(true);draw()};$('#nvm').onclick=closeModal};
 draw()}

/* ---------- exit keypad and the finish ---------- */
function keypad(){if(G.st!=='play')return;const got=ORDER.filter(c=>G.dig[c]).length;let v='';
 const draw=msg=>{modal(`<div class="kp"><div class="kpw"><div class="slots">${ORDER.map((c,i)=>`<span style="--c:${COL[c]}">${v[i]||''}</span>`).join('')}</div><div class="keys">${[1,2,3,4,5,6,7,8,9,'C',0,'OK'].map(k=>`<button class="key${k==='OK'?' ok':''}" data-k="${k}">${k}</button>`).join('')}</div></div><div><h3>Exit keypad</h3><p>${ORDER.length} digits, in the order of the coloured slots.</p><p class="note">You have ${got} of ${ORDER.length} digits.${got<ORDER.length?' Clear the threats in each area to find the rest.':''}</p><p id="kmsg" class="kmsg">${msg||''}</p></div></div>`,'Exit keypad');
  $('#panel').querySelectorAll('.key').forEach(b=>b.onclick=()=>{const k=b.dataset.k;SND.play.key(k);if(k==='C'){v='';draw()}else if(k==='OK'){if(v.length<ORDER.length)return;
   if(v===ORDER.map(c=>G.code[c]).join('')){SND.play.keyOk();SND.play.unlock();return win()}
   SND.play.keyBad();
   if(v===G.v.decoy){wrong('Used a code found on a sticky note. Codes and passwords left lying around are bait or out of date: never use them, report them.',45);v='';return draw('<span class="no">The keypad flashes red. That “override” was bait. 45 seconds added.</span>')}
   wrong('Guessing at a keypad is like guessing a password: it slows you down and gets noticed.');v='';draw('<span class="no">Wrong code. 30 seconds added.</span>')}else if(v.length<ORDER.length){v+=k;draw()}})};
 draw()}
function valuesList(fo){return `<ul class="efl">${VALUES.map(e=>{const got=G.ach[e.id],isF=e.id===fo.id;return `<li class="ef${got?'':' no'}${isF?' fo':''}"><div class="badge">${e.mark}</div><b>${esc(e.name)}${isF?'<em>THIS MONTH’S FOCUS</em>':''}</b><span>${esc(got?e.got:e.how)}</span></li>`}).join('')}</ul>`}
function win(){const pb=LS.get('ph-escape',null);G.st='done';clearInterval(G.tick);const t=elapsed();G.final=t;closeModal();SND.play.win();lbSave('escape',{t:Math.round(t),wrong:G.wrong,run:G.run});
 /* judged at the exit: the time, what you gave up, and whether you beat yesterday */
 if(t<240&&!G.hints)ach('scoreboards',1);
 if(G.dig.teal&&G.habits.sticky&&!G.f.usbPlugged&&!G.f.caseyIn)ach('givers',1);
 if(pb&&Math.round(t)<pb.t)ach('purpose',1);
 const fo=focusOf(),nAch=Object.keys(G.ach).length;
 const hb=Object.values(G.habits);
 $('#ov').hidden=false;$('#panel').innerHTML=`<div class="end"><div class="tag">Exit unlocked</div><h2>You got out</h2><div class="score" id="fin">0:00</div>
  <p>${G.wrong?`${G.wrong} wrong call${G.wrong>1?'s':''} (+${G.wpen}s)`:'No wrong calls'}${G.hints?`, ${G.hints} hint${G.hints>1?'s':''} (+${G.hints*15}s)`:', no hints'}. Good habits found: ${hb.length} of ${HABITS}. Your time is posted if it beats your best.</p>
  <h3>What you practised</h3><ul class="flags">${ORDER.map(c=>`<li><span class="ok" style="color:${COL[c]}">●</span> ${esc(G.dig[c])}</li>`).join('')}${hb.map(h=>`<li><span class="ok">✓</span> ${esc(h)}</li>`).join('')}</ul>
  ${G.lessons.length?`<h3>Calls to rethink</h3><ul class="flags">${G.lessons.map(l=>`<li><span class="no">✗</span> ${esc(l)}</li>`).join('')}</ul>`:''}
  <h3>The Northwind Formula: ${nAch} of ${VALUES.length}${G.ach[fo.id]?', including this month’s focus':''}</h3>${valuesList(fo)}<p class="purpose">${esc(PURPOSE)}</p>
  <div class="row"><button class="btn" id="again">Play again</button></div></div>`;
 $('#again').onclick=start0;countUp($('#fin'),Math.round(t),fmt);burst($('#fin'));$('#again').focus()}
function dressMe(){$('#me').innerHTML=CAST.me({look:G.look})}
function start0(){newGame(Math.floor(Math.random()*2**31));G.mails=null;G.look=LS.get('ph-look','m');dressMe();renderScene();hud();drawInv();verb('');const pb=LS.get('ph-escape',null);
 $('#ov').hidden=false;$('#panel').innerHTML=`<div class="intro2"><div><div class="tag">Phishers presents</div><h2>Lockdown</h2><p>A phishing campaign has hit Northwind and IT has locked every exit. Clear five threats around the building to earn the digits of the exit code, then get out as fast as you can.</p>
  <ul><li>Click anywhere to walk. Click people and things to look, take and talk.</li><li>Click an item in your pockets, then click where to use it.</li><li>Wrong calls add time. Stuck? Radio Jordan in IT for a hint (+15 seconds).</li><li>Every game is set up differently, so no two runs are the same.</li>${pb?`<li>Your best: <b>${fmt(pb.t)}</b>.</li>`:''}</ul><div class="row"><button class="btn" id="go">Start the clock</button></div><p class="note" id="gomsg"></p></div>
  <div class="pickme" role="radiogroup" aria-label="Choose your character"><div class="pm-h">Play as</div>${[['m','male'],['f','female']].map(([k,t])=>`<button class="pm${G.look===k?' on':''}" role="radio" aria-checked="${G.look===k}" aria-label="${t} character" data-look="${k}">${portrait(CAST.me({look:k}))}</button>`).join('')}</div></div>`;
 $('#panel').querySelectorAll('.pm').forEach(b=>b.onclick=()=>{G.look=b.dataset.look;LS.set('ph-look',G.look);dressMe();$('#panel').querySelectorAll('.pm').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-checked',on)})});
 $('#go').onclick=async()=>{SND.init();SND.music(true);const btn=$('#go');btn.disabled=true;btn.textContent='Setting up your building…';let seed=Math.floor(Math.random()*2**31);
  try{if(typeof PH!=='undefined'&&PH.escStart){const r=await PH.escStart();seed=r.seed;G.run=r.run}}catch(e){$('#gomsg').textContent='Couldn’t reach the scoreboard, so this run won’t be posted: '+e.message;await wait(1600)}
  const run=G.run;newGame(seed);G.run=run;G.mails=null;dressMe();renderScene();hud();drawInv();
  $('#ov').hidden=true;G.st='play';G.t0=Date.now();G.tick=setInterval(hud,250);SND.room('lobby');say('Locked in. Let’s find a way out.');stage().focus({preventScroll:true})};$('#go').focus()}

/* stage-level input: walk on click, Escape closes panels */
$('#stage').addEventListener('click',e=>{if(G.st!=='play'||G.busy||e.target.closest('.hs,.ov,.hud,.bubble'))return;const r=stage().getBoundingClientRect();if(G.sel)selItem(null);walkTo((e.clientX-r.left)/r.width*960)});
$('#ov').addEventListener('click',e=>e.stopPropagation()); /* panel buttons get redrawn mid-click; never let that click walk the player */
$('#bub').onclick=hideSay;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#ov').hidden&&G.st==='play')closeModal()});
$('#ghint').onclick=e=>{e.stopPropagation();hint()};
/* sound: the speaker cycles all on, music off, muted. Sound starts on the first click (browser rule). */
function sndDraw(){const b=$('#gsnd'),m=SND.mode(),nxt={all:'turn the music off',nomusic:'mute all sound',off:'turn sound on'}[m];b.dataset.m=m;$('#gsndt').textContent=SND.label();b.setAttribute('aria-label',`${SND.label()}. Click to ${nxt}.`)}
$('#gsnd').onclick=e=>{e.stopPropagation();SND.cycle();if(G.st!=='intro'){SND.music(true);SND.room(G.scene)}sndDraw();SND.play.click()};
$('#stage').addEventListener('pointerdown',()=>{SND.init();if(G.st==='play'){SND.music(true);SND.room(G.scene)}},{passive:true});
sndDraw();
start0();
