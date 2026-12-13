/* BDT EARNING — AI সহায়ক
 * ভাসমান রোবট (নিজে ঘোরে, চোখ পিটপিট করে, চোখ দিয়ে আঙুল/মাউস অনুসরণ করে, টিপস দেয়) +
 * "Get Help AI" চ্যাট + ট্যুর + মজার কুইজ গেম।
 * এখন এটি অফলাইন নিয়ম-ভিত্তিক (সার্ভার ছাড়াই চলে)। আসল LLM চাইলে নিচে AI_ENDPOINT-এ আপনার
 * সার্ভার/Cloud Function-এর URL দিন। API key কখনো এই ফাইলে রাখবেন না।
 */
(() => {
 const A=window.BDT_API;if(!A)return;
 const AI_ENDPOINT='';   // যেমন: https://us-central1-YOURPROJECT.cloudfunctions.net/askAi  (POST {message,context} → {reply})
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const BN='০১২৩৪৫৬৭৮৯';
 const bn=n=>String(n).replace(/\d/g,d=>BN[d]);
 const toEn=s=>String(s).replace(/[০-৯]/g,d=>BN.indexOf(d));
 const rand=n=>Math.floor(Math.random()*n);
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
 const shell=document.querySelector('.app-shell');
 const reduce=()=>document.body.classList.contains('no-anim')||matchMedia('(prefers-reduced-motion: reduce)').matches;

 /* ================= মাসকট ================= */
 const FACE=`<svg viewBox="0 0 64 64" aria-hidden="true">
  <defs><linearGradient id="botg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fd070"/><stop offset="1" stop-color="#0d7d35"/></linearGradient></defs>
  <ellipse class="shd" cx="32" cy="61" rx="16" ry="2.6" fill="#0a3d1b" opacity=".25"/>
  <rect x="1.500" y="31" width="7" height="13" rx="3.500" fill="#0b6b2c"/><rect x="55.500" y="31" width="7" height="13" rx="3.500" fill="#0b6b2c"/>
  <rect x="6" y="14" width="52" height="43" rx="19" fill="url(#botg)" stroke="#075b28" stroke-width="2.500"/>
  <path d="M12 26C13 11 23 4 33 4s19 7 20 22z" fill="#e8312f" stroke="#a31515" stroke-width="2"/>
  <rect x="31" y="21" width="28" height="6.500" rx="3.200" fill="#ff5a4f" stroke="#a31515" stroke-width="2"/>
  <path d="M19 12c3-3 7-4 10-4" stroke="#ff9a92" stroke-width="2.500" fill="none" stroke-linecap="round"/>
  <g class="eyes"><circle cx="22" cy="38" r="8.500" fill="#fff"/><circle cx="42" cy="38" r="8.500" fill="#fff"/>
   <g class="pup"><circle cx="22" cy="39" r="4.400" fill="#111"/><circle cx="42" cy="39" r="4.400" fill="#111"/><circle cx="23.600" cy="37.200" r="1.500" fill="#fff"/><circle cx="43.600" cy="37.200" r="1.500" fill="#fff"/></g></g>
  <path class="mouth" d="M22 49q10 8 20 0" stroke="#052e14" stroke-width="3.500" fill="none" stroke-linecap="round"/>
 </svg>`;
 const CHATIC=`<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#12a84d"/><path d="M8 11a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-5l-5 4v-4a4 4 0 0 1-2-3.500z" fill="#fff"/><path d="M16 10l1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1z" fill="#12a84d"/></svg>`;

 const bot=document.createElement('div');bot.className='aibot away';
 bot.innerHTML=`<div class="aibub" id="aiBub" hidden></div><button class="aibody" id="aiBtn" type="button" aria-label="AI সহায়ক খুলুন">${FACE}</button>`;
 document.body.appendChild(bot);
 const btn=$('aiBtn'),bub=$('aiBub'),pup=btn.querySelector('.pup');
 const SIZE=62;let side='r',py=Math.round(innerHeight*.55),peek=false,drag=false,chatOpen=false,tourOn=false;

 const bounds=()=>{const r=shell.getBoundingClientRect();return {l:Math.max(0,r.left),r:Math.min(innerWidth,r.right)}};
 const clampY=y=>Math.max(100,Math.min(y,innerHeight-96-SIZE));
 function place(s,y,pk){side=s;py=clampY(y);peek=!!pk;const b=bounds();
  const x=s==='r'?b.r-SIZE+(pk?SIZE*.5:6):b.l-(pk?SIZE*.5:6);
  bot.style.transform=`translate(${x}px,${py}px)`;bot.dataset.side=s;bot.classList.toggle('peek',peek)}
 place('r',py,false);

 function walkTo(s,y,pk){bot.classList.add('walking');place(s,y,pk);clearTimeout(walkTo.t);walkTo.t=setTimeout(()=>bot.classList.remove('walking'),1500)}
 const canMove=()=>!drag&&!chatOpen&&!tourOn&&!document.hidden&&!A.modalOpen()&&!reduce()&&A.fresh().settings.ai!==false;
 function wander(){
  if(canMove()){const r=Math.random();
   if(r<.18){act('wave')}
   else if(r<.3){act('hop')}
   else{const s=Math.random()<.55?'r':'l';walkTo(s,60+Math.random()*innerHeight,Math.random()<.3)}}
  setTimeout(wander,5500+Math.random()*6500)}
 setTimeout(wander,4000);
 function act(cls){btn.classList.remove('wave','hop');void btn.offsetWidth;btn.classList.add(cls);setTimeout(()=>btn.classList.remove(cls),1300)}
 addEventListener('resize',()=>place(side,py,peek));

 /* চোখ আঙুল/মাউস অনুসরণ করে */
 function look(x,y){const r=btn.getBoundingClientRect(),dx=x-(r.left+r.width/2),dy=y-(r.top+r.height/2),d=Math.hypot(dx,dy)||1,k=Math.min(1,d/160)*3;
  pup.style.transform=`translate(${(dx/d*k).toFixed(2)}px,${(dy/d*k*.8).toFixed(2)}px)`}
 addEventListener('pointermove',e=>look(e.clientX,e.clientY),{passive:true});
 addEventListener('pointerdown',e=>look(e.clientX,e.clientY),{passive:true});

 /* টেনে সরানো + ট্যাপে চ্যাট */
 let sx=0,sy=0,moved=false;
 btn.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;moved=false;btn.setPointerCapture(e.pointerId);bot.classList.add('dragging')});
 btn.addEventListener('pointermove',e=>{if(!btn.hasPointerCapture(e.pointerId))return;
  if(!moved&&Math.hypot(e.clientX-sx,e.clientY-sy)>7){moved=true;drag=true;hideBub()}
  if(moved){bot.style.transform=`translate(${Math.max(0,Math.min(innerWidth-SIZE,e.clientX-SIZE/2))}px,${Math.max(80,Math.min(innerHeight-SIZE-90,e.clientY-SIZE/2))}px)`}});
 btn.addEventListener('pointerup',e=>{bot.classList.remove('dragging');
  if(moved){const mid=(bounds().l+bounds().r)/2;drag=false;place(e.clientX<mid?'l':'r',e.clientY-SIZE/2,false);setTimeout(()=>act('hop'),400)}
  else openChat()});
 btn.addEventListener('pointercancel',()=>{drag=false;bot.classList.remove('dragging')});

 /* স্পিচ বাবল / টিপস */
 let bubT;
 function say(text,ms=5200){if(chatOpen||tourOn)return;bub.textContent=text;bub.hidden=false;bub.className='aibub '+(side==='r'?'toleft':'toright');bub.classList.remove('in');void bub.offsetWidth;bub.classList.add('in');act('wave');clearTimeout(bubT);bubT=setTimeout(hideBub,ms)}
 function hideBub(){bub.hidden=true}
 bub.addEventListener('click',openChat);
 function tipLoop(){
  if(canMove()){const d=A.fresh(),left=Math.max(0,d.dailyLimit-d.adsToday),tips=[];
   if(d.checkin!==A.dayKey())tips.push('আজকের ডেইলি চেক-ইন +5 নিন! 🎁');
   if(left>0)tips.push(`আজ আর ${bn(left)} টি বিজ্ঞাপন বাকি আছে 📺`);
   if(d.balance>=A.MIN_WD)tips.push('Withdraw করার মতো Points হয়ে গেছে 💸');
   tips.push('কিছু জানতে চাইলে আমাকে ট্যাপ করুন 👋','আমি ট্যুর দেখাতে পারি — আমাকে বলুন "ট্যুর" 🎯','একটা কুইজ খেলবেন? 🎮');
   say(tips[rand(tips.length)])}
  setTimeout(tipLoop,22000+Math.random()*12000)}
 setTimeout(()=>{if(canMove())say('হাই! আমি আপনার সহায়ক 👋')},2500);
 setTimeout(tipLoop,16000);

 /* কখন লুকাবে */
 setInterval(()=>{const off=chatOpen||tourOn||A.modalOpen()||A.fresh().settings.ai===false;bot.classList.toggle('away',off);if(off)hideBub()},400);

 /* ================= চ্যাট ================= */
 const chat=document.createElement('div');chat.className='aichat';chat.hidden=true;
 chat.innerHTML=`<div class="ai-sheet" role="dialog" aria-modal="true" aria-label="Get Help AI">
  <div class="ai-head"><span class="ai-av">${CHATIC}</span><div class="grow"><b>Get Help AI</b><small>● BDT EARNING সহায়ক · অনলাইন</small></div><button class="ai-x" id="aiX" aria-label="বন্ধ করুন" type="button">✕</button></div>
  <div class="ai-msgs" id="aiMsgs" aria-live="polite"></div>
  <div class="ai-chips" id="aiChips"></div>
  <form class="ai-form" id="aiForm" autocomplete="off"><input id="aiInput" class="ai-input" maxlength="140" placeholder="যেমন: ৩০০ টাকা উইথড্র করব" aria-label="বার্তা লিখুন"><button class="ai-send" type="submit" aria-label="পাঠান"><svg viewBox="0 0 24 24"><path d="M3 11.500L21 3l-6 18-3.500-7.500z" fill="#fff"/></svg></button></form>
 </div>`;
 document.body.appendChild(chat);
 const msgs=$('aiMsgs'),input=$('aiInput');
 const CHIPS=[['💰 ব্যালেন্স','ব্যালেন্স'],['💸 উইথড্র','উইথড্র'],['📋 কাজ','কাজ'],['📌 নিয়ম','নিয়ম'],['👥 রেফার','রেফার'],['🎯 ট্যুর','ট্যুর'],['🎮 গেম','গেম']];
 $('aiChips').innerHTML=CHIPS.map(([l,t])=>`<button type="button" class="ai-chip" data-t="${t}">${l}</button>`).join('');
 $('aiChips').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)send(b.dataset.t)});

 let greeted=false;
 function openChat(){if(chatOpen)return;chatOpen=true;hideBub();chat.hidden=false;
  if(!greeted){greeted=true;const n=esc(A.fresh().userName);botSay(`আসসালামু আলাইকুম ${n}! 👋<br>আমি BDT EARNING AI। ব্যালেন্স, উইথড্র, কাজ, কোনটা কোথায় আছে — জিজ্ঞেস করুন। চাইলে হাত ধরে ট্যুর দেখাব বা গেমও খেলতে পারেন।`,[],0)}
  setTimeout(()=>input.focus({preventScroll:true}),300)}
 function closeChat(){chatOpen=false;chat.hidden=true;quiz=null;act('hop')}
 $('aiX').addEventListener('click',closeChat);
 chat.addEventListener('click',e=>{if(e.target===chat)closeChat()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(chatOpen)closeChat();else if(tourOn)endTour()}});

 const scrollDown=()=>{msgs.scrollTo({top:msgs.scrollHeight,behavior:reduce()?'auto':'smooth'})};
 function addMsg(who,html,actions){
  const row=document.createElement('div');row.className='ai-row '+who;
  row.innerHTML=(who==='bot'?`<span class="ai-av sm">${CHATIC}</span>`:'')+`<div class="ai-bub">${html}</div>`;
  if(actions&&actions.length){const w=document.createElement('div');w.className='ai-acts';
   actions.forEach(a=>{const b=document.createElement('button');b.type='button';b.className='ai-act '+(a.cls||'');b.textContent=a.l;b.addEventListener('click',()=>{if(a.once){w.querySelectorAll('button').forEach(x=>x.disabled=true)}a.fn(b,w)});w.appendChild(b)});
   row.querySelector('.ai-bub').appendChild(w)}
  msgs.appendChild(row);scrollDown();return row}
 function typing(){const r=document.createElement('div');r.className='ai-row bot';r.innerHTML=`<span class="ai-av sm">${CHATIC}</span><div class="ai-bub typing"><i></i><i></i><i></i></div>`;msgs.appendChild(r);scrollDown();return r}
 function botSay(html,actions,delay=650){
  if(!delay){return addMsg('bot',html,actions)}
  const t=typing();return new Promise(res=>setTimeout(()=>{t.remove();res(addMsg('bot',html,actions))},delay+Math.random()*350))}

 const goPage=p=>()=>{closeChat();A.go(p)};
 const act_go=(l,p,cls)=>({l,fn:goPage(p),cls});

 /* ================= বুদ্ধি (নিয়ম-ভিত্তিক) ================= */
 function potential(){const d=A.fresh();let left=Math.max(0,d.dailyLimit-d.adsToday),pts=0,cnt=0;
  d.adTypes.filter(a=>a.on).sort((x,y)=>y.max-x.max).forEach(a=>{const n=Math.min(left,A.typeLeft(a));if(n>0){pts+=n*a.max;cnt+=n;left-=n}});
  return {pts,cnt,left:Math.max(0,d.dailyLimit-d.adsToday)}}
 const N=n=>A.fmt(n);
 const taka=pts=>N(pts*A.RATE);

 async function answer(raw){
  const d=A.fresh(),t=toEn(raw.toLowerCase()).trim();
  if(AI_ENDPOINT){try{const r=await fetch(AI_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:raw,context:{balance:d.balance,adsToday:d.adsToday,dailyLimit:d.dailyLimit}})});
   if(r.ok){const j=await r.json();if(j&&j.reply)return {html:esc(j.reply)}}}catch{}}
  const has=re=>re.test(t);

  if(has(/(^|\s)(hi|hello|hey)(\s|$)|সালাম|হ্যালো|হাই|আসসালামু/)){
   return {html:`ওয়া আলাইকুমুস সালাম ${esc(d.userName)}! 😊 আজ কীভাবে সাহায্য করব?`}}
  if(has(/উইথড্র|withdraw|তুল(ব|তে|বো)|ক্যাশ|cash.?out|টাকা (নিব|নেব|নিতে)/)){
   const m=t.match(/(\d+(?:\.\d+)?)\s*(টাকা|tk|taka|৳|পয়েন্ট|points?|pts?)?/);
   if(m){const v=parseFloat(m[1]),isPts=/পয়েন্ট|point|pts?/.test(m[2]||''),pts=isPts?v:v/A.RATE,tk=pts*A.RATE;
    const head=isPts?`${N(v)} Points ≈ ৳${N(tk)}`:`৳${N(v)} = ${N(pts)} Points${m[2]?'':' (টাকা ধরে নিলাম)'}`;
    if(pts<A.MIN_WD)return {html:`${head}।<br>সর্বনিম্ন Withdraw <b>${A.MIN_WD} Points</b> (≈৳${taka(A.MIN_WD)})। এর কম অনুরোধ করা যাবে না।`,actions:[act_go('Withdraw পেজ','withdraw')]};
    if(pts<=d.balance)return {html:`${head}।<br>আপনার ব্যালেন্স <b>${N(d.balance)} Points</b> — অনুরোধ করতে পারবেন ✅<br><small>(ডেমোতে বাস্তব পেমেন্ট হয় না)</small>`,
     actions:[{l:'এই পরিমাণ দিয়ে Withdraw করুন',cls:'pri',fn:()=>{A.prefillWithdraw(Math.floor(pts*100)/100);closeChat();A.go('withdraw')}}]};
    const need=pts-d.balance,p=potential();
    return {html:`${head}।<br>আপনার ব্যালেন্স ${N(d.balance)} Points, আরও <b>${N(need)} Points</b> লাগবে।<br>${p.cnt?`আজ আর ${bn(p.cnt)} টি বিজ্ঞাপন দেখে সর্বোচ্চ ~${N(p.pts)} Points পেতে পারেন।`:'আজকের বিজ্ঞাপন সীমা শেষ, আগামীকাল আবার আয় করুন।'}`,
     actions:p.cnt?[act_go('বিজ্ঞাপন দেখি','ads','pri')]:[]}}
   const ok=d.balance>=A.MIN_WD;
   return {html:`Withdraw করতে সর্বনিম্ন <b>${A.MIN_WD} Points</b> (≈৳${taka(A.MIN_WD)}) লাগে। মেথড: bKash, Nagad, Rocket।<br>আপনার ব্যালেন্স: <b>${N(d.balance)} Points</b> — ${ok?'এখনই অনুরোধ করতে পারবেন ✅':'এখনো যথেষ্ট নয়'}।<br><small>অনুরোধ অ্যাডমিন অনুমোদনের পর সম্পন্ন হয়।</small>`,actions:[act_go('Withdraw পেজে যান','withdraw','pri')]}}
  if(has(/ব্যালেন্স|balance|কত পয়েন্ট|পয়েন্ট কত|কত টাকা|জমা/)){
   return {html:`আপনার ব্যালেন্স: <b>${N(d.balance)} Points</b> ≈ ৳${taka(d.balance)} <small>(ডেমো রেট)</small><br>আজ আয়: ${N(A.earnedSince(A.startOfToday()))} · মোট আয়: ${N(A.totalEarned())} · Withdraw: ${N(A.withdrawn())}`,actions:[act_go('My Balance দেখুন','balance','pri')]}}
  if(has(/চেক.?ইন|check.?in|ডেইলি|daily|বোনাস/)){
   const done=d.checkin===A.dayKey();
   return done?{html:'আজকের ডেইলি চেক-ইন নেওয়া হয়ে গেছে ✅ আগামীকাল আবার আসুন!'}:{html:'আজকের ডেইলি চেক-ইন এখনো নেননি। এক ট্যাপে <b>+5 Points</b> ফ্রি! 🎁',actions:[{l:'চেক-ইন নিন +5',cls:'pri',once:true,fn:b=>{A.doCheckin();b.textContent='নেওয়া হয়েছে ✓';botSay('+5 Points যোগ হয়েছে 🎉',[],300);act('hop')}}]}}
  if(has(/রেফার|refer|invite|ইনভাইট|বন্ধু|friend/)){
   return {html:`বন্ধুকে ইনভাইট করলে প্রতি সফল রেফারে <b>${d.refBonus} Points</b> + বন্ধুর আয়ে বোনাস পাবেন।<br>আপনার লিংক:<br><code>${esc(A.inviteLink())}</code>`,actions:[{l:'লিংক কপি',cls:'pri',fn:()=>A.copy(A.inviteLink(),'Referral link copied!')},act_go('Referral পেজ','referral')]}}
  if(has(/সাপোর্ট|support|সমস্যা|problem|help|সাহায্য|কাজ করছে না|issue|অভিযোগ/)){return {html:'সমস্যা হলে Support পেজে FAQ দেখুন, না মিললে মেসেজ ফর্মে জানান — টিম সাধারণত ২৪ ঘণ্টার মধ্যে উত্তর দেয়।',actions:[act_go('Support','support','pri')]}}
  if(has(/কাজ|বিজ্ঞাপন|বিজ্ঞাপণ|\bads?\b|আয়|income|earn|ইনকাম|টাকা কামা|পয়েন্ট (পাব|পেতে)/)){
   const p=potential(),ci=d.checkin===A.dayKey(),types=d.adTypes.filter(a=>a.on).map(a=>`• ${esc(a.name)} — ${a.sec} সেকেন্ড, ${a.min}-${a.max} Points`).join('<br>');
   return {html:`আজ আপনার <b>${bn(p.left)} টি</b> বিজ্ঞাপন বাকি (সীমা ${bn(d.dailyLimit)})।<br>${types}${p.cnt?`<br>সবগুলো দেখলে সর্বোচ্চ ~<b>${N(p.pts)} Points</b> পেতে পারেন।`:''}${ci?'':'<br>আর ডেইলি চেক-ইন (+5) এখনো বাকি!'}`,actions:[act_go('Ads পেজে যান','ads','pri')]}}
  if(has(/নিয়ম|rule|terms|শর্ত|policy|প্রাইভেসি|privacy/)){
   return {html:`মূল নিয়মগুলো:<br>• এক ব্যবহারকারী = এক অ্যাকাউন্ট<br>• বট/স্ক্রিপ্ট/ভুয়া ট্রাফিক নিষিদ্ধ<br>• বিজ্ঞাপন সম্পূর্ণ দেখলেই Points মেলে<br>• Withdraw যাচাইয়ের পর অনুমোদিত হয়<br>• ডেমোতে Points-এর বাস্তব মূল্য নেই`,actions:[act_go('পুরো Terms পড়ুন','terms')]}}
  if(has(/লেভেল|level|প্রোফাইল|profile/)){
   const lv=A.level();return {html:`আপনার লেভেল: <b>${lv.n}</b> · দেখা বিজ্ঞাপন: ${bn(d.adViews)}${lv.next?` (পরের লেভেলে যেতে ${bn(lv.next-d.adViews)} টি বাকি)`:' — সর্বোচ্চ লেভেল! 🏆'}`,actions:[act_go('Profile','profile','pri')]}}
  if(has(/লিডার|র[্‍]?যাঙ্ক|রাঙ্ক|rank|leader/)){return {html:'Leaderboard-এ Today, Weekly আর All Time র‍্যাঙ্ক দেখা যায়। বেশি আয় করলে র‍্যাঙ্ক বাড়বে 🏆',actions:[act_go('Leaderboard','leaderboard','pri')]}}
  if(has(/ট্যুর|tour|শেখাও|দেখাও|guide|গাইড|ঘুরিয়ে/)){return {html:'চলুন, হোম স্ক্রিনটা একটু ঘুরে দেখাই! 🎯',actions:[{l:'ট্যুর শুরু করুন',cls:'pri',once:true,fn:()=>{closeChat();setTimeout(startTour,250)}}]}}
  if(has(/গেম|game|খেল|play|কুইজ|quiz/)){return {html:'ঠিক আছে, ৫টা সহজ অঙ্কের কুইজ খেলি! 🎮 <small>(শুধু মজার জন্য, Points যোগ হবে না)</small>',actions:[{l:'শুরু করুন',cls:'pri',once:true,fn:startQuiz}]}}
  if(has(/ধন্যবাদ|thanks?|thank you|শুক্রিয়া|থ্যাংক/)){return {html:'আপনাকেও ধন্যবাদ! 💚 আর কিছু জানতে চাইলে বলুন।'}}
  if(has(/কে তুমি|তুমি কে|কে তুই|who are you|তোমার নাম|নাম কি|নাম কী/)){return {html:'আমি BDT EARNING-এর AI সহায়ক রোবট 🤖 ব্যালেন্স, Withdraw, বিজ্ঞাপন, রেফার — সব বিষয়ে সাহায্য করি, ট্যুর দেখাই, আর কুইজও খেলি।'}}
  return {html:'ঠিক বুঝতে পারিনি 😅 নিচের অপশন থেকে বেছে নিন, অথবা লিখুন যেমন: "৩০০ টাকা উইথড্র করব", "আজ কয়টা বিজ্ঞাপন বাকি?"'}
 }

 let busy=false;
 async function send(text){text=(text||'').trim();if(!text||busy)return;busy=true;input.value='';addMsg('me',esc(text));
  const t=typing();
  try{const r=await answer(text);await new Promise(s=>setTimeout(s,420+Math.random()*420));t.remove();addMsg('bot',r.html,r.actions);act('hop')}
  catch{t.remove();addMsg('bot','দুঃখিত, কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।')}
  busy=false}
 $('aiForm').addEventListener('submit',e=>{e.preventDefault();send(input.value)});

 /* ================= কুইজ গেম ================= */
 let quiz=null;
 function mkQ(){const op=['+','−','×'][rand(3)];let a=2+rand(18),b=2+rand(18);if(op==='×'){a=2+rand(9);b=2+rand(9)}if(op==='−'&&b>a)[a,b]=[b,a];
  const ans=op==='+'?a+b:op==='−'?a-b:a*b,set=new Set([ans]);while(set.size<4){const v=ans+(1+rand(9))*(rand(2)?1:-1);if(v>=0)set.add(v)}
  return {q:`${bn(a)} ${op} ${bn(b)} = ?`,ans,opts:shuffle([...set])}}
 function startQuiz(){quiz={i:0,score:0};nextQ()}
 function nextQ(){
  if(quiz.i>=5){const s=quiz.score;const msg=s===5?'অসাধারণ! পারফেক্ট স্কোর 🏆':s>=3?'দারুণ খেলেছেন! 🎉':'ভালো চেষ্টা! আবার খেলে দেখুন 💪';
   botSay(`কুইজ শেষ! আপনার স্কোর <b>${bn(s)}/৫</b> — ${msg}`,[{l:'আবার খেলুন',cls:'pri',once:true,fn:startQuiz}],400);quiz=null;if(s>=3)act('wave');return}
  const q=mkQ();quiz.i++;
  botSay(`প্রশ্ন ${bn(quiz.i)}/৫<br><b class="qbig">${q.q}</b>`,q.opts.map(o=>({l:bn(o),cls:'opt',fn:(b,w)=>{
   w.querySelectorAll('button').forEach(x=>x.disabled=true);
   const right=o===q.ans;b.classList.add(right?'right':'wrong');
   if(!right)[...w.children].find(x=>x.textContent===bn(q.ans))?.classList.add('right');
   if(right){quiz.score++;act('hop')}
   setTimeout(()=>{botSay(right?'সঠিক! ✅':`ভুল ❌ সঠিক উত্তর ${bn(q.ans)}`,[],250);setTimeout(nextQ,700)},250)}})),350)}

 /* ================= ট্যুর ================= */
 const STEPS=[
  ['.balance-card','এখানে আপনার ব্যালেন্স দেখা যায়। বিজ্ঞাপন দেখে আয় করলে এটা বাড়বে 💰'],
  ['#watchAds','এই বড় বাটনে চাপ দিয়ে বিজ্ঞাপন দেখুন আর Points আয় করুন ▶️'],
  ['.quick-grid','ব্যালেন্স, রেফার, Withdraw, লিডারবোর্ড, সেটিংস আর সাপোর্ট — সব এই কার্ডে 🧭'],
  ['.invite-card','বন্ধুদের ইনভাইট করুন, প্রতিটি সফল রেফারে বোনাস পাবেন 🎁'],
  ['.bottom-nav','নিচের মেনু দিয়ে Home, Ads, Referral আর Profile-এ যান 📱']];
 const tour=document.createElement('div');tour.className='tour';tour.hidden=true;
 tour.innerHTML=`<div class="tour-spot" id="tSpot"></div><div class="tour-tip" id="tTip"><div class="tour-face">${FACE}</div><div class="tour-body"><p id="tTxt"></p><div class="tour-btns"><button type="button" class="ai-act" id="tSkip">বাদ দিন</button><span id="tCnt"></span><button type="button" class="ai-act pri" id="tNext">পরের ধাপ</button></div></div></div>`;
 document.body.appendChild(tour);
 let ti=0;
 function startTour(){A.go('home');tourOn=true;ti=0;tour.hidden=false;hideBub();setTimeout(stepTour,350)}
 function stepTour(){
  if(ti>=STEPS.length)return endTour(true);
  const [sel,txt]=STEPS[ti],el=document.querySelector(sel);if(!el||el.hidden){ti++;return stepTour()}
  if(!el.closest('.bottom-nav')&&sel!=='.bottom-nav')el.scrollIntoView({block:'center',behavior:reduce()?'auto':'smooth'});
  setTimeout(()=>{const r=el.getBoundingClientRect(),sp=$('tSpot'),pad=8;
   sp.style.cssText=`left:${r.left-pad}px;top:${r.top-pad}px;width:${r.width+pad*2}px;height:${r.height+pad*2}px`;
   $('tTxt').textContent=txt;$('tCnt').textContent=bn(ti+1)+'/'+bn(STEPS.length);$('tNext').textContent=ti===STEPS.length-1?'শেষ করুন':'পরের ধাপ';
   const tip=$('tTip'),below=r.bottom+pad+190<innerHeight;
   tip.style.top=below?(r.bottom+pad+14)+'px':'auto';tip.style.bottom=below?'auto':(innerHeight-r.top+pad+14)+'px';
   tip.classList.remove('in');void tip.offsetWidth;tip.classList.add('in')},reduce()?0:380)}
 function endTour(done){tourOn=false;tour.hidden=true;if(done){setTimeout(()=>say('ট্যুর শেষ! আর কিছু জানতে চাইলে আমাকে ট্যাপ করুন 😊',4500),400);act('hop')}}
 $('tNext').addEventListener('click',()=>{ti++;stepTour()});
 $('tSkip').addEventListener('click',()=>endTour(false));
 addEventListener('resize',()=>{if(tourOn)stepTour()});
})();
