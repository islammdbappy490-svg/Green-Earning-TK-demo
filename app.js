(() => {
 const KEY='green_earning_tk_v2';
 const BOT='Green_earning_Tkbot';    // আপনার Telegram বটের username (@ ছাড়া)
 let RATE=0.1;          // ডেমো রেট: 1 Point = ৳0.10 (পরে সার্ভার থেকে আসবে)
 let MIN_WD=100;        // ডেমো সর্বনিম্ন উইথড্র (Points)
 const DAY=86400000;
 const dayKey=()=>new Date(Date.now()+6*36e5).toISOString().slice(0,10); // বাংলাদেশ সময়
 const startOfToday=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>(Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const when=ts=>new Date(ts).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
 const t0=Date.now();
 const DEF_TYPES=[{id:'quick',name:'Quick Video',sec:5,min:10,max:20,limit:5,on:true},{id:'full',name:'Full Video',sec:10,min:20,max:35,limit:3,on:true},{id:'bonus',name:'Bonus Ad',sec:15,min:30,max:50,limit:2,on:true}];
 const defaults={balance:0,adViews:0,pointsPerAd:10,refBonus:20,dailyLimit:10,userName:'User',userId:'#',
  nameEdited:false,referredBy:'',adsByType:{},adTypes:DEF_TYPES,adsToday:0,adsDay:'',checkin:'',withdrawals:[],tickets:[],
  txns:[],
  referrals:[],
  settings:{anim:true,haptic:true,sound:true,ai:true}};
 const load=()=>{let s={};try{s=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
  const d={...defaults,...s,settings:{...defaults.settings,...(s.settings||{})}};
  if(!Array.isArray(d.adTypes)||!d.adTypes.length)d.adTypes=DEF_TYPES;
  if(d.adsDay!==dayKey()){d.adsDay=dayKey();d.adsToday=0;d.adsByType={}}return d};
 let data=load();
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}};
 save();
/* ---------- সার্ভার সংযোগ: পয়েন্ট/উইথড্র/টিকেট সব সার্ভারে, এখানে শুধু দেখানো হয় ---------- */
 const initData=(window.Telegram&&window.Telegram.WebApp&&window.Telegram.WebApp.initData)||'';
 async function api(action,p){
  if(!initData)throw new Error('Telegram-এর ভেতর থেকে অ্যাপ খুলুন');
  const r=await fetch('/api/app',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,action,p})});
  const j=await r.json().catch(()=>({}));if(!r.ok){const er=new Error(j.error||('সার্ভার ত্রুটি '+r.status));if(j.early)er.early=j.early;throw er}return j}
 const applyServer=r=>{const st=r&&r.state;if(!st)return;const {notices:_n,blocked:_b,popup:_p,...keep}=st;data={...data,...keep,settings:data.settings};if(st.minWd){MIN_WD=st.minWd;if(window.BDT_API)window.BDT_API.MIN_WD=MIN_WD}if(st.rate>0){RATE=st.rate;if(window.BDT_API)window.BDT_API.RATE=RATE}save();render();try{refresh()}catch{}handleFlags(st);startInApp(st);lastSt=st;maybePopup()};
 /* ---------- ব্যান / রক্ষণাবেক্ষণ / চ্যানেল জয়েন / নোটিশ পপআপ ---------- */
 (()=>{const el=document.createElement('style');el.textContent=`@keyframes bdtFade{from{opacity:0}to{opacity:1}}
@keyframes bdtPop{0%{opacity:0;transform:translateY(28px) scale(.9)}60%{opacity:1;transform:translateY(-5px) scale(1.02)}100%{opacity:1;transform:none}}
@keyframes bdtOut{to{opacity:0;transform:translateY(14px) scale(.95)}}
@keyframes bdtIcon{0%{transform:scale(0) rotate(-25deg)}70%{transform:scale(1.2) rotate(6deg)}100%{transform:scale(1) rotate(0)}}
@keyframes bdtShine{from{transform:translateX(-130%)}to{transform:translateX(130%)}}
.bdt-ov{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(6,30,16,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:bdtFade .25s ease both}
.bdt-ov.out{animation:bdtFade .2s ease reverse both}
.bdt-card{position:relative;width:100%;max-width:340px;background:#fff;color:#12301d;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.38);text-align:center;animation:bdtPop .55s cubic-bezier(.2,.9,.3,1.2) both}
.bdt-ov.out .bdt-card{animation:bdtOut .2s ease both}
.bdt-ban{display:block;width:100%;max-height:200px;object-fit:cover;cursor:pointer}
.bdt-body{padding:22px 20px 18px}
.bdt-ic{width:60px;height:60px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;font-size:28px;background:linear-gradient(135deg,var(--a1),var(--a2));box-shadow:0 8px 20px rgba(0,0,0,.2);animation:bdtIcon .65s .15s cubic-bezier(.2,.9,.3,1.3) both}
.bdt-ban+.bdt-body .bdt-ic{margin-top:-52px;border:4px solid #fff}
.bdt-card h3{margin:0 0 6px;font-size:19px;font-weight:800;line-height:1.3}
.bdt-card p{margin:0;font-size:14.5px;line-height:1.6;color:#3b5a46;white-space:pre-wrap}
.bdt-btn{position:relative;overflow:hidden;display:block;width:100%;margin-top:14px;padding:13px;border:0;border-radius:14px;font:inherit;font-weight:800;font-size:15px;color:#fff;background:linear-gradient(135deg,var(--a1),var(--a2));box-shadow:0 8px 18px rgba(0,0,0,.2)}
.bdt-btn:active{transform:scale(.97)}
.bdt-btn::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.45) 50%,transparent 65%);animation:bdtShine 2.4s infinite}
.bdt-btn.alt{margin-top:8px;background:#eef6f0;color:#35573f;box-shadow:none}.bdt-btn.alt::after{display:none}
.bdt-x{position:absolute;top:10px;right:10px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(0,0,0,.38);color:#fff;font-size:20px;line-height:30px;z-index:2}
.bdt-dots{display:flex;gap:6px;justify-content:center;margin-top:14px}.bdt-dots i{width:7px;height:7px;border-radius:6px;background:#d3e6d9;transition:.3s}.bdt-dots i.on{width:20px;background:var(--a1)}
@media (prefers-reduced-motion:reduce){.bdt-ov,.bdt-card,.bdt-ic,.bdt-btn::after{animation:none!important}}`;document.head.appendChild(el)})();
 const STY={info:['#13c94d','#0a8f3a','📢'],promo:['#ff9f1c','#ff5e3a','🎉'],warn:['#ffb703','#e85d04','⚠️'],ok:['#13c94d','#0a8f3a','✅'],bad:['#ff5a5f','#c9184a','❌'],ban:['#ff5a5f','#c9184a','⛔'],maint:['#4895ef','#3f37c9','🛠️'],join:['#2aabee','#1c7ed6','📢']};
 const okImg=b=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b||'')?b:'';
 function ovClose(cb){const o=document.getElementById('bdtOv');if(!o){if(cb)cb();return}o.classList.add('out');setTimeout(()=>{o.remove();if(cb)cb()},200)}
 function ov(inner,sty,banner,onBanner,onX){
  const old=document.getElementById('bdtOv');if(old)old.remove();
  const st=STY[sty]||STY.info,o=document.createElement('div');o.id='bdtOv';o.className='bdt-ov';o.style.setProperty('--a1',st[0]);o.style.setProperty('--a2',st[1]);
  o.innerHTML='<div class="bdt-card">'+(onX?'<button class="bdt-x" aria-label="Close">×</button>':'')+(banner?'<img class="bdt-ban" alt="" src="'+banner+'">':'')+'<div class="bdt-body"><div class="bdt-ic">'+st[2]+'</div>'+inner+'</div></div>';
  document.body.appendChild(o);
  if(onX)o.querySelector('.bdt-x').onclick=onX;
  if(banner&&onBanner)o.querySelector('.bdt-ban').onclick=onBanner;
  return o}
 function openLink(l){try{const w=window.Telegram&&window.Telegram.WebApp;if(w&&/^https?:\/\/t\.me\//.test(l)&&w.openTelegramLink)w.openTelegramLink(l);else if(w&&w.openLink)w.openLink(l);else window.open(l,'_blank')}catch{window.open(l,'_blank')}}
 /* Monetag In-app Interstitial: অটো বিজ্ঞাপন (রিওয়ার্ড নেই), সেটিংস অ্যাডমিন থেকে আসে */
 let inAppStarted=false;
 function startInApp(st){
  if(inAppStarted||st.blocked)return;const c=st.inApp;if(!c||!c.on)return;
  if(typeof show_12482736!=='function')return;
  inAppStarted=true;
  try{const r=show_12482736({type:'inApp',inAppSettings:{frequency:c.frequency,capping:c.capping,interval:c.interval,timeout:c.timeout,everyPage:!!c.everyPage}});if(r&&r.catch)r.catch(()=>{})}catch{}}
 let noticeShown=false,popupShown=false,popupOpen=false,lastSt=null;
 function handleFlags(st){
  const b=st.blocked;
  if(b){noticeShown=false;
   const ttl=b.type==='join'?'চ্যানেলে জয়েন করুন':b.type==='ban'?'অ্যাকাউন্ট ব্যান':'রক্ষণাবেক্ষণ চলছে';
   const o=ov('<h3>'+ttl+'</h3><p>'+esc(b.msg||'')+'</p>'+(b.type==='join'?'<button class="bdt-btn" id="ovJoin">চ্যানেলে যান</button><button class="bdt-btn alt" id="ovDone">আমি জয়েন করেছি</button>':''),b.type);
   const j=o.querySelector('#ovJoin');if(j)j.onclick=()=>openLink(b.link);
   const d=o.querySelector('#ovDone');if(d)d.onclick=()=>api('sync').then(applyServer).catch(e=>toast(e.message));
   return}
  if(!noticeShown&&!popupOpen)ovClose();
  const ns=st.notices||[];if(ns.length&&!noticeShown){noticeShown=true;showNotice(ns,0)}
 }
 function maybePopup(){
  const p=lastSt&&lastSt.popup;
  if(!p||popupShown||popupOpen||noticeShown||lastSt.blocked||document.getElementById('bdtOv'))return;
  popupShown=true;popupOpen=true;
  api('popupSeen',{rev:p.rev}).catch(()=>{});
  const link=/^https?:\/\//.test(p.btnLink||'')?p.btnLink:'',done=()=>ovClose(()=>{popupOpen=false}),go=()=>{openLink(link);done()};
  const btns=link&&p.btnText?'<button class="bdt-btn" id="ovGo">'+esc(p.btnText)+'</button><button class="bdt-btn alt" id="ovOk">বন্ধ করুন</button>':'<button class="bdt-btn" id="ovOk">ঠিক আছে</button>';
  const o=ov((p.title?'<h3>'+esc(p.title)+'</h3>':'')+(p.text?'<p>'+esc(p.text)+'</p>':'')+btns,p.style,okImg(p.banner),link?go:null,done);
  o.querySelector('#ovOk').onclick=done;const g=o.querySelector('#ovGo');if(g)g.onclick=go}
 function showNotice(ns,i){
  if(i>=ns.length){ovClose(()=>{noticeShown=false;maybePopup()});
   api('ackNotice',{ids:ns.filter(n=>n.kind==='personal').map(n=>n.id),gts:Math.max(0,...ns.filter(n=>n.kind==='global').map(n=>n.ts))}).catch(()=>{});return}
  const n=ns[i],link=/^https?:\/\//.test(n.btnLink||'')?n.btnLink:'',next=()=>ovClose(()=>showNotice(ns,i+1)),go=()=>{openLink(link);next()};
  const dots=ns.length>1?'<div class="bdt-dots">'+ns.map((_,k)=>'<i class="'+(k===i?'on':'')+'"></i>').join('')+'</div>':'';
  const btns=link&&n.btnText?'<button class="bdt-btn" id="ovGo">'+esc(n.btnText)+'</button><button class="bdt-btn alt" id="ovOk">পরে দেখব</button>':'<button class="bdt-btn" id="ovOk">ঠিক আছে</button>';
  const o=ov((n.title?'<h3>'+esc(n.title)+'</h3>':'')+(n.text?'<p>'+esc(n.text)+'</p>':'')+btns+dots,n.style,okImg(n.banner),link?go:null,next);
  o.querySelector('#ovOk').onclick=next;const g=o.querySelector('#ovGo');if(g)g.onclick=go}
 /* Telegram Mini App সংযোগ (Telegram-এর ভিতরে খুললে নিজে থেকে কাজ করে) */
 const tg=window.Telegram&&window.Telegram.WebApp;
 if(tg){try{tg.ready();tg.expand();if(tg.setHeaderColor)tg.setHeaderColor('#0a8f2f');if(tg.setBackgroundColor)tg.setBackgroundColor('#eafbee');
  const u=tg.initDataUnsafe&&tg.initDataUnsafe.user;
  if(u){data.userId='#'+u.id;if(!data.nameEdited&&u.first_name)data.userName=String(u.first_name).slice(0,20)}
  const sp=tg.initDataUnsafe&&tg.initDataUnsafe.start_param;
  if(sp&&!data.referredBy&&('#'+sp)!==data.userId)data.referredBy=String(sp).slice(0,20);
  save()}catch{}}
 const inviteLink=()=>((data.appLink||('https://t.me/'+BOT)).replace(/[?#].*$/,'').replace(/\/+$/,''))+'?startapp='+encodeURIComponent(data.userId.replace('#',''));
 /* ভাইব্রেশন: Telegram HapticFeedback আগে (iOS/Android WebView-এ কাজ করে), না থাকলে navigator.vibrate */
 const hap=t=>{if(!data.settings.haptic)return;const h=tg&&tg.HapticFeedback;
  if(h){try{t==='ok'?h.notificationOccurred('success'):h.impactOccurred('light');return}catch{}}
  if(navigator.vibrate){try{navigator.vibrate(t==='ok'?[20,40,20]:15)}catch{}}};
 /* সাউন্ড: ফাইল ছাড়াই Web Audio দিয়ে ছোট বিপ (ব্যবহারকারীর ট্যাপের পর চালু হয়) */
 let ac=null;
 const sfx=t=>{if(!data.settings.sound)return;
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
   const seq=t==='ok'?[[660,0],[880,.09],[1175,.18]]:[[520,0]],now=ac.currentTime;
   seq.forEach(([f,o])=>{const os=ac.createOscillator(),g=ac.createGain();os.type='sine';os.frequency.value=f;
    g.gain.setValueAtTime(.0001,now+o);g.gain.exponentialRampToValueAtTime(.12,now+o+.01);g.gain.exponentialRampToValueAtTime(.0001,now+o+.12);
    os.connect(g);g.connect(ac.destination);os.start(now+o);os.stop(now+o+.14)})}catch{}};
 const vib=()=>{hap();sfx()};
 const vibOk=()=>{hap('ok');sfx('ok')};

 /* ---------- helpers ---------- */
 const totalEarned=()=>data.txns.filter(x=>x.a>0).reduce((s,x)=>s+x.a,0);
 const earnedSince=ts=>data.txns.filter(x=>x.a>0&&x.ts>=ts).reduce((s,x)=>s+x.a,0);
 const withdrawn=()=>data.withdrawals.filter(w=>w.status!=='Rejected').reduce((s,w)=>s+w.amount,0);
 const level=()=>{const v=data.adViews;
  return v<10?{n:'Bronze',next:10,c:'#c97b3a'}:v<50?{n:'Silver',next:50,c:'#8c9aa6'}:v<150?{n:'Gold',next:150,c:'#e0a800'}:{n:'Diamond',next:null,c:'#2f9be8'}};
 const addTx=(t,a,n)=>{data.balance=+(data.balance+a).toFixed(2);data.txns.unshift({t,a,n,ts:Date.now()});data.txns=data.txns.slice(0,100);save();render()};
 const ico=id=>`<svg class="ic"><use href="#${id}"/></svg>`;
 const TXI={ad:'n-ads',ref:'i-people',bonus:'i-gift',withdraw:'i-withdraw',refund:'i-withdraw'};

 /* ---------- header / home render ---------- */
 let shown=0;
 const countUp=to=>{const s=performance.now(),from=shown,dur=900;const step=n=>{const p=Math.min(1,(n-s)/dur),e=1-Math.pow(1-p,3);shown=from+(to-from)*e;$('balance').textContent=fmt(shown);if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
 const ago=ts=>{const m=Math.max(0,Math.floor((Date.now()-ts)/60000));return m<1?'just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+' hr ago':Math.floor(m/1440)+' day ago'};
 const renderRecent=()=>{const l=$('recentList');if(!l)return;const t=(data.txns||[]).slice(0,3);l.innerHTML=t.length?t.map(x=>'<div class="rc-r"><span class="rc-i '+(x.a<0?'neg':'')+'"><svg class="ic"><use href="#'+(x.a<0?'i-withdraw':'i-play')+'"/></svg></span><div class="grow"><b>'+(x.a<0?'':'You earned ')+esc(String(Math.abs(x.a)))+' Points</b><small>'+esc(x.n||'')+'</small></div><em>'+ago(x.ts)+'</em></div>').join(''):'<p class="rc-e">এখনও কোনো কার্যক্রম নেই</p>'};
 const render=()=>{countUp(Number(data.balance)||0);$('userName').textContent=data.userName;$('userId').textContent='UID: '+data.userId;$('headBal').textContent=fmt(data.balance);{const on=(data.slotTypes&&data.slotTypes.length?data.slotTypes:data.adTypes).filter(a=>a.on);if(on.length){document.querySelector('.w2t small').textContent='Watch ads till the end and earn '+Math.min(...on.map(a=>a.min))+'-'+Math.max(...on.map(a=>a.max))+' Points'}}renderRecent();{const s=$('inviteSub');if(s)s.textContent='Get '+(data.refBonus||0)+' Points bonus per referral'}document.body.classList.toggle('no-anim',!data.settings.anim)};
 render();
 window.addEventListener('storage',e=>{if(e.key===KEY){data=load();render();refresh()}});

 let toastTimer;
 const toast=msg=>{const t=$('toast');t.textContent=msg;t.hidden=false;t.style.animation='none';void t.offsetWidth;t.style.animation='';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3200)};
 const copy=async(text,ok)=>{try{await navigator.clipboard.writeText(text);toast(ok||'Copied!')}catch{toast('Copy করা যায়নি — লিংকটি সিলেক্ট করে কপি করুন')}};

 let copyTimer;
 $('copyInvite').addEventListener('click',async()=>{const sub=$('inviteBtnT');
  try{await navigator.clipboard.writeText(inviteLink());sub.textContent='Link Copied!'}catch{sub.textContent='Copy unavailable'}
  clearTimeout(copyTimer);copyTimer=setTimeout(()=>sub.textContent='Share Link',2000)});
 $('watchAds').addEventListener('click',()=>go('slots'));
 $('copyUid').addEventListener('click',e=>{e.stopPropagation();vib();copy(data.userId,'UID copied!')});

 /* ---------- views ---------- */
 const typeLeft=a=>a.limit>0?Math.max(0,a.limit-((data.adsByType||{})[a.id]||0)):Infinity;
 const empty=(ic,t,s)=>`<div class="empty">${ico(ic)}<b>${t}</b><small>${s}</small></div>`;
 const statBox=(l,v)=>`<div class="stat2"><small>${l}</small><b>${v}</b></div>`;

 function vAds(){
  const left=Math.max(0,data.dailyLimit-data.adsToday),pct=data.dailyLimit?Math.min(100,data.adsToday/data.dailyLimit*100):100;
  const ci=data.checkin===dayKey(),types=data.adTypes.filter(a=>a.on),tones=['g','b','y'];
  return `
  <div class="sec hero2"><div><small>Today's Progress</small><b>${data.adsToday}<em> / ${data.dailyLimit} Ads</em></b></div>
   <div class="ring2" style="--p:${pct}"><span>${left}<small>left</small></span></div></div>
  <div class="sec row-card"><span class="ico y">${ico('i-gift')}</span><div class="grow"><b>Daily Check-in</b><small>প্রতিদিন একবার ৫ Points ফ্রি</small></div>
   <button class="btn sm" data-act="checkin" ${ci?'disabled':''}>${ci?'Claimed ✓':'Claim +5'}</button></div>
  <h4 class="h4">Choose an Ad</h4>
  ${types.length?types.map((a,i)=>{const tl=typeLeft(a),ok=left>0&&tl>0,used=(data.adsByType||{})[a.id]||0;
   return `<div class="sec row-card ad-row"><span class="ico ${tones[i%3]}">${ico(a.sec>=15?'i-gift':'n-ads')}</span>
   <div class="grow"><b>${esc(a.name)}</b><small>${a.sec} sec · Earn ${a.min}-${a.max} Points${a.limit>0?` · ${used}/${a.limit} today`:''}</small></div>
   <button class="btn sm" data-act="startAd" data-ad="${esc(a.id)}" ${ok?'':'disabled'}>${ok?'Watch':(left>0?'Done':'Limit')}</button></div>`}).join(''):empty('n-ads','এখন কোনো বিজ্ঞাপন নেই','পরে আবার চেক করুন')}
  ${left?'':'<p class="note warn">আজকের বিজ্ঞাপন সীমা শেষ। আগামীকাল আবার চেষ্টা করুন।</p>'}
  <p class="note">ডেমো মোড: এখানে আসল Ad Network যুক্ত নেই, তাই বিজ্ঞাপনটি নমুনা। Points শুধু এই ব্রাউজারে জমা হয়।</p>`}

 const SLOT_SVG=`<svg viewBox="0 0 400 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
<linearGradient id="vgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37a9ee"/><stop offset=".55" stop-color="#bfe8fb"/><stop offset="1" stop-color="#eaf9d9"/></linearGradient>
<radialGradient id="vgSun"><stop offset="0" stop-color="#fffbd0"/><stop offset=".45" stop-color="#ffe46b" stop-opacity=".75"/><stop offset="1" stop-color="#ffe46b" stop-opacity="0"/></radialGradient>
<radialGradient id="vgCan" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7bdc62"/><stop offset="1" stop-color="#1c8a2c"/></radialGradient>
<linearGradient id="vgRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ec5240"/><stop offset="1" stop-color="#b02a22"/></linearGradient>
<linearGradient id="vgField" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd24e"/><stop offset="1" stop-color="#4fa832"/></linearGradient>
<pattern id="vgRice" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M3 12L5 3M8 12V1M13 12L11 3" stroke="#2f7d1f" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".55"/></pattern></defs>
<rect width="400" height="310" fill="url(#vgSky)"/>
<circle cx="338" cy="62" r="78" fill="url(#vgSun)"/><circle cx="338" cy="62" r="26" fill="#ffe35a"/><circle cx="338" cy="62" r="19" fill="#fff4a8"/>
<g class="cl" fill="#fff" opacity=".96"><ellipse cx="74" cy="56" rx="38" ry="11"/><circle cx="60" cy="47" r="13"/><circle cx="86" cy="45" r="15"/><circle cx="104" cy="54" r="10"/></g>
<g class="cl c2" fill="#fff" opacity=".9"><ellipse cx="236" cy="34" rx="28" ry="8"/><circle cx="226" cy="28" r="9"/><circle cx="246" cy="27" r="11"/></g>
<path d="M126 72q6-6 12 0q6-6 12 0M156 86q5-5 10 0q5-5 10 0" stroke="#34554a" stroke-width="1.600" fill="none" stroke-linecap="round"/>
<path d="M0 150Q70 112 150 140T290 130T400 142V230H0z" fill="#a9de8c"/><path d="M0 166Q60 138 120 158T250 150T400 160V230H0z" fill="#6cc152"/>
<rect y="188" width="400" height="122" fill="url(#vgField)"/><rect y="188" width="400" height="122" fill="url(#vgRice)"/>
<path d="M200 188L132 310M200 188L268 310" stroke="#d9b36a" stroke-width="16" opacity=".5" fill="none"/>
<g stroke="#a8692f" stroke-linecap="round"><path d="M92 176H152M92 186H152M248 176H300M248 186H300" stroke-width="3"/><path d="M98 168V192M112 168V192M126 168V192M140 168V192M254 168V192M268 168V192M282 168V192M296 168V192" stroke-width="4"/></g>
<g><rect x="296" y="160" width="40" height="30" fill="#f1dca9" stroke="#b88d4a"/><polygon points="288,162 316,136 344,162" fill="url(#vgRoof)"/><rect x="310" y="172" width="12" height="18" fill="#7a4a21"/></g>
<g><rect x="150" y="132" width="100" height="58" fill="#fffaf0" stroke="#d8c9a8" stroke-width="1.500"/><polygon points="136,138 200,84 264,138 256,144 144,144" fill="url(#vgRoof)"/><path d="M150 128L200 92L250 128M168 118L200 94M232 118L200 94" stroke="#8d231c" stroke-width="1.600" fill="none" opacity=".7"/><polygon points="136,138 264,138 258,146 142,146" fill="#8d231c"/><rect x="226" y="94" width="14" height="24" fill="#a8492b"/><rect x="224" y="90" width="18" height="6" fill="#7a2f1b"/>
<rect x="190" y="152" width="20" height="38" rx="2" fill="#7a4a21"/><circle cx="206" cy="172" r="1.800" fill="#ffd24a"/><g fill="#8fd3f4" stroke="#7a4a21" stroke-width="2"><rect x="160" y="152" width="22" height="18"/><rect x="218" y="152" width="22" height="18" /></g><path d="M171 152V170M160 161H182M229 152V170M218 161H240" stroke="#7a4a21" stroke-width="1.200"/><rect x="184" y="188" width="32" height="5" fill="#cfc2a4"/></g>
<g class="sw"><rect x="40" y="112" width="12" height="82" rx="4" fill="#7a4a21"/><circle cx="46" cy="84" r="36" fill="url(#vgCan)"/><circle cx="22" cy="104" r="24" fill="url(#vgCan)"/><circle cx="72" cy="102" r="26" fill="url(#vgCan)"/><circle cx="38" cy="70" r="11" fill="#fff" opacity=".16"/></g>
<g class="sw"><rect x="362" y="130" width="9" height="60" rx="3" fill="#7a4a21"/><circle cx="366" cy="110" r="26" fill="url(#vgCan)"/><circle cx="386" cy="124" r="18" fill="url(#vgCan)"/><circle cx="346" cy="124" r="17" fill="url(#vgCan)"/></g>
<g fill="#2f9e44"><circle cx="136" cy="190" r="12"/><circle cx="150" cy="194" r="10"/><circle cx="262" cy="192" r="12"/><circle cx="276" cy="196" r="9"/></g>
</svg>`;
 const MEGA=`<svg class="mega" viewBox="0 0 48 48" aria-hidden="true"><path d="M7 19h9l21-11v32L16 29H7z" fill="#17a84a"/><rect x="12" y="29" width="8" height="12" rx="3" fill="#0a7a2a"/><path d="M41 17c4 3 4 11 0 14" stroke="#17a84a" stroke-width="3.200" fill="none" stroke-linecap="round"/></svg>`;
 function vSlots(){
  const dl=data.slotLimit!=null?data.slotLimit:0,used=data.slotToday||0,left=Math.max(0,dl-used),pct=dl?Math.min(100,used/dl*100):0;
  const on=data.slotsEnabled!==false,types=(data.slotTypes||[]).filter(a=>a.on);
  const groups=types.map(a=>{const done=(data.slotByType||{})[a.id]||0,total=a.limit>0?a.limit:10;return {a,done:Math.min(done,total),total}});
  const totalSlots=groups.reduce((s,g)=>s+g.total,0);
  const cards=groups.map(({a,done,total})=>{let t='';
   const pages=Math.ceil(total/SLPG),pg=slotPg[a.id]!=null?Math.max(0,Math.min(slotPg[a.id],pages-1)):Math.min(pages-1,Math.floor(done/SLPG)),from=pg*SLPG,to=Math.min(total,from+SLPG);
   for(let k=from;k<to;k++){const st=k<done?'done':(k===done&&left>0&&on?'open':'lock');
    t+=`<button class="slot ${st}" ${st==='open'?`data-act="startAd" data-kind="slot" data-ad="${esc(a.id)}"`:'disabled'}><span class="sn">${k+1}</span><span class="sic">${st==='done'?'✓':st==='open'?'▶':'🔒'}</span><b>${st==='done'?'Done':st==='open'?'Watch':'Locked'}</b></button>`}
   const nav=pages>1?`<div class="sl-nav"><button type="button" class="chip" data-act="slpg" data-ad="${esc(a.id)}" data-v="${pg-1}" ${pg<=0?'disabled':''}>‹ আগের</button><span>ঘর ${from+1}–${to} / ${total}</span><button type="button" class="chip" data-act="slpg" data-ad="${esc(a.id)}" data-v="${pg+1}" ${pg>=pages-1?'disabled':''}>পরের ›</button></div>`:'';
   return `<div class="sl-card"><div class="sl-head">${MEGA}<div class="grow"><b>${esc(a.name)}</b></div><span class="sl-cnt">${done}/${total}</span></div><div class="sl-grid">${t}</div>${nav}</div>`}).join('');
  return `<div class="slot-page"><div class="slot-bg">${SLOT_SVG}</div><div class="slot-title"><span>🏆 আজকের বিজ্ঞাপন স্লট</span></div>
   <div class="sl-top"><div class="sl-tl"><small>Today's Slot Progress</small><b>${used}<em> / ${dl} Ads</em></b><div class="sl-bar"><i style="width:${pct}%"></i></div><small class="sl-pc">${Math.round(pct)}% Completed · মোট ঘর ${totalSlots}</small></div>
    <div class="sl-ringw"><div class="ring2" style="--p:${pct}"><span>${left}<small>left</small></span></div><svg class="sl-coins" aria-hidden="true"><use href="#i-coins"/></svg></div></div></div>
   ${cards||empty('n-ads','এখন কোনো বিজ্ঞাপন নেই','পরে আবার চেক করুন')}
   ${!on?'<p class="sl-note warn">বিজ্ঞাপন এখন বন্ধ আছে।</p>':left?'':'<p class="sl-note warn">আজকের বিজ্ঞাপন সীমা শেষ। আগামীকাল আবার আসুন।</p>'}
   <p class="sl-note">সবুজ ঘরে ট্যাপ করে বিজ্ঞাপন দেখুন। একটি শেষ হলে পরের ঘর খুলবে।</p>`}

 function vBalance(){
  const f=txFilter;let list=data.txns.filter(x=>f==='all'||(f==='in'?x.a>0:x.a<0));
  return `
  <div class="sec bal-hero"><small>Available Balance</small><b>${fmt(data.balance)} <em>Points</em></b><span>≈ ৳${fmt(data.balance*RATE)}</span>
   <div class="btn-row"><button class="btn sm" data-go="withdraw">Withdraw</button><button class="btn sm light" data-go="ads">Watch Ads</button></div></div>
  <div class="stat-grid">${statBox('Today',fmt(earnedSince(startOfToday())))}${statBox('Total Earned',fmt(totalEarned()))}${statBox('Withdrawn',fmt(withdrawn()))}</div>
  <h4 class="h4">Transactions</h4>
  <div class="tabs">${[['all','All'],['in','Earned'],['out','Withdraw']].map(([k,l])=>`<button class="tab ${f===k?'on':''}" data-act="txf" data-v="${k}">${l}</button>`).join('')}</div>
  <div class="list">${list.length?list.map(x=>`<div class="tx"><span class="ico ${x.a>0?'g':'r'}">${ico(TXI[x.t]||'i-coins')}</span>
   <div class="grow"><b>${esc(x.n)}</b><small>${when(x.ts)}</small></div><strong class="${x.a>0?'pos':'neg'}">${x.a>0?'+':''}${fmt(x.a)}</strong></div>`).join(''):empty('i-coins','কোনো লেনদেন নেই','বিজ্ঞাপন দেখলে এখানে হিসাব দেখা যাবে')}</div>`}

 function vReferral(){
  const bonus=data.referrals.reduce((s,r)=>s+r.earned,0);
  return `
  <div class="sec ref-hero"><span class="ico y big">${ico('i-people')}</span><b>Invite &amp; Earn</b>
   <small>প্রতি সফল রেফারে ${data.refBonus} Points + বন্ধুর আয়ে বোনাস</small>
   <div class="code"><span>Your Link</span><code id="refLink">${esc(inviteLink())}</code></div>
   <div class="btn-row"><button class="btn sm" data-act="copyLink">Copy Link</button><button class="btn sm light" data-act="shareLink">Share</button></div></div>
  <div class="stat-grid">${statBox('Friends',data.referrals.length)}${statBox('Bonus Earned',fmt(bonus))}${statBox('Per Referral',data.refBonus+(data.refPercent?' + '+data.refPercent+'%':''))}</div>
  <h4 class="h4">How it works</h4>
  <div class="sec steps"><div><i>1</i><span>লিংক কপি করে বন্ধুকে পাঠান</span></div><div><i>2</i><span>বন্ধু লিংক দিয়ে অ্যাপে জয়েন করবে</span></div><div><i>3</i><span>বন্ধু ${data.refMinAds||0}টি বিজ্ঞাপন দেখলে আপনি Referral Bonus পাবেন</span></div></div>
  <h4 class="h4">Your Friends</h4>
  <div class="list">${data.referrals.length?data.referrals.map(r=>`<div class="tx"><span class="avatar-s">${esc(r.name[0])}</span><div class="grow"><b>${esc(r.name)}</b><small>${esc(r.uid)} · ${when(r.ts)}${r.paid?'':` · ${r.ads||0}/${data.refMinAds||0} বিজ্ঞাপন`}</small></div><strong class="pos">+${fmt(r.earned)}</strong></div>`).join(''):empty('i-people','এখনো কেউ জয়েন করেনি','লিংক শেয়ার করে বন্ধুদের আমন্ত্রণ জানান')}</div>`}

 function vWithdraw(){
  const M=['bKash','Nagad','Rocket'],can=data.balance>=MIN_WD;
  return `
  <div class="sec bal-hero sm"><small>Available</small><b>${fmt(data.balance)} <em>Points</em></b><span>Min withdraw: ${MIN_WD} Points · ≈ ৳${fmt(MIN_WD*RATE)}</span></div>
  <div class="sec">
   <label class="lbl">Payment Method</label>
   <div class="tabs">${M.map(m=>`<button class="tab ${wdMethod===m?'on':''}" data-act="method" data-v="${m}">${m}</button>`).join('')}</div>
   <label class="lbl" for="wdNum">${wdMethod} Number</label>
   <input id="wdNum" class="inp" inputmode="numeric" maxlength="11" placeholder="01XXXXXXXXX" value="${esc(wdNumVal)}">
   <label class="lbl" for="wdAmt">Amount (Points)</label>
   <input id="wdAmt" class="inp" inputmode="decimal" placeholder="${MIN_WD}" value="${esc(wdAmtVal)}">
   <div class="chips"><button class="chip" data-act="amt" data-v="100">100</button><button class="chip" data-act="amt" data-v="200">200</button><button class="chip" data-act="amt" data-v="500">500</button><button class="chip" data-act="amt" data-v="${data.balance}">All</button></div>
   <p class="note" id="wdPrev">≈ ৳0.00</p>
   <p class="note warn" id="wdErr" hidden></p>
   <button class="btn full" data-act="submitWd" ${can?'':'disabled'}>${can?'Request Withdraw':'Balance too low'}</button>
  </div>
  ${data.wdNotice?`<div class="sec notice-box"><b>📢 নোটিশ</b><p>${esc(data.wdNotice)}</p></div>`:''}
  <h4 class="h4">Withdraw History</h4>
  <div class="list">${data.withdrawals.length?data.withdrawals.map(w=>`<div class="tx"><span class="ico b">${ico('i-withdraw')}</span><div class="grow"><b>${esc(w.method)} · ${esc(w.num)}</b><small>${when(w.ts)}${w.status==='Rejected'?' · Points ফেরত গেছে':''}</small></div><div class="rt"><strong class="neg">-${fmt(w.amount)}</strong><span class="badge ${w.status==='Pending'?'pend':w.status==='Rejected'?'rej':'ok'}">${esc(w.status)}</span></div></div>`).join(''):empty('i-withdraw','কোনো অনুরোধ নেই','প্রথম withdraw request করলে এখানে দেখা যাবে')}</div>`}

 function vLeader(){
  const d=lbData[lbTab],med=['🥇','🥈','🥉'];
  const tabs=`<div class="tabs">${[['day','Today'],['week','Weekly'],['all','All Time']].map(([x,l])=>`<button class="tab ${lbTab===x?'on':''}" data-act="lb" data-v="${x}">${l}</button>`).join('')}</div>`;
  if(!d)return tabs+'<p class="note">লোড হচ্ছে…</p>';
  const me=d.me||{p:0,rank:0};
  return `${tabs}
  <div class="sec rank-me"><small>Your Rank</small><b>${me.rank?'#'+me.rank:'—'}</b><span>${fmt(me.p)} Points earned</span></div>
  <div class="list">${d.rows.length?d.rows.map((r,i)=>`<div class="tx ${r.me?'me':''}"><span class="rk">${i<3?med[i]:i+1}</span><div class="grow"><b>${esc(r.n)}${r.me?' <em>(You)</em>':''}</b></div><strong>${fmt(r.p)}</strong></div>`).join(''):empty('i-trophy','এখনো কেউ আয় করেনি','বিজ্ঞাপন দেখে প্রথম হয়ে যান!')}</div>
  <p class="note">র‍্যাঙ্কিং সব ইউজারের আসল আয় থেকে আসে। Today প্রতিদিন আর Weekly প্রতি সোমবার নতুন করে শুরু হয়।</p>`}
 function loadLb(){api('leaderboard',{period:lbTab}).then(r=>{lbData[r.period]=r;if(current==='leaderboard')refresh()}).catch(e=>toast(e.message))}
 setInterval(()=>{if(current==='leaderboard'&&!document.hidden)loadLb()},30000);

 function vSettings(){
  const tg=(k,t,s)=>`<div class="set"><div class="grow"><b>${t}</b><small>${s}</small></div><button class="tg ${data.settings[k]?'on':''}" role="switch" aria-checked="${!!data.settings[k]}" data-act="toggle" data-k="${k}" aria-label="${t}"><i></i></button></div>`;
  return `
  <div class="sec">${tg('anim','Animations','অ্যানিমেশন চালু/বন্ধ')}${tg('haptic','Vibration','বাটনে ট্যাপ করলে হালকা ভাইব্রেশন')}${tg('sound','Sound','বাটন ও রিওয়ার্ডে শব্দ')}${tg('ai','AI Assistant','ভাসমান সহায়ক রোবট দেখান')}</div>
  <div class="sec"><div class="set"><div class="grow"><b>Account</b><small>${esc(data.userName)} · ${esc(data.userId)}</small></div><button class="btn sm light" data-act="copyUid">Copy UID</button></div>
   <div class="set"><div class="grow"><b>App Version</b><small>BDT EARNING v1.0 (Demo)</small></div></div></div>
  <div class="sec"><div class="set"><div class="grow"><b>Reset Demo Data</b><small>ব্যালেন্স, লেনদেন ও সেটিংস প্রথম অবস্থায় ফিরবে</small></div>
   <button class="btn sm danger" data-act="reset">${resetArmed?'Tap again to confirm':'Reset'}</button></div></div>
  <p class="note">অ্যাকাউন্ট সেটিংস (ভাষা, নোটিফিকেশন, সিকিউরিটি) Firebase Authentication যুক্ত হলে সক্রিয় হবে।</p>`}

 function vSupport(){
  const faq=[['কীভাবে Points পাব?','Ads পেজে গিয়ে বিজ্ঞাপন সম্পূর্ণ দেখলে Points জমা হয়। প্রতিদিনের একটি সীমা আছে।'],
   ['কীভাবে Withdraw করব?',`ন্যূনতম ${MIN_WD} Points হলে Withdraw পেজ থেকে মেথড ও নম্বর দিয়ে অনুরোধ করতে হবে (ডেমোতে বাস্তব পেমেন্ট নেই)।`],
   ['Referral Bonus কীভাবে কাজ করে?','আপনার লিংকে বন্ধু জয়েন করলে আপনি Referral Bonus পাবেন।'],
   ['Points কেন বাড়ছে না?','দৈনিক সীমা শেষ হলে আগামীকাল পর্যন্ত অপেক্ষা করুন। বিজ্ঞাপন শেষ হওয়ার আগে বন্ধ করলে Points মেলে না।']];
  return `
  <div class="sec row-card"><span class="ico g big">${ico('i-headset')}</span><div class="grow"><b>Need help?</b><small>সাপোর্ট টিম সাধারণত ২৪ ঘণ্টার মধ্যে উত্তর দেয়</small></div></div>
  <div class="sec"><div class="set"><div class="grow"><b>Telegram Support</b><small>@your_support_bot <i>(placeholder)</i></small></div><button class="btn sm light" data-act="copySup">Copy</button></div></div>
  <h4 class="h4">FAQ</h4>
  <div class="sec faq">${faq.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
  <h4 class="h4">Send a Message</h4>
  <div class="sec"><label class="lbl" for="tkSub">Subject</label><input id="tkSub" class="inp" maxlength="60" placeholder="সংক্ষেপে সমস্যা লিখুন">
   <label class="lbl" for="tkMsg">Message</label><textarea id="tkMsg" class="inp" rows="3" maxlength="400" placeholder="বিস্তারিত লিখুন"></textarea>
   <p class="note warn" id="tkErr" hidden></p><button class="btn full" data-act="ticket">Submit</button></div>
  ${data.tickets.length?`<h4 class="h4">Your Tickets</h4><div class="list">${data.tickets.map(t=>`<div class="tx"><span class="ico b">${ico('i-headset')}</span><div class="grow"><b>${esc(t.s)}</b><small>${esc(t.id)} · ${when(t.ts)}</small></div><span class="badge ${t.st==='Resolved'?'ok':'pend'}">${esc(t.st||'Open')}</span></div>`).join('')}</div><p class="note">ডেমো: টিকেট শুধু এই ব্রাউজারে সেভ হয়।</p>`:''}`}

 function vTerms(){
  const items=[['ডেমো সংস্করণ','এই অ্যাপ বর্তমানে পরীক্ষামূলক। Points ও ব্যালেন্সের কোনো বাস্তব অর্থমূল্য নেই।'],
   ['এক ব্যবহারকারী, এক অ্যাকাউন্ট','একাধিক অ্যাকাউন্ট, বট, স্ক্রিপ্ট বা ভুয়া ট্রাফিক ব্যবহার করলে অ্যাকাউন্ট বন্ধ হতে পারে।'],
   ['বিজ্ঞাপন','রিওয়ার্ড পেতে বিজ্ঞাপন সম্পূর্ণ দেখতে হবে। নিজে নিজে বিজ্ঞাপনে ক্লিক করানো বা অন্যকে দিয়ে করানো নিষিদ্ধ।'],
   ['Withdraw','অনুরোধ যাচাইয়ের পর অনুমোদিত হয়। ভুল তথ্য বা নিয়ম ভঙ্গ হলে অনুরোধ বাতিল হতে পারে।'],
   ['আপনার তথ্য','নাম ও UID শুধু অ্যাপ চালাতে ব্যবহার হয়। বিস্তারিত গোপনীয়তা নীতি Firebase যুক্ত করার সময় চূড়ান্ত করা হবে।'],
   ['পরিবর্তন','নিয়ম ও রিওয়ার্ড প্রয়োজনে বদলানো হতে পারে।']];
  return `<div class="sec faq">${items.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
  <p class="note">এটি একটি সাধারণ টেমপ্লেট। লাইভ করার আগে আপনার প্রকৃত নিয়ম লিখে নিন।</p>`}

 function vProfile(){
  const lv=level(),prog=lv.next?Math.min(100,data.adViews/lv.next*100):100;
  return `
  <div class="sec prof-hero"><div class="avatar big-av">${document.querySelector('.avatar').innerHTML}</div>
   <b>${esc(data.userName)}</b><small>UID: ${esc(data.userId)}</small>${data.referredBy?`<small>Invited by #${esc(data.referredBy)}</small>`:''}
   <span class="lvl" style="--c:${lv.c}">${ico('i-crown')} ${lv.n}</span>
   <div class="lvbar"><i style="width:${prog}%"></i></div><small>${lv.next?`${data.adViews} / ${lv.next} ads to next level`:'Max level reached'}</small></div>
  <div class="stat-grid">${statBox('Balance',fmt(data.balance))}${statBox('Ads Watched',data.adViews)}${statBox('Friends',data.referrals.length)}</div>
  <div class="sec"><label class="lbl" for="nameInp">Display Name</label><div class="inline"><input id="nameInp" class="inp" maxlength="20" value="${esc(data.userName)}"><button class="btn sm" data-act="saveName">Save</button></div></div>
  <div class="sec menu">${[['balance','i-wallet','My Balance'],['withdraw','i-withdraw','Withdraw'],['leaderboard','i-trophy','Leaderboard'],['settings','i-gear','Settings'],['referral','i-people','Invite Friends'],['support','i-headset','Support'],['terms','i-doc','Terms & Privacy']].map(([p,i,l])=>`<button class="mrow" data-go="${p}"><span class="ico">${ico(i)}</span><b>${l}</b><em>›</em></button>`).join('')}</div>`}

 /* ---------- navigation (URL hash দিয়ে, তাই ব্যাক বাটন কাজ করে) ---------- */
 const panel=$('pagePanel'),title=$('pageTitle'),content=$('pageContent'),shell=document.querySelector('.app-shell');
 const homeParts=['.app-bar','.hero-banner','.pb-card','.watch2','.quick-grid','.invite-card','.recent','.secure'];
 const setHome=show=>homeParts.forEach(s=>document.querySelector(s).hidden=!show);
 const setActive=p=>document.querySelectorAll('.bottom-nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===p));
 const names={ads:'Watch Ads',balance:'My Balance',referral:'Referral',withdraw:'Withdraw',leaderboard:'Leaderboard',settings:'Settings',support:'Support',profile:'Profile',terms:'Terms & Privacy',slots:'Ad Slots'};
 const views={ads:vAds,balance:vBalance,referral:vReferral,withdraw:vWithdraw,leaderboard:vLeader,settings:vSettings,support:vSupport,profile:vProfile,terms:vTerms,slots:vSlots};
 const SLPG=30;let slotPg={};
 let current=null,txFilter='all',lbTab='all',lbData={},wdMethod='bKash',wdNumVal='',wdAmtVal='',resetArmed=false;
 const tgBack=tg&&tg.BackButton;
 function show(page,keep){
  if(!views[page])return;current=page;
  title.textContent=names[page];content.innerHTML=views[page]();
  if(!keep){content.classList.remove('enter');void content.offsetWidth;content.classList.add('enter');window.scrollTo({top:0})}
  panel.hidden=false;setHome(false);setActive(page==='slots'?'ads':page);shell.classList.add('inner');
  if(page==='withdraw')updWd();
  if(page==='leaderboard'&&!keep)loadLb();
  if(tgBack){try{tgBack.show()}catch{}}
 }
 function showHome(){current=null;panel.hidden=true;setHome(true);setActive('home');shell.classList.remove('inner');window.scrollTo({top:0});if(tgBack){try{tgBack.hide()}catch{}}}
 const HP='app-';
 function route(){const h=location.hash.replace('#','');const n=h.startsWith(HP)?h.slice(HP.length):'';if(views[n])show(n);else showHome()}
 function go(page){const h='#'+HP+page;if(location.hash===h||(page==='home'&&!location.hash)){route()}else{location.hash=h}}
 window.addEventListener('hashchange',route);
 const refresh=()=>{if(current&&!panel.hidden){const y=window.scrollY;show(current,true);window.scrollTo({top:y})}};
 document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{vib();go(b.dataset.page)}));
 $('backHome').addEventListener('click',()=>{vib();go('home')});
 if(tgBack){try{tgBack.onClick(()=>go('home'))}catch{}}

 /* ---------- withdraw helpers ---------- */
 function updWd(){const a=parseFloat($('wdAmt').value)||0;$('wdPrev').textContent='≈ ৳'+fmt(a*RATE)}
 function wdError(m){const e=$('wdErr');e.textContent=m;e.hidden=!m}

 /* ---------- ad flow ---------- */
 const modal=$('adModal'),claimBtn=$('adClaim');
 let adTimer=null,adReward=0,adType=null;
 const CIRC=2*Math.PI*19;$('ringF').style.strokeDasharray=CIRC;
 function stopAd(){clearInterval(adTimer);adTimer=null;modal.hidden=true}
 let adBusy=false;
 /* Monetag-এর সার্ভার-যাচাই (postback) আসা পর্যন্ত কয়েকবার জিজ্ঞেস করা হয় */
 function directAfterAd(){
  try{const d=data.direct;if(!d||!/^https?:\/\//.test(d.url||''))return;
   const k='bdt_dl',day=dayKey();let s={};try{s=JSON.parse(localStorage.getItem(k)||'{}')}catch{}
   if(s.day!==day)s={day,n:0,o:0};s.n++;
   if(s.n%(d.every||1)===0&&(!d.perDay||s.o<d.perDay)){s.o++;setTimeout(()=>openLink(d.url),1200)}
   localStorage.setItem(k,JSON.stringify(s))}catch{}}
 async function claimAd(adId,ymid,kind){
  for(let i=0;i<10;i++){const r=await api('reward',{adId,ymid,kind});if(!r.pending)return r;await new Promise(z=>setTimeout(z,2000))}
  throw new Error('বিজ্ঞাপন যাচাই হয়নি, কিছুক্ষণ পরে আবার চেষ্টা করুন')}
 function earlyPopup(n){const o=ov('<h3>বিজ্ঞাপন সম্পূর্ণ দেখেননি</h3><p>আপনার আরও '+n+' সেকেন্ড বাকি ছিল।\nআমার অ্যাপ থেকে কোনো পয়েন্ট দেওয়া হবে না।</p><button class="bdt-btn" id="ovOk">ঠিক আছে</button>','bad');o.querySelector('#ovOk').onclick=()=>ovClose()}
 function startAd(id,kind){
  const sl=kind==='slot';data=load();const a=(sl?(data.slotTypes||[]):data.adTypes).find(x=>x.id===id&&x.on);if(!a)return;
  if(sl){if((data.slotToday||0)>=(data.slotLimit||0)){toast('আজকের স্লট বিজ্ঞাপন সীমা শেষ');return}
   if(a.limit>0&&((data.slotByType||{})[a.id]||0)>=a.limit){toast('এই স্লটের আজকের সীমা শেষ');return}}
  else{if(data.adsToday>=data.dailyLimit){toast('আজকের বিজ্ঞাপন সীমা শেষ');return}
  if(typeLeft(a)<=0){toast('এই বিজ্ঞাপনের আজকের সীমা শেষ');return}}
  if(adBusy)return;
  if(sl?data.slotsEnabled===false:data.adsEnabled===false){toast('বিজ্ঞাপন এখন বন্ধ আছে');return}
  if(typeof show_12482736!=='function'){toast('বিজ্ঞাপন লোড হয়নি, একটু পরে চেষ্টা করুন');return}
  adBusy=true;toast('বিজ্ঞাপন লোড হচ্ছে… পয়েন্ট পেতে অন্তত '+a.sec+' সেকেন্ড লাগবে');
  let ymid='';
  api('adStart',{adId:a.id,kind:sl?'slot':'ad'}).then(r=>{ymid=r.ymid;return show_12482736({ymid})})
   .then(()=>{toast('যাচাই হচ্ছে…');return claimAd(a.id,ymid,sl?'slot':'ad')})
   .then(r=>{slotPg={};applyServer(r);vibOk();toast('+'+r.reward+' Points যোগ হয়েছে 🎉');directAfterAd()})
   .catch(e=>{if(e&&e.early)earlyPopup(e.early);else toast(e&&e.message?e.message:'বিজ্ঞাপন পাওয়া যায়নি, পরে চেষ্টা করুন')})
   .finally(()=>{adBusy=false});
 }

 /* ---------- actions ---------- */
 const doCheckin=()=>{data=load();if(data.checkin===dayKey())return false;api('checkin').then(r=>{applyServer(r);vibOk();toast('+5 Points ডেইলি বোনাস!')}).catch(e=>toast(e.message));return true};
 document.addEventListener('click',async e=>{
  const ge=e.target.closest('[data-go]');if(ge&&content.contains(ge)){vib();go(ge.dataset.go);return}
  const el=e.target.closest('[data-act]');if(!el||!content.contains(el))return;
  const act=el.dataset.act,v=el.dataset.v;
  if(act==='startAd'){vib();startAd(el.dataset.ad,el.dataset.kind)}
  else if(act==='slpg'){slotPg[el.dataset.ad]=Math.max(0,parseInt(v,10)||0);refresh()}
  else if(act==='checkin'){doCheckin()}
  else if(act==='txf'){txFilter=v;refresh()}
  else if(act==='lb'){lbTab=v;refresh();loadLb()}
  else if(act==='copyLink'){copy(inviteLink(),'Referral link copied!')}
  else if(act==='shareLink'){try{if(navigator.share){await navigator.share({title:'BDT EARNING',text:'Join BDT EARNING and earn points!',url:inviteLink()});return}}catch{return}copy(inviteLink(),'Share সাপোর্ট নেই — লিংক কপি হয়েছে')}
  else if(act==='method'){wdNumVal=$('wdNum').value;wdAmtVal=$('wdAmt').value;wdMethod=v;refresh()}
  else if(act==='amt'){$('wdAmt').value=String(Math.floor(parseFloat(v)*100)/100);updWd();wdError('')}
  else if(act==='submitWd'){
   data=load();const num=$('wdNum').value.trim(),amt=Math.floor((parseFloat($('wdAmt').value)||0)*100)/100;
   wdNumVal=num;wdAmtVal=$('wdAmt').value;
   if(!/^01[3-9]\d{8}$/.test(num))return wdError('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01XXXXXXXXX)');
   if(amt<MIN_WD)return wdError('সর্বনিম্ন '+MIN_WD+' Points withdraw করা যাবে');
   if(amt>data.balance)return wdError('আপনার ব্যালেন্স যথেষ্ট নয়');
   try{applyServer(await api('withdraw',{method:wdMethod,num,amount:amt}));wdNumVal='';wdAmtVal='';vib();toast('Withdraw request জমা হয়েছে ✓')}catch(e){wdError(e.message)}}
  else if(act==='toggle'){data=load();data.settings[el.dataset.k]=!data.settings[el.dataset.k];save();render();refresh()}
  else if(act==='copyUid'){copy(data.userId,'UID copied!')}
  else if(act==='copySup'){const l=data.supportLink;if(l)openLink(l);else toast('সাপোর্ট লিংক এখনো সেট করা হয়নি')}
  else if(act==='reset'){
   if(!resetArmed){resetArmed=true;refresh();setTimeout(()=>{resetArmed=false;refresh()},3500);return}
   try{localStorage.removeItem(KEY)}catch{}resetArmed=false;data=load();save();shown=0;render();toast('Demo data reset হয়েছে');refresh()}
  else if(act==='saveName'){const n=$('nameInp').value.trim().slice(0,20);if(!n){toast('নাম খালি রাখা যাবে না');return}try{applyServer(await api('rename',{name:n}));toast('নাম আপডেট হয়েছে')}catch(e){toast(e.message)}}
  else if(act==='ticket'){
   const s=$('tkSub').value.trim(),m=$('tkMsg').value.trim(),er=$('tkErr');
   if(s.length<3||m.length<5){er.textContent='বিষয় ও বার্তা পূরণ করুন';er.hidden=false;return}
   try{applyServer(await api('ticket',{s,m}));toast('বার্তা জমা হয়েছে ✓')}catch(e){er.textContent=e.message;er.hidden=false}}
 });
 content.addEventListener('input',e=>{if(e.target.id==='wdAmt'){updWd();wdError('')}});

 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)$('adCancel').click()});

 /* ripple */
 document.addEventListener('pointerdown',e=>{const t=e.target.closest('.quick,.invite-card,.watch-card,.bottom-nav button,.btn');if(!t)return;const r=t.getBoundingClientRect(),d=document.createElement('span');d.className='ripple';d.style.left=(e.clientX-r.left)+'px';d.style.top=(e.clientY-r.top)+'px';t.appendChild(d);setTimeout(()=>d.remove(),650)});
 if(location.hash)route();
 api('sync').then(applyServer).catch(e=>toast(e.message));
 /* অ্যাডমিন ব্যালেন্স কাটলে/যোগ করলে অ্যাপে নিজে থেকে আপডেট: প্রতি ২০ সেকেন্ডে হালকা চেক, বদলালে পুরো সিঙ্ক */
 let lastBlk=false,polling=false;
 async function pollBal(){
  if(polling||adBusy||document.hidden||!initData)return;polling=true;
  try{const r=await api('balance'),blk=!!(r.banned||r.maint);
   if(Math.abs((+r.bal||0)-(Number(data.balance)||0))>0.001||blk!==lastBlk){applyServer(await api('sync'));lastBlk=blk}}
  catch{}finally{polling=false}}
 setInterval(pollBal,20000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollBal()});
 /* AI সহায়ক (ai.js) এই API ব্যবহার করে */
 window.BDT_API={fresh:()=>(data=load()),go,toast,copy,fmt,RATE,MIN_WD,level,inviteLink,earnedSince,totalEarned,startOfToday,typeLeft,dayKey,doCheckin,
  prefillWithdraw:p=>{wdAmtVal=String(p)},current:()=>current,modalOpen:()=>!$('adModal').hidden,withdrawn};
 window.BDT_DEMO={getData:()=>({...data}),save};
})();
