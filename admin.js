(() => {
 const KEY='green_earning_tk_demo_v1';
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>(Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const when=ts=>new Date(ts).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
 const DEF_TYPES=[{id:'quick',name:'Quick Video',sec:5,min:10,max:20,limit:5,on:true},{id:'full',name:'Full Video',sec:10,min:20,max:35,limit:3,on:true},{id:'bonus',name:'Bonus Ad',sec:15,min:30,max:50,limit:2,on:true}];
 const defaults={balance:125.5,adViews:0,adTypes:DEF_TYPES,refBonus:20,dailyLimit:10,userName:'Hassan',userId:'#100243',withdrawals:[],tickets:[],txns:[]};
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{return {}}};
 const load=()=>({...defaults,...read()});
 // শুধু বদলানো ফিল্ডগুলো লেখা হয়, ইউজার অ্যাপের বাকি ডেটা অক্ষত থাকে
 const patch=p=>{try{localStorage.setItem(KEY,JSON.stringify({...read(),...p}));return true}catch{return false}};
 let d=load(),wdFilter='Pending';
 const say=(id,m)=>{$(id).textContent=m};

 function render(){
  d=load();
  $('totalUsers').textContent='1 (demo)';$('totalPoints').textContent=fmt(d.balance);$('adViews').textContent=d.adViews;
  $('pendingWd').textContent=d.withdrawals.filter(w=>w.status==='Pending').length;
  for(const k of ['refBonus','dailyLimit']) if(document.activeElement!==$(k)) $(k).value=d[k];
  if(!$('typeList').contains(document.activeElement)) renderTypes(d.adTypes);
  hint();
  // withdraw
  $('wdTabs').innerHTML=['Pending','Approved','Rejected','All'].map(t=>`<button class="tab ${wdFilter===t?'on':''}" data-f="${t}">${t}</button>`).join('');
  const ws=d.withdrawals.map((w,i)=>({w,i})).filter(({w})=>wdFilter==='All'||w.status===wdFilter);
  $('wdList').innerHTML=ws.length?ws.map(({w,i})=>`<div class="tx col"><div class="info"><b>${esc(w.method)} · ${esc(w.num)}</b><small>${esc(d.userName)} ${esc(d.userId)} · ${when(w.ts)}</small></div>
   <div class="rt"><strong class="neg">${fmt(w.amount)}</strong><span class="badge ${w.status==='Pending'?'pend':w.status==='Rejected'?'rej':'ok'}">${esc(w.status)}</span></div>
   ${w.status==='Pending'?`<div class="wd-actions" style="width:100%"><button class="btn sm" data-a="approve" data-i="${i}">Approve</button><button class="btn sm danger" data-a="reject" data-i="${i}">Reject &amp; Refund</button></div>`:''}</div>`).join('')
   :'<div class="empty"><b>কোনো অনুরোধ নেই</b><small>ইউজার Withdraw করলে এখানে দেখা যাবে</small></div>';
  // tickets
  $('tkList').innerHTML=d.tickets.length?d.tickets.map((t,i)=>`<div class="tx col"><div class="info"><b>${esc(t.s)}</b><small>${esc(t.id)} · ${when(t.ts)}</small><small>${esc(t.m||'')}</small></div>
   <span class="badge ${t.st==='Resolved'?'ok':'pend'}">${esc(t.st||'Open')}</span>
   ${t.st==='Resolved'?'':`<div class="wd-actions" style="width:100%"><button class="btn sm light" data-a="resolve" data-i="${i}">Mark Resolved</button></div>`}</div>`).join('')
   :'<div class="empty"><b>কোনো টিকেট নেই</b></div>';
 }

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
 $('saveTypes').onclick=()=>{const t=readTypes();if(!t.length)return say('typesMsg','অন্তত একটি বিজ্ঞাপন রাখুন।');patch({adTypes:t});say('typesMsg','বিজ্ঞাপন সেটআপ সংরক্ষিত হয়েছে।');render()};
 $('wdTabs').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){wdFilter=b.dataset.f;render()}});
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const i=+b.dataset.i;d=load();
  if(b.dataset.a==='approve'||b.dataset.a==='reject'){
   const ws=d.withdrawals.slice(),w=ws[i];if(!w||w.status!=='Pending')return;
   if(b.dataset.a==='approve'){ws[i]={...w,status:'Approved'};patch({withdrawals:ws})}
   else{ws[i]={...w,status:'Rejected'};
    patch({withdrawals:ws,balance:+(d.balance+w.amount).toFixed(2),txns:[{t:'refund',a:w.amount,n:'Withdraw refund · '+w.method,ts:Date.now()},...d.txns].slice(0,100)})}
  }else if(b.dataset.a==='resolve'){const ts=d.tickets.slice();if(ts[i]){ts[i]={...ts[i],st:'Resolved'};patch({tickets:ts})}}
  render();
 });
 $('saveSettings').onclick=()=>{
  const v=k=>Math.max(0,Math.floor(+$(k).value||0));
  patch({refBonus:v('refBonus'),dailyLimit:v('dailyLimit')});render();say('settingsMsg','সেটিংস সংরক্ষিত হয়েছে।')};
 $('adjustBalance').onclick=()=>{
  d=load();const uid=$('manageUid').value.trim(),n=+$('adjustPoints').value||0;
  if(uid!==d.userId)return say('userMsg','ডেমোতে শুধু '+d.userId+' ইউজার উপলব্ধ।');
  if(!n)return say('userMsg','পয়েন্টের সংখ্যা দিন (যেমন 50 বা -20)।');
  const nb=Math.max(0,+(d.balance+n).toFixed(2)),real=+(nb-d.balance).toFixed(2);
  patch({balance:nb,txns:[{t:real>=0?'bonus':'withdraw',a:real,n:'Admin adjustment',ts:Date.now()},...d.txns].slice(0,100)});
  $('adjustPoints').value=0;render();say('userMsg','ব্যালেন্স আপডেট হয়েছে: '+fmt(nb)+' Points');
 };
 window.addEventListener('storage',e=>{if(e.key===KEY)render()});
 render();
})();
