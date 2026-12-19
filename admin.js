(() => {
 const $=id=>document.getElementById(id);
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>(Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const when=ts=>ts?new Date(ts).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'';
 const say=(id,m)=>{$(id).textContent=m};
 let RATE=0.1;
 const tg=window.Telegram&&window.Telegram.WebApp;if(tg){tg.ready();tg.expand()}
 const initData=(tg&&tg.initData)||'';
 const ask=m=>new Promise(r=>{if(tg&&tg.showConfirm)tg.showConfirm(m,r);else r(confirm(m))});
 async function api(action,p){
  const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,action,p})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j}
 const run=(fn,msgId)=>Promise.resolve().then(fn).catch(e=>{if(msgId)say(msgId,'ত্রুটি: '+e.message);else alert(e.message)});
 let wdFilter='Pending',curUid='',typeNames={};
 function renderTypes(list){
  $('typeList').innerHTML=list.map(t=>typeCard(t)).join('');
 }
 function typeCard(t){return `<div class="tcard ${t.on?'':'off'}" data-id="${esc(t.id)}">
   <div class="trow top"><input class="inp tname" data-f="name" maxlength="24" value="${esc(t.name)}" aria-label="Ad name">
    <label class="chk"><input type="checkbox" data-f="on" ${t.on?'checked':''}> On</label>
    <button class="btn sm danger" data-del="${esc(t.id)}" type="button" aria-label="Delete">✕</button></div>
   <div class="tgrid">
    <label>Seconds<input class="inp" data-f="sec" type="number" min="3" max="60" value="${t.sec}"></label>
    <label>Min Points<input class="inp" data-f="min" type="number" min="0" value="${t.min}"></label>
    <label>Max Points<input class="inp" data-f="max" type="number" min="0" value="${t.max}"></label>
    <label>Per-day limit<input class="inp" data-f="limit" type="number" min="0" value="${t.limit}"></label>
   </div></div>`}
 function readTypes(){return [...$('typeList').querySelectorAll('.tcard')].map(c=>{const f=k=>c.querySelector('[data-f='+k+']');
   const min=Math.max(0,Math.floor(+f('min').value||0)),max=Math.max(min,Math.floor(+f('max').value||0));
   return {id:c.dataset.id,name:(f('name').value.trim()||'Ad').slice(0,24),sec:Math.min(60,Math.max(3,Math.floor(+f('sec').value||5))),min,max,limit:Math.max(0,Math.floor(+f('limit').value||0)),on:f('on').checked}})}
 function hint(){const t=readTypes().filter(x=>x.on);const lim=+$('dailyLimit').value||0;
  const unl=t.some(x=>!x.limit),sum=t.reduce((s,x)=>s+x.limit,0),cap=unl?lim:Math.min(lim,sum);
  $('capHint').textContent=t.length?`আজ একজন ইউজার সর্বোচ্চ ${cap} টি বিজ্ঞাপন দেখতে পারবে।`:'কোনো বিজ্ঞাপন চালু নেই — ইউজার কিছু দেখতে পারবে না।'}
 $('typeList').addEventListener('input',hint);$('typeList').addEventListener('change',e=>{if(e.target.dataset.f==='on')e.target.closest('.tcard').classList.toggle('off',!e.target.checked);hint()});
 $('dailyLimit').addEventListener('input',hint);
 $('typeList').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(b){b.closest('.tcard').remove();hint();say('typesMsg','মুছে ফেলা হয়েছে — Save Ads চাপলে চূড়ান্ত হবে।')}});
 $('addType').onclick=()=>{$('typeList').insertAdjacentHTML('beforeend',typeCard({id:'ad'+Date.now().toString(36),name:'New Ad',sec:10,min:10,max:30,limit:2,on:true}));hint();say('typesMsg','নতুন বিজ্ঞাপন যোগ হয়েছে — Save Ads চাপুন।')};


 function slotHint(){const t=readSlots().filter(x=>x.on),lim=+$('slotLimit').value||0,sum=t.reduce((s,x)=>s+x.limit,0);
  $('slotHint').textContent=t.length?`মোট স্লট ঘর ${sum} টি; আজ একজন ইউজার সর্বোচ্চ ${Math.min(lim,sum)} টি দেখতে পারবে।`:'কোনো স্লট চালু নেই।'}
 function readSlots(){return [...$('slotList').querySelectorAll('.tcard')].map(c=>{const f=k=>c.querySelector('[data-f='+k+']');
   const min=Math.max(0,Math.floor(+f('min').value||0)),max=Math.max(min,Math.floor(+f('max').value||0));
   return {id:c.dataset.id,name:(f('name').value.trim()||'Slot').slice(0,24),sec:Math.min(60,Math.max(3,Math.floor(+f('sec').value||10))),min,max,limit:Math.min(1000,Math.max(1,Math.floor(+f('limit').value||1))),on:f('on').checked}})}
 function renderSlots(list){$('slotList').innerHTML=list.map(typeCard).join('');slotHint()}
 $('slotList').addEventListener('input',slotHint);$('slotLimit').addEventListener('input',slotHint);
 $('slotList').addEventListener('change',e=>{if(e.target.dataset.f==='on')e.target.closest('.tcard').classList.toggle('off',!e.target.checked);slotHint()});
 $('slotList').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(b){b.closest('.tcard').remove();slotHint();say('slotsMsg','মুছে ফেলা হয়েছে — Save Slots চাপুন।')}});
 $('addSlot').onclick=()=>{$('slotList').insertAdjacentHTML('beforeend',typeCard({id:'s'+Date.now().toString(36),name:'New Slot',sec:10,min:10,max:30,limit:100,on:true}));slotHint();say('slotsMsg','নতুন স্লট যোগ হয়েছে — Save Slots চাপুন।')};


 function inHint(){const f=+$('inFreq').value||0,c=+$('inCap').value||0;
  $('inHint').textContent=$('inOn').checked?`প্রতি ${c} ঘণ্টায় (≈ ${Math.round(c*60)} মিনিট) সর্বোচ্চ ${f} টি বিজ্ঞাপন, দুটির মাঝে কমপক্ষে ${+$('inInt').value||0} সেকেন্ড।`:'এখন বন্ধ আছে — ইউজার কোনো অটো বিজ্ঞাপন দেখবে না।'}
 ['inOn','inFreq','inCap','inInt','inTo','inEvery'].forEach(i=>$(i).addEventListener('input',inHint));

 function openSec(s){document.querySelectorAll('[data-sec]').forEach(x=>{x.hidden=x.dataset.sec!==s});document.querySelectorAll('#anav button').forEach(b=>b.classList.toggle('light',b.dataset.s!==s))}
 $('anav').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)openSec(b.dataset.s)});

 async function loadStats(){const s=await api('stats');
  $('totalUsers').textContent=s.users;$('totalPoints').textContent=fmt(s.balance);$('adViews').textContent=s.views;$('pendingWd').textContent=s.pending;
  $('bannedInfo').textContent='ব্যান করা ইউজার: '+s.banned+' জন · ১ Point = ৳'+RATE}
 async function loadCfg(){const {config:c}=await api('getConfig');const x=c||{};
  const types=x.adTypes||[{id:'quick',name:'Quick Video',sec:5,min:10,max:20,limit:5,on:true},{id:'full',name:'Full Video',sec:10,min:20,max:35,limit:3,on:true},{id:'bonus',name:'Bonus Ad',sec:15,min:30,max:50,limit:2,on:true}];
  types.forEach(t=>{typeNames[t.id]=t.name});renderTypes(types);
  renderSlots(x.slotTypes||[{id:'slot1',name:'Slot Ad',sec:10,min:10,max:30,limit:100,on:true}]);$('slotsOn').checked=x.slotsEnabled!==false;$('slotLimit').value=x.slotLimit!=null?x.slotLimit:100;slotHint();
  {const a=x.inApp||{};$('inOn').checked=a.on===true;$('inFreq').value=a.frequency!=null?a.frequency:2;$('inCap').value=a.capping!=null?a.capping:0.1;$('inInt').value=a.interval!=null?a.interval:30;$('inTo').value=a.timeout!=null?a.timeout:5;$('inEvery').checked=a.everyPage===true;inHint()}
  {const a=x.popup||{};$('pOn').checked=a.on===true;$('pStyle').value=a.style||'info';$('pTitle').value=a.title||'';$('pText').value=a.text||'';$('pBtnText').value=a.btnText||'';$('pBtnLink').value=a.btnLink||'';$('pMax').value=a.maxTotal||0;$('pDay').value=a.perDay||0;popBanner=a.banner||'';$('pPrev').src=popBanner;$('pPrevBox').hidden=!popBanner;popHint()}
  {const a=x.direct||{};$('dlOn').checked=a.on===true;$('dlUrl').value=a.url||'';$('dlEvery').value=a.every||1;$('dlDay').value=a.perDay||0}
  $('adsOn').checked=x.adsEnabled!==false;$('dailyLimit').value=x.dailyLimit!=null?x.dailyLimit:10;
  $('refBonus').value=x.refBonus!=null?x.refBonus:20;$('refPercent').value=x.refPercent||0;$('refMinAds').value=x.refMinAds!=null?x.refMinAds:5;$('refDailyMax').value=x.refDailyMax||0;$('appLink').value=x.appLink||'';
  RATE=x.rate>0?x.rate:0.1;$('per100').value=+(RATE*100).toFixed(4);ratePrev();
  $('minWd').value=x.minWd||100;$('supportLink').value=x.supportLink||'';
  $('chUsername').value=x.chUsername||'';$('chLink').value=x.chLink||'';$('chRequired').checked=!!x.chRequired;
  $('wdNotice').value=x.wdNotice||'';$('maintOn').checked=!!x.maintOn;$('maintMsg').value=x.maintMsg||'';hint();refPrev()}
 function refPrev(){const b=+$('refBonus').value||0,p=+$('refPercent').value||0;
  $('refPrev1').textContent='≈ ৳'+fmt(b*RATE)+' প্রতি রেফারে (প্রথম বিজ্ঞাপন দেখলে)';
  $('refPrev2').textContent='বন্ধু ১০০ Points পেলে রেফারকারী পাবে '+fmt(100*p/100)+' Points (≈ ৳'+fmt(100*p/100*RATE)+')'}
 function ratePrev(){const t=+$('per100').value||0;$('ratePrev').textContent='১ Point = ৳'+(t/100).toFixed(4).replace(/0+$/,'').replace(/\.$/,'')+' · সর্বনিম্ন উইথড্র ('+($('minWd').value||0)+' Points) = ৳'+fmt(($('minWd').value||0)*t/100)}
 $('per100').addEventListener('input',ratePrev);$('minWd').addEventListener('input',ratePrev);
 $('refBonus').addEventListener('input',refPrev);$('refPercent').addEventListener('input',refPrev);
 const save=(fields,msgId)=>run(async()=>{await api('saveConfig',fields);say(msgId,'সংরক্ষিত হয়েছে ✓')},msgId);
 $('saveAds').onclick=()=>save({adTypes:readTypes(),dailyLimit:+$('dailyLimit').value||0,adsEnabled:$('adsOn').checked},'adsMsg');
 /* মোট সীমা ঘরের যোগফলের চেয়ে বেশি দিলে শেষ চালু স্লটের ঘর বাড়িয়ে মিলিয়ে দেয় */
 function fitSlots(){const lim=+$('slotLimit').value||0,on=[...$('slotList').querySelectorAll('.tcard')].filter(c=>c.querySelector('[data-f=on]').checked);
  if(!on.length||!lim)return '';
  const lf=c=>c.querySelector('[data-f=limit]');let need=lim-on.reduce((s,c)=>s+(+lf(c).value||0),0);
  if(need<=0)return '';
  for(let i=on.length-1;i>=0&&need>0;i--){const inp=lf(on[i]),cur=+inp.value||0,add=Math.min(need,1000-cur);inp.value=cur+add;need-=add}
  slotHint();return need>0?'এক ধরনে সর্বোচ্চ ১০০০ ঘর — বাকিটার জন্য নতুন Slot Type যোগ করুন':'ঘর সংখ্যা মোট সীমার সমান করা হয়েছে'}
 $('saveSlots').onclick=()=>run(async()=>{const m=fitSlots();await api('saveConfig',{slotTypes:readSlots(),slotLimit:+$('slotLimit').value||0,slotsEnabled:$('slotsOn').checked});say('slotSaveMsg','সংরক্ষিত হয়েছে ✓'+(m?' · '+m:''))},'slotSaveMsg');
 function popHint(){const m=+$('pMax').value||0,d=+$('pDay').value||0;$('pHint').textContent=!$('pOn').checked?'এখন বন্ধ আছে।':'প্রতি অ্যাপ খোলায় একবার দেখাবে — '+(m?'মোট '+m+' বার':'মোট সীমাহীন')+', '+(d?'দিনে '+d+' বার':'দিনে সীমাহীন')+'।'}
 ['pOn','pMax','pDay'].forEach(i=>$(i).addEventListener('input',popHint));
 $('pFile').addEventListener('change',()=>run(async()=>{const f=$('pFile').files[0];if(!f)return;popBanner=await readBanner(f);$('pPrev').src=popBanner;$('pPrevBox').hidden=false;say('pMsg','ছবি তৈরি ✓')},'pMsg'));
 $('pPrevDel').onclick=()=>{popBanner='';$('pPrev').src='';$('pPrevBox').hidden=true;$('pFile').value=''};
 $('savePopup').onclick=()=>save({popup:{on:$('pOn').checked,style:$('pStyle').value,title:$('pTitle').value,text:$('pText').value,banner:popBanner,btnText:$('pBtnText').value,btnLink:$('pBtnLink').value,maxTotal:+$('pMax').value||0,perDay:+$('pDay').value||0}},'pMsg');
 $('saveDirect').onclick=()=>save({direct:{on:$('dlOn').checked,url:$('dlUrl').value,every:+$('dlEvery').value||1,perDay:+$('dlDay').value||0}},'dlMsg');
 $('saveInApp').onclick=()=>save({inApp:{on:$('inOn').checked,frequency:+$('inFreq').value||2,capping:+$('inCap').value||0,interval:+$('inInt').value||0,timeout:+$('inTo').value||0,everyPage:$('inEvery').checked}},'inMsg');
 $('saveRef').onclick=()=>save({refBonus:+$('refBonus').value||0,refPercent:+$('refPercent').value||0,refMinAds:+$('refMinAds').value||0,refDailyMax:+$('refDailyMax').value||0},'refMsg');
 $('saveSet').onclick=()=>save({rate:(+$('per100').value||0)/100,minWd:+$('minWd').value||100,supportLink:$('supportLink').value,appLink:$('appLink').value,chUsername:$('chUsername').value,chLink:$('chLink').value,chRequired:$('chRequired').checked,maintOn:$('maintOn').checked,maintMsg:$('maintMsg').value,wdNotice:$('wdNotice').value},'setMsg');

 async function loadWd(){
  $('wdTabs').innerHTML=['Pending','Approved','Rejected','All'].map(t=>`<button class="tab ${wdFilter===t?'on':''}" data-f="${t}">${t}</button>`).join('');
  const {list}=await api('withdrawals',{status:wdFilter});
  $('wdList').innerHTML=list.length?list.map(w=>`<div class="tx col"><div class="info"><b>${esc(w.method)} · ${esc(w.num)}</b><small>${esc(w.name||'')} · ${esc(w.uid)} · ${when(w.createdAt)}</small>${w.adminMsg?`<small>মেসেজ: ${esc(w.adminMsg)}</small>`:''}</div>
   <div class="rt"><strong class="neg">${fmt(w.amount)}</strong><span class="badge ${w.status==='Pending'?'pend':w.status==='Rejected'?'rej':'ok'}">${esc(w.status)}</span></div>
   ${w.status==='Pending'?`<div style="width:100%"><input class="inp wdmsg" maxlength="300" placeholder="ইউজারকে মেসেজ (ঐচ্ছিক), যেমন: bKash-এ পাঠানো হয়েছে, TrxID ..."><div class="wd-actions mt"><button class="btn sm" data-a="Approved" data-id="${esc(w.id)}">✅ Approve</button><button class="btn sm danger" data-a="Rejected" data-id="${esc(w.id)}">❌ Reject &amp; Refund</button></div></div>`:''}</div>`).join('')
   :'<div class="empty"><b>কোনো অনুরোধ নেই</b></div>'}
 $('wdTabs').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){wdFilter=b.dataset.f;run(loadWd)}});
 $('wdList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;
  if(!(await ask(b.dataset.a==='Approved'?'Approve করবেন? টাকা আগে পাঠিয়ে নিন।':'Reject করে পয়েন্ট ফেরত দেবেন?')))return;
  const msg=b.closest('.tx').querySelector('.wdmsg').value;b.disabled=true;
  run(async()=>{await api('wdSet',{id:b.dataset.id,status:b.dataset.a,msg});await Promise.all([loadWd(),loadStats()])})});

 async function loadUsers(){
  const {users}=await api('users',{q:$('userSearch').value});
  $('userList').innerHTML=users.length?users.map(u=>`<div class="tx"><div class="info"><b>${esc(u.name)} ${u.username?'@'+esc(u.username):''} ${u.banned?'🚫':''}</b><small>${esc(u.uid)} · ads ${u.adViews} · ${when(u.ts)}</small></div>
   <div class="rt"><strong>${fmt(u.balance)}</strong><button class="btn sm light" data-uid="${esc(u.uid)}">Info</button></div></div>`).join(''):'<div class="empty"><b>ইউজার পাওয়া যায়নি</b></div>'}
 async function showUser(uid){
  const {user:u}=await api('userInfo',{uid});curUid=uid;$('pUid').value=uid;
  const ads=Object.entries(u.adStats||{}).map(([id,s])=>`<div class="tx"><div class="info"><b>${esc(typeNames[id]||id)}</b><small>${s.n} টি বিজ্ঞাপন</small></div><div class="rt"><strong>${fmt(s.pts)}</strong></div></div>`).join('')||'<div class="empty"><b>এখনো কোনো বিজ্ঞাপন দেখেনি</b></div>';
  const tx=(u.txns||[]).map(t=>`<div class="tx"><div class="info"><b>${esc(t.n||t.t)}</b><small>${when(t.ts)}</small></div><div class="rt"><strong class="${t.a<0?'neg':''}">${t.a>0?'+':''}${fmt(t.a)}</strong></div></div>`).join('');
  const rl=(u.referrals||[]).map(r=>`<div class="tx"><div class="info"><b>${esc(r.name)} ${r.banned?'🚫':''}</b><small>${esc(r.uid)} · ${when(r.createdAt)}</small></div><div class="rt"><strong>${r.adViews} ads</strong><span class="badge ${r.paid?'ok':'pend'}">${r.paid?'বোনাস দেওয়া':'অপেক্ষায়'}</span></div></div>`).join('')||'<div class="empty"><b>কেউ নেই</b></div>';
  const d=$('uDetail');d.hidden=false;d.innerHTML=`
   <h4 class="h4">${esc(u.name)} ${u.username?'@'+esc(u.username):''} ${u.banned?'· 🚫 BANNED':''}</h4>
   <p class="note left">${esc(u.uid)} · যোগ দিয়েছে ${when(u.createdAt)} · শেষ ${when(u.lastLogin)}${u.referredBy?' · রেফার করেছে '+esc(u.referredBy):''}</p>
   <div class="stat-grid four"><div class="stat2"><small>Balance</small><b>${fmt(u.balance)}</b></div><div class="stat2"><small>Ads</small><b>${u.adViews}</b></div><div class="stat2"><small>Referrals</small><b>${u.refCount}</b></div><div class="stat2"><small>Ref Earned</small><b>${fmt(u.refEarned)}</b></div></div>
   <div class="stat-grid four mt"><div class="stat2"><small>Withdrawn</small><b>${fmt(u.withdrawn)}</b></div><div class="stat2"><small>Pending Wd</small><b>${fmt(u.pending)}</b></div></div>
   <h4 class="h4">রেফার করা ইউজার (${u.refCount})</h4><div class="list">${rl}</div>
   <h4 class="h4">বিজ্ঞাপন অনুযায়ী আয়</h4><div class="list">${ads}</div>
   <h4 class="h4">ব্যান / আনব্যান</h4>
   <input class="inp" id="banMsg" maxlength="200" placeholder="ব্যানের কারণ (ইউজার দেখবে, ঐচ্ছিক)" value="${esc(u.banMsg)}">
   <button class="btn full mt ${u.banned?'':'danger'}" data-ban="${u.banned?'0':'1'}" type="button">${u.banned?'✅ আনব্যান করুন':'🚫 ব্যান করুন'}</button>
   <h4 class="h4">ব্যালেন্স পরিবর্তন</h4>
   <input class="inp" id="adjustPoints" type="number" step="any" placeholder="যোগ (+) বা বিয়োগ (−) Points">
   <button class="btn full mt" id="adjustBalance" type="button">Update Balance</button><p class="note" id="userMsg"></p>
   <p class="note left">ব্যালেন্স থেকে পয়েন্ট কাটলে লিডারবোর্ডের আয়ও সমান কমে।</p>
   <button class="btn full danger" data-lbreset="1" type="button">🏆 লিডারবোর্ডের আয় শূন্য করুন</button>
   <h4 class="h4">সাম্প্রতিক লেনদেন</h4><div class="list">${tx||'<div class="empty"><b>কিছু নেই</b></div>'}</div>`;
  d.scrollIntoView({behavior:'smooth'})}
 $('searchBtn').onclick=()=>run(loadUsers);
 $('userList').addEventListener('click',e=>{const b=e.target.closest('[data-uid]');if(b)run(()=>showUser(b.dataset.uid))});
 $('uDetail').addEventListener('click',async e=>{
  const ban=e.target.closest('[data-ban]');
  if(ban){if(!(await ask(ban.dataset.ban==='1'?'এই ইউজারকে ব্যান করবেন?':'আনব্যান করবেন?')))return;
   return run(async()=>{await api('ban',{uid:curUid,banned:ban.dataset.ban==='1',msg:($('banMsg')||{}).value});await showUser(curUid);loadStats()})}
  if(e.target.closest('[data-lbreset]')){if(!(await ask('এই ইউজারের লিডারবোর্ডের আয় (Today / Weekly / All Time) শূন্য করবেন? ব্যালেন্স বদলাবে না।')))return;
   return run(async()=>{await api('resetEarn',{uid:curUid});say('userMsg','লিডারবোর্ডের আয় শূন্য করা হয়েছে ✓')},'userMsg')}
  if(e.target.id==='adjustBalance')run(async()=>{const n=+$('adjustPoints').value||0;if(!n)return say('userMsg','পয়েন্টের সংখ্যা দিন');
   const r=await api('adjust',{uid:curUid,amount:n});say('userMsg','নতুন ব্যালেন্স: '+fmt(r.balance));await showUser(curUid);loadStats()},'userMsg')});

 async function loadNotices(){const {list}=await api('notices');
  $('noticeList').innerHTML=list.length?list.map(n=>`<div class="tx col"><div class="info"><b>${esc(n.title||'নোটিশ')}</b><small>${when(n.createdAt)} ${n.hasBanner?'· 🖼 ব্যানারসহ':''} ${n.btnLink?'· 🔗':''}</small><small>${esc(n.text)}</small></div><div class="wd-actions" style="width:100%"><button class="btn sm danger" data-nd="${esc(n.id)}">🗑 বন্ধ করুন</button></div></div>`).join(''):'<div class="empty"><b>কোনো চালু নোটিশ নেই</b></div>'}
 $('noticeList').addEventListener('click',e=>{const b=e.target.closest('[data-nd]');if(b)run(async()=>{await api('noticeDel',{id:b.dataset.nd});loadNotices()})});


 let bannerData='',popBanner='';
 function readBanner(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=()=>rej(new Error('ফাইল পড়া যায়নি'));
  fr.onload=()=>{const img=new Image();img.onerror=()=>rej(new Error('ছবি পড়া যায়নি'));
   img.onload=()=>{const sc=Math.min(1,720/img.width),c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
    let q=.82,d=c.toDataURL('image/jpeg',q);while(d.length>280000&&q>.35){q-=.1;d=c.toDataURL('image/jpeg',q)}
    d.length>290000?rej(new Error('ছবি অনেক বড়, ছোট ছবি দিন')):res(d)};img.src=fr.result};fr.readAsDataURL(file)})}
 const syncAud=()=>{const u=$('nAud').value==='user';$('nUidRow').hidden=!u;$('nTgRow').hidden=!u};
 $('nAud').addEventListener('change',syncAud);
 $('nFile').addEventListener('change',()=>run(async()=>{const f=$('nFile').files[0];if(!f)return;bannerData=await readBanner(f);$('nPrev').src=bannerData;$('nPrevBox').hidden=false;say('nMsg','ছবি তৈরি ✓ ('+Math.round(bannerData.length/1024)+' KB)')},'nMsg'));
 $('nPrevDel').onclick=()=>{bannerData='';$('nFile').value='';$('nPrevBox').hidden=true};
 $('sendNotice').onclick=()=>run(async()=>{
  const user=$('nAud').value==='user';
  await api('notice',{kind:user?'personal':'global',uid:$('pUid').value.trim(),style:$('nStyle').value,title:$('nTitle').value,text:$('nText').value,banner:bannerData,btnText:$('nBtnText').value,btnLink:$('nBtnLink').value,telegram:user&&$('nTg').checked});
  ['nTitle','nText','nBtnText','nBtnLink'].forEach(i=>{$(i).value=''});$('nPrevDel').onclick();
  say('nMsg','পাঠানো হয়েছে ✓ (ইউজার অ্যাপ খুললেই পপআপ দেখবে)');loadNotices()},'nMsg');

 async function loadTk(){
  const {list}=await api('tickets');
  $('tkList').innerHTML=list.length?list.map(t=>`<div class="tx col"><div class="info"><b>${esc(t.subject||'')}</b><small>${esc(t.uid||'')} · ${when(t.createdAt)}</small><small>${esc(t.message||'')}</small></div>
   <div class="wd-actions" style="width:100%"><button class="btn sm light" data-tk="${esc(t.id)}">Mark Resolved</button></div></div>`).join(''):'<div class="empty"><b>কোনো খোলা টিকেট নেই</b></div>'}
 $('tkList').addEventListener('click',e=>{const b=e.target.closest('[data-tk]');if(b)run(async()=>{await api('ticketResolve',{id:b.dataset.tk});loadTk()})});

 async function loadAll(){await loadStats();await loadCfg();await Promise.all([loadWd(),loadUsers(),loadNotices(),loadTk()])}
 $('reload').onclick=()=>run(loadAll);
 (async()=>{
  if(!initData){$('gate').textContent='এই পেজ শুধু Telegram-এর ভেতর থেকে খুললে কাজ করবে।';return}
  try{await loadAll();$('gate').hidden=true;$('panel').hidden=false}catch(e){$('gate').textContent='প্রবেশ হয়নি: '+e.message}
 })();
})();
