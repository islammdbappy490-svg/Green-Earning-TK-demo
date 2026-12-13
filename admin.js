(() => {
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>(Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const when=ts=>ts?new Date(ts).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'';
 const say=(id,m)=>{$(id).textContent=m};
 const tg=window.Telegram&&window.Telegram.WebApp;if(tg){tg.ready();tg.expand()}
 const initData=(tg&&tg.initData)||'';
 async function api(action,p){
  const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,action,p})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j}
 let wdFilter='Pending';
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

 async function loadWd(){
  $('wdTabs').innerHTML=['Pending','Approved','Rejected','All'].map(t=>`<button class="tab ${wdFilter===t?'on':''}" data-f="${t}">${t}</button>`).join('');
  const {list}=await api('withdrawals',{status:wdFilter});
  $('wdList').innerHTML=list.length?list.map(w=>`<div class="tx col"><div class="info"><b>${esc(w.method)} · ${esc(w.num)}</b><small>${esc(w.name||'')} ${esc(w.uid)} · ${when(w.createdAt)}</small></div>
   <div class="rt"><strong class="neg">${fmt(w.amount)}</strong><span class="badge ${w.status==='Pending'?'pend':w.status==='Rejected'?'rej':'ok'}">${esc(w.status)}</span></div>
   ${w.status==='Pending'?`<div class="wd-actions" style="width:100%"><button class="btn sm" data-a="Approved" data-id="${esc(w.id)}">Approve</button><button class="btn sm danger" data-a="Rejected" data-id="${esc(w.id)}">Reject &amp; Refund</button></div>`:''}</div>`).join('')
   :'<div class="empty"><b>কোনো অনুরোধ নেই</b></div>'}
 async function loadUsers(){
  const {users}=await api('users',{q:$('userSearch').value});
  $('userList').innerHTML=users.length?users.map(u=>`<div class="tx"><div class="info"><b>${esc(u.name)} ${u.username?'@'+esc(u.username):''}</b><small>${esc(u.uid)} · ads ${u.adViews} · ${when(u.ts)}</small></div>
   <div class="rt"><strong>${fmt(u.balance)}</strong><button class="btn sm light" data-uid="${esc(u.uid)}">Select</button></div></div>`).join(''):'<div class="empty"><b>ইউজার পাওয়া যায়নি</b></div>'}
 async function loadTk(){
  const {list}=await api('tickets');
  $('tkList').innerHTML=list.length?list.map(t=>`<div class="tx col"><div class="info"><b>${esc(t.subject||'')}</b><small>${esc(t.uid||'')} · ${when(t.createdAt)}</small><small>${esc(t.message||'')}</small></div>
   <div class="wd-actions" style="width:100%"><button class="btn sm light" data-tk="${esc(t.id)}">Mark Resolved</button></div></div>`).join(''):'<div class="empty"><b>কোনো খোলা টিকেট নেই</b></div>'}
 async function loadAll(){
  const s=await api('stats');
  $('totalUsers').textContent=s.users;$('totalPoints').textContent=fmt(s.balance);$('adViews').textContent=s.views;$('pendingWd').textContent=s.pending;
  const {config:c}=await api('getConfig');
  if(c){renderTypes(c.adTypes||[]);$('dailyLimit').value=c.dailyLimit;$('refBonus').value=c.refBonus}
  else renderTypes([{id:'quick',name:'Quick Video',sec:5,min:10,max:20,limit:5,on:true},{id:'full',name:'Full Video',sec:10,min:20,max:35,limit:3,on:true},{id:'bonus',name:'Bonus Ad',sec:15,min:30,max:50,limit:2,on:true}]);
  hint();await Promise.all([loadWd(),loadUsers(),loadTk()])}
 const run=(fn,msgId)=>fn().catch(e=>{if(msgId)say(msgId,'ত্রুটি: '+e.message);else alert(e.message)});
 $('wdTabs').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){wdFilter=b.dataset.f;run(loadWd)}});
 $('wdList').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='Rejected'&&!confirm('Reject করে পয়েন্ট ফেরত দেবেন?'))return;
  b.disabled=true;run(async()=>{await api('wdSet',{id:b.dataset.id,status:b.dataset.a});await Promise.all([loadWd(),api('stats').then(s=>{$('pendingWd').textContent=s.pending;$('totalPoints').textContent=fmt(s.balance)})])})});
 $('searchBtn').onclick=()=>run(loadUsers);
 $('userList').addEventListener('click',e=>{const b=e.target.closest('[data-uid]');if(b){$('manageUid').value=b.dataset.uid;say('userMsg',b.dataset.uid+' বেছে নেওয়া হয়েছে')}});
 $('adjustBalance').onclick=()=>run(async()=>{
  const n=+$('adjustPoints').value||0;if(!n)return say('userMsg','পয়েন্টের সংখ্যা দিন (যেমন 50 বা -20)');
  const r=await api('adjust',{uid:$('manageUid').value.trim(),amount:n});$('adjustPoints').value=0;say('userMsg','নতুন ব্যালেন্স: '+fmt(r.balance));loadUsers()},'userMsg');
 $('tkList').addEventListener('click',e=>{const b=e.target.closest('[data-tk]');if(b)run(async()=>{await api('ticketResolve',{id:b.dataset.tk});loadTk()})});
 $('saveCfg').onclick=()=>run(async()=>{
  await api('saveConfig',{adTypes:readTypes(),dailyLimit:+$('dailyLimit').value||0,refBonus:+$('refBonus').value||0});say('cfgMsg','সংরক্ষিত হয়েছে ✓')},'cfgMsg');
 $('reload').onclick=()=>run(loadAll);
 (async()=>{
  if(!initData){$('gate').textContent='এই পেজ শুধু Telegram-এর ভেতর থেকে খুললে কাজ করবে।';return}
  try{await loadAll();$('gate').hidden=true;$('panel').hidden=false}catch(e){$('gate').textContent='প্রবেশ হয়নি: '+e.message}
 })();
})();
