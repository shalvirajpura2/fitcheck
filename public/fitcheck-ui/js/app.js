let mine=[];try{mine=JSON.parse(localStorage.getItem('fitcheck.mine')||'[]')}catch(e){}
let items=[...mine,...SEED];
const st={cat:'All Drops',today:false,cheap:false,q:'',item:null,mode:'RENT',days:1,date:'',done:null,code:''};

function paintFilters(){
  $('#cats').innerHTML=CATS.map(c=>`<button data-cat="${c}" aria-pressed="${c===st.cat}" class="shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold border whitespace-nowrap transition ${c===st.cat?'bg-onyx text-volt border-onyx':'bg-white border-borderMuted hover:border-onyx'}">${c}</button>`).join('');
  $$('.quick').forEach(b=>{const on=st[b.dataset.quick];b.setAttribute('aria-pressed',on);
    b.classList.toggle('bg-volt',on);b.classList.toggle('border-onyx',on);b.classList.toggle('bg-white',!on);b.classList.toggle('border-borderMuted',!on)});
}
function card(it){
  return `<article class="group bg-white rounded-2xl border border-onyx overflow-hidden shadow-[3px_3px_0_#121212] hover:-translate-y-1 hover:shadow-[5px_5px_0_#D4FF00] transition-all duration-200 flex flex-col">
    <button data-open="${it.id}" class="text-left flex flex-col flex-1" aria-label="${esc(it.title)}, ${inr(it.rent)} per day">
      <div class="relative aspect-[4/5] bg-stoneBg overflow-hidden border-b border-onyx w-full">
        ${cover(it,'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500')}
        <span class="absolute top-3 left-3 px-2.5 py-1 rounded bg-onyx text-volt font-mono text-[11px] font-extrabold">${esc(it.size)}</span>
        <span class="absolute top-3 right-3 max-w-[60%] truncate px-2.5 py-1 rounded bg-white/95 font-mono text-[10px] font-bold border border-onyx">${esc(it.area)}</span>
        ${it.today?'<span class="absolute bottom-3 left-3 px-2 py-0.5 rounded bg-emerald-400 font-mono text-[10px] font-extrabold border border-onyx">● FREE TODAY</span>':''}
        ${it.mine?'<span class="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-volt font-mono text-[10px] font-extrabold border border-onyx">NEW</span>':''}
      </div>
      <div class="p-4 pb-3 space-y-1.5 w-full">
        <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
          <span class="font-bold truncate">${esc(it.owner)}</span>
          <span class="shrink-0 px-1.5 py-0.5 rounded bg-stoneBg border border-borderMuted text-[10px] font-bold">${esc(it.cond)}</span>
        </div>
        <h2 class="text-[15px] sm:text-base font-extrabold leading-snug line-clamp-2">${esc(it.title)}</h2>
      </div>
    </button>
    <div class="p-4 pt-0 space-y-3">
      <div class="pt-2.5 border-t border-borderMuted flex items-baseline justify-between gap-2 font-mono whitespace-nowrap">
        <span><span class="text-base font-extrabold">${inr(it.rent)}</span><span class="text-[11px] text-neutral-500">/day</span></span>
        <span class="text-xs font-semibold text-neutral-500">Buy <span class="text-onyx font-bold">${inr(it.buy)}</span></span>
      </div>
      <button data-open="${it.id}" tabindex="-1" class="w-full py-2.5 rounded-xl bg-onyx text-volt group-hover:bg-volt group-hover:text-onyx border border-onyx font-extrabold text-sm transition">Rent or Buy →</button>
    </div>
  </article>`;
}
function render(){
  const q=st.q.trim().toLowerCase();
  const list=items.filter(it=>(st.cat==='All Drops'||it.cat===st.cat)&&(!st.today||it.today)&&(!st.cheap||it.rent<400)
    &&(!q||[it.title,it.area,it.owner,it.size,it.cat].join(' ').toLowerCase().includes(q)));
  $('#grid').innerHTML=list.map(card).join('');
  $('#empty').classList.toggle('hidden',list.length>0);
  $('#count').textContent=`SHOWING ${list.length} VERIFIED DROP${list.length===1?'':'S'} IN AHMEDABAD`;
  $('#minRent').textContent=`${inr(Math.min(...items.map(i=>i.rent)))}/day`;
}
function resetFilters(){Object.assign(st,{cat:'All Drops',today:false,cheap:false,q:''});$$('[data-search]').forEach(i=>i.value='');paintFilters();render()}

let lastFocus=null;
function openOv(id){lastFocus=document.activeElement;const o=$(id);o.classList.add('open');document.body.style.overflow='hidden';
  setTimeout(()=>o.querySelector('input,button[data-close]')?.focus(),60)}
function closeOv(o){if(!o.classList.contains('open'))return;o.classList.remove('open');o.dispatchEvent(new Event('ovclose'));if(!$('.overlay.open'))document.body.style.overflow='';lastFocus?.focus?.()}
$$('.overlay').forEach(o=>o.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeOv(o)}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const o=$$('.overlay.open').pop();if(o)closeOv(o)}});

function toast(m){$('#toastTxt').textContent=m;$('#toast').classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>$('#toast').classList.remove('on'),2800)}

const row=(l,v)=>`<div class="flex items-center justify-between gap-3"><span class="text-neutral-600">${l}</span><span class="font-bold whitespace-nowrap">${v}</span></div>`;
function drawer(){
  const it=st.item;if(!it)return;
  $('#dCat').textContent=it.cat;$('#dCond').textContent=it.cond;
  const start=parseLocal(st.date),end=addDays(start,st.days-1),deliver=addDays(new Date(),1);
  const base=it.rent*st.days,total=base+FEE+it.dep;
  if(st.done){
    const rent=st.done==='RENT';
    const steps=rent?[
      ['Paid',`${inr(total)} · ${inr(it.dep)} held as deposit`],
      ['Pickup',`${fmt(start)}, 10:00 AM · ${it.area}`],
      ['Return by',`${fmt(end)}, 9:00 PM · same spot`],
      ['Deposit back',`${inr(it.dep)} to your UPI within 24 hrs of the return check`]
    ]:[
      ['Paid',`${inr(it.buy)} held in escrow`],
      ['Legit check',`${it.owner} ships after condition verification`],
      ['Delivered',`${fmt(deliver)}, by 8:00 PM`],
      ['Released','Seller gets paid once you confirm delivery']
    ];
    $('#dBody').innerHTML=`<div class="p-5 space-y-5">
      <div class="p-6 rounded-2xl bg-onyx text-white space-y-4">
        <div class="w-12 h-12 rounded-xl bg-volt text-onyx grid place-items-center text-2xl"><svg class="ico"><use href="#i-check"/></svg></div>
        <div>
          <div class="font-mono text-xs text-volt uppercase tracking-wider">${rent?`${st.days}-day rental locked`:'Buyout escrow confirmed'}</div>
          <h3 id="dTitle" class="text-2xl font-extrabold mt-1">${rent?"You're ready to flex.":"It's officially yours."}</h3>
          <p class="text-sm text-neutral-300 mt-1">${esc(it.title)} · ${esc(it.size)}</p>
        </div>
        <div class="font-mono text-xs flex justify-between border-t border-white/15 pt-3"><span class="text-neutral-400">BOOKING ID</span><span class="font-bold text-volt">${st.code}</span></div>
        <div class="font-mono text-xs flex justify-between gap-3"><span class="text-neutral-400">PAYMENT</span><span class="font-bold text-right break-all">${esc(st.payId)}</span></div>
        <div class="font-mono text-xs flex justify-between gap-3"><span class="text-neutral-400">VIA</span><span class="font-bold text-right">${esc(st.payMethod)}</span></div>
      </div>
      <ol class="relative border-l-2 border-onyx ml-2.5">
        ${steps.map((s,i)=>`<li class="pl-5 pb-4 relative"><span class="absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-onyx ${i===0?'bg-volt':'bg-white'}"></span><p class="font-extrabold text-sm">${s[0]}</p><p class="font-mono text-xs text-neutral-600">${esc(s[1])}</p></li>`).join('')}
      </ol>
    </div>`;
    $('#dFoot').innerHTML=`<button data-close class="w-full py-3.5 rounded-xl bg-white border border-onyx font-extrabold hover:bg-volt transition">Back to closet feed</button>`;
    return;
  }
  const tab=(m,label,hint)=>`<button role="tab" data-mode="${m}" aria-selected="${st.mode===m}" class="py-2.5 px-2 rounded-xl font-extrabold text-xs sm:text-sm transition flex flex-col items-center ${st.mode===m?'bg-onyx text-volt':'text-neutral-600 hover:text-onyx'}"><span>${label}</span><span class="font-mono text-[11px] font-medium opacity-90">${hint}</span></button>`;
  const rentPanel=`<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div class="p-3 rounded-xl bg-white border border-borderMuted">
        <label for="evDate" class="lbl">Pickup / event date</label>
        <input id="evDate" type="date" min="${isoLocal(new Date())}" value="${st.date}" class="w-full font-mono font-bold bg-transparent focus:outline-none">
      </div>
      <div class="p-3 rounded-xl bg-white border border-borderMuted">
        <span class="lbl">Duration</span>
        <div class="grid grid-cols-3 gap-1.5" role="group" aria-label="Days">${[1,2,3].map(n=>`<button data-days="${n}" aria-pressed="${st.days===n}" class="py-2 rounded-lg font-mono text-xs font-extrabold border transition ${st.days===n?'bg-onyx text-volt border-onyx':'bg-stoneBg border-borderMuted hover:border-onyx'}">${n} Day${n>1?'s':''}</button>`).join('')}</div>
      </div>
    </div>
    <p class="font-mono text-xs text-neutral-600">Pickup ${fmt(start)} 10 AM → return ${fmt(end)} 9 PM</p>
    <div class="p-4 rounded-2xl bg-white border border-onyx space-y-3 font-mono text-xs">
      ${row(`Base rent (${inr(it.rent)} × ${st.days} day${st.days>1?'s':''})`,inr(base))}
      ${row('Steam &amp; sneaker sanitization',inr(FEE))}
      <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-3">
        <div><div class="font-bold text-emerald-950 flex items-center gap-1"><svg class="ico text-emerald-600"><use href="#i-shield"/></svg>Refundable security deposit</div>
        <div class="text-[11px] text-emerald-800">Auto-refunded upon return check</div></div>
        <span class="font-extrabold text-emerald-950 text-sm whitespace-nowrap">${inr(it.dep)}</span>
      </div>
      <div class="pt-3 border-t border-borderMuted flex items-baseline justify-between"><span class="font-sans font-extrabold text-sm">Total payable now</span><span class="text-xl font-extrabold whitespace-nowrap">${inr(total)}</span></div>
      <p class="text-neutral-500">You actually spend ${inr(base+FEE)}; the deposit comes back.</p>
    </div>`;
  const buyPanel=`<div class="p-4 rounded-2xl bg-white border border-onyx space-y-3 font-mono text-xs">
      ${row('One-time buyout price',inr(it.buy))}
      ${row('Security deposit','<span class="text-emerald-700">₹0 · not needed</span>')}
      ${row('Doorstep delivery',fmt(deliver)+', 8 PM')}
      <div class="pt-3 border-t border-borderMuted flex items-baseline justify-between"><span class="font-sans font-extrabold text-sm">Total buyout</span><span class="text-xl font-extrabold">${inr(it.buy)}</span></div>
    </div>
    <div class="p-3 rounded-xl bg-volt/25 border border-onyx flex items-start gap-2.5 text-sm"><svg class="ico mt-0.5"><use href="#i-seal"/></svg><p class="font-medium">Condition and authenticity are verified before the seller is paid. Renting ${Math.ceil(it.buy/it.rent)}+ days costs more than buying.</p></div>`;
  $('#dBody').innerHTML=`<div class="p-5 space-y-5">
    <div class="flex gap-4 p-3.5 rounded-2xl bg-white border border-onyx">
      ${cover(it,'w-24 h-28 rounded-xl object-cover border border-borderMuted shrink-0 overflow-hidden')}
      <div class="flex flex-col justify-between">
        <div>
          <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-neutral-500"><span class="font-bold text-onyx">${esc(it.owner)}</span><span>•</span><span>${esc(it.area)}</span></div>
          <h2 id="dTitle" class="text-base font-extrabold leading-snug mt-0.5">${esc(it.title)}</h2>
        </div>
        <div class="flex flex-wrap gap-1.5 mt-2 font-mono text-[11px] font-bold">
          <span class="px-2 py-0.5 rounded bg-onyx text-volt">SIZE ${esc(it.size)}</span><span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">VERIFIED CLOSET</span>
        </div>
      </div>
    </div>
    <div class="p-1.5 rounded-2xl bg-white border border-onyx grid grid-cols-2 gap-1.5" role="tablist">
      ${tab('RENT','Rent for Event (1–3 Days)',inr(it.rent)+'/day')}${tab('BUY','Buy Outright',inr(it.buy))}
    </div>
    ${st.mode==='RENT'?rentPanel:buyPanel}
  </div>`;
  const label=st.mode==='RENT'?`Lock ${st.days}-Day Fit • ${inr(total)}`:`Buy Permanent Ownership • ${inr(it.buy)}`;
  $('#dFoot').innerHTML=`<button id="cta" class="w-full py-3.5 px-5 rounded-xl bg-volt border border-onyx font-extrabold text-sm sm:text-base shadow-[4px_4px_0_#121212] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#121212] transition flex items-center justify-center gap-2"><svg class="ico"><use href="#i-bolt"/></svg><span>${label}</span></button>`;
}
function openDrawer(id){
  st.item=items.find(i=>i.id===id);if(!st.item)return;
  Object.assign(st,{mode:'RENT',days:1,done:null,date:isoLocal(addDays(new Date(),1))});
  drawer();$('#dBody').scrollTop=0;openOv('#drawer');
}

$('#cats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(b){st.cat=b.dataset.cat;paintFilters();render()}});
$$('.quick').forEach(b=>b.addEventListener('click',()=>{st[b.dataset.quick]=!st[b.dataset.quick];paintFilters();render()}));
$$('[data-search]').forEach(inp=>inp.addEventListener('input',()=>{st.q=inp.value;$$('[data-search]').forEach(o=>{if(o!==inp)o.value=inp.value});render()}));
$('#brand').addEventListener('click',resetFilters);$('#resetBtn').addEventListener('click',resetFilters);
$('#grid').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openDrawer(Number(b.dataset.open))});
$('#dBody').addEventListener('click',e=>{
  const m=e.target.closest('[data-mode]');if(m){st.mode=m.dataset.mode;drawer();$(`[data-mode="${st.mode}"]`).focus();return}
  const d=e.target.closest('[data-days]');if(d){st.days=Number(d.dataset.days);drawer();$(`[data-days="${st.days}"]`).focus()}
});
$('#dBody').addEventListener('change',e=>{
  if(e.target.id!=='evDate')return;
  const today=isoLocal(new Date());st.date=e.target.value&&e.target.value>=today?e.target.value:today;drawer();$('#evDate').focus();
});
$('#dFoot').addEventListener('click',async e=>{
  const btn=e.target.closest('#cta');if(!btn||btn.disabled)return;
  const it=st.item,rent=st.mode==='RENT';
  const amount=rent?it.rent*st.days+FEE+it.dep:it.buy;
  const label=btn.innerHTML;
  btn.disabled=true;btn.classList.add('opacity-70');btn.querySelector('span').textContent='Opening payment…';
  try{
    const pay=await Pay.start({amount,title:`${rent?st.days+'-day rent':'Buy'}: ${it.title}`,
      notes:{item:it.title,mode:st.mode,days:String(rent?st.days:0),date:st.date,owner:it.owner}});
    Object.assign(st,{done:st.mode,code:'#FC-'+Math.floor(1000+Math.random()*9000),payId:pay.id,payMethod:pay.method,paid:amount});
    drawer();$('#dBody').scrollTop=0;
    toast(rent?`Paid ${inr(amount)} · locked for ${st.days} day${st.days>1?'s':''}`:`Paid ${inr(amount)} · it's yours`);
  }catch(err){
    toast(err.message||'Payment failed.');
    if(btn.isConnected){btn.disabled=false;btn.classList.remove('opacity-70');btn.innerHTML=label}
  }
});

$('#fCat').innerHTML=CATS.slice(1).map(c=>`<option>${c}</option>`).join('');
$('#fArea').innerHTML=AREAS.map(a=>`<option>${a}</option>`).join('');
$('#presets').innerHTML=PRESETS.map(([n,u])=>`<button type="button" data-preset="${esc(u)}" class="px-2 py-1 rounded bg-white border border-borderMuted font-mono text-[11px] hover:border-onyx">Preset: ${n}</button>`).join('');
$('#presets').addEventListener('click',e=>{const b=e.target.closest('[data-preset]');if(b)$('#fImg').value=b.dataset.preset});
$('#listBtn').addEventListener('click',()=>openOv('#listModal'));
$('#apiBtn').addEventListener('click',()=>openOv('#apiModal'));
$('#apiList').innerHTML=APIS.map(([n,d])=>`<li class="p-3 rounded-xl bg-white/5 border border-white/15"><p class="font-mono font-bold text-volt text-sm">${esc(n)}</p><p class="text-sm text-neutral-300 mt-0.5">${esc(d)}</p></li>`).join('');

$('#listForm').addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.target;$$('#listForm .inp').forEach(i=>i.classList.remove('bad'));
  const bad=[...f.querySelectorAll('input')].filter(i=>!i.checkValidity()||(i.required&&!i.value.trim()));
  const img=$('#fImg').value.trim();
  if(img&&!safeUrl(img)&&!bad.includes($('#fImg')))bad.push($('#fImg'));
  if(bad.length){bad.forEach(i=>i.classList.add('bad'));$('#fErr').textContent='Check the highlighted fields (image links must start with https://).';$('#fErr').classList.remove('hidden');bad[0].focus();return}
  $('#fErr').classList.add('hidden');
  let h=$('#fHandle').value.trim().replace(/\s+/g,'');if(!h.startsWith('@'))h='@'+h;
  const cat=$('#fCat').value;
  const it={id:Date.now(),title:$('#fTitle').value.trim(),cat,size:$('#fSize').value.trim(),area:$('#fArea').value,owner:h,cond:'10/10 FRESH',
    rent:+$('#fRent').value,dep:+$('#fDep').value,buy:+$('#fBuy').value,today:true,img,art:ART_OF[cat],mine:true};
  items.unshift(it);mine.unshift(it);
  try{localStorage.setItem('fitcheck.mine',JSON.stringify(mine))}catch(err){}
  closeOv($('#listModal'));f.reset();$('#fHandle').value=h;resetFilters();
  toast(`${it.title} is live on the feed`);
});

paintFilters();render();
