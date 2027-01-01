(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=v=>{if(v===null||v===undefined||String(v).trim()==='')return null;let n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
 const fmt=(n,d=1)=>n.toLocaleString('el-GR',{maximumFractionDigits:d});
 const money=n=>n.toLocaleString('el-GR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
 const months=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat('el-GR',{month:'short'}).format(new Date(2026,i,1)).replace('.',''));
 const fullMonth=(y,m)=>new Intl.DateTimeFormat('el-GR',{month:'long',year:'numeric'}).format(new Date(y,m,1));
 let period='month',year=new Date().getFullYear(),month=new Date().getMonth(),data=null,state='idle',request=0,source='';
 const icons={
  fish:'<path d="M3 12c5-7 12-7 17 0-5 7-12 7-17 0zM3 12l-2-5v10z"/><circle cx="16" cy="11" r="1"/>',
  value:'<ellipse cx="9" cy="6" rx="6" ry="3"/><path d="M3 6v5c0 2 3 3 6 3M15 6v3M3 11v5c0 2 3 3 6 3"/><ellipse cx="16" cy="13" rx="5" ry="2.5"/><path d="M11 13v5c0 3 10 3 10 0v-5"/>',
  expense:'<path d="M4 21V4h11v17M3 21h14M7 7h5v5H7zM15 10h2l3 3v5a2 2 0 0 1-4 0v-3"/>'
 };
 const icon=k=>'<svg class="sandIcon" viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
 function range(){
  let m=period==='year'?0:period==='quarter'?Math.floor(month/3)*3:month;
  let count=period==='year'?12:period==='quarter'?3:1;
  return {start:new Date(year,m,1),end:new Date(year,m+count,1),m,count};
 }

 function chartData(rows,r){
  if(period==='month'){
   const n=new Date(year,r.m+1,0).getDate();
   return Array.from({length:Math.ceil(n/7)},(_,i)=>{
    const first=i*7+1,last=Math.min(n,first+6);
    return {label:first+'–'+last,value:rows.filter(t=>{let day=Number(t.common.date.slice(8,10));return day>=first&&day<=last}).reduce((a,t)=>a+weights(t),0)};
   });
  }
  return Array.from({length:r.count},(_,i)=>({label:months[r.m+i],value:rows.filter(t=>Number(t.common.date.slice(5,7))===r.m+i+1).reduce((a,t)=>a+weights(t),0)}));
 }
 function chart(bars,title){
  const w=360,h=216,left=43,right=8,top=12,bottom=30,ph=h-top-bottom,pw=w-left-right;
  const raw=Math.max(0,...bars.map(b=>b.value)),target=raw>0?raw/4:1;
  const power=Math.pow(10,Math.floor(Math.log10(target))),step=([1,2,2.5,5,10].find(n=>n*power>=target)||10)*power,max=step*4;
  let svg='';
  for(let i=0;i<=4;i++){
   let y=top+ph*i/4;
   svg+='<line x1="'+left+'" y1="'+y+'" x2="'+(w-right)+'" y2="'+y+'" stroke="#cbd7dc" stroke-width="1"/><text x="'+(left-7)+'" y="'+(y+4)+'" text-anchor="end" class="axisLabel">'+esc(fmt(max-step*i,2))+'</text>';
  }
  let slot=pw/bars.length,bw=Math.min(38,slot*.68);
  bars.forEach((b,i)=>{
   let x=left+slot*(i+.5),bh=ph*Math.max(0,b.value)/max,y=top+ph-bh;
   if(bh>0)svg+='<rect x="'+(x-bw/2)+'" y="'+y+'" width="'+bw+'" height="'+bh+'" rx="3" fill="#508d89"><title>'+esc(b.label+': '+fmt(b.value,3)+' κιλά')+'</title></rect>';
   svg+='<text x="'+x+'" y="'+(h-10)+'" text-anchor="middle" class="axisLabel">'+esc(b.label)+'</text>';
  });
  const description=bars.map(b=>b.label+': '+fmt(b.value,3)+' κιλά').join(', ');
  return '<svg class="statsSvg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(title+'. '+description)+'">'+svg+'</svg>';
 }
 const weights=t=>(t.catches||[]).reduce((a,c)=>a+(number(c.weight)||0),0);
 function rowsFor(r){return (data||[]).filter(t=>{let d=t.common?.date;if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return false;let key=d.slice(0,7),lo=r.start.getFullYear()+'-'+String(r.start.getMonth()+1).padStart(2,'0'),hi=r.end.getFullYear()+'-'+String(r.end.getMonth()+1).padStart(2,'0');return key>=lo&&key<hi})}

 function statsContent(){
  const r=range(),rows=rowsFor(r),kg=rows.reduce((a,t)=>a+weights(t),0);
  let value=0,priced=0,unpriced=0;
  for(const t of rows)for(const c of t.catches||[]){let w=number(c.weight),p=number(c.price);if(w!==null&&p!==null){value+=w*p;priced++}else if(w)unpriced++}
  let expenses=0,expenseKnown=0;
  for(const t of rows)if(t.metrics?.expenseCells){expenses+=t.metrics.expense;expenseKnown++}
  const title=period==='year'?String(year):period==='quarter'?('Τρίμηνο '+(Math.floor(month/3)+1)+' · '+year):fullMonth(year,month);
  const kpi=(ic,label,value)=>'<div class="sandKpi">'+icon(ic)+'<span>'+label+'</span><strong>'+value+'</strong></div>';
  const euro=n=>n.toLocaleString('el-GR',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2});
  return '<div class="sandPeriod" role="group" aria-label="Περίοδος">'+[['month','Μήνας'],['quarter','Τρίμηνο'],['year','Έτος']].map(([k,l])=>'<button type="button" aria-haspopup="dialog" title="Επιλογή περιόδου" data-stats-period="'+k+'" aria-pressed="'+(period===k)+'">'+l+'</button>').join('')+'</div>'+
   '<section class="sandChart"><h2>Αλιεύματα (κιλά)</h2>'+chart(chartData(rows,r),title)+
   ''+
   (!rows.length?'<p class="muted">Δεν υπάρχουν καταχωρήσεις για αυτή την περίοδο.</p>':'')+'</section>'+
   '<div class="sandKpis">'+kpi('fish','Κιλά',fmt(kg,3))+kpi('value','Αξία',priced?euro(value):'—')+kpi('expense','Έξοδα',expenseKnown?euro(expenses):'—')+'</div>'+
   '<p class="sandSource" role="status">'+esc(title+' · '+(source||''))+'</p>'+
   '<section><h2>Σύνοψη</h2><p>'+rows.length+' εξορμήσεις · '+rows.reduce((a,t)=>a+(t.catches?.length||0),0)+' αλιεύματα</p>'+
   (unpriced?'<p class="muted">Η αξία περιλαμβάνει μόνο αλιεύματα με βάρος και τιμή.</p>':'')+
   (expenseKnown<rows.length?'<p class="muted">Τα έξοδα εμφανίζονται για τις εξορμήσεις με διαθέσιμα ποσά στο Excel.</p>':'')+
   '<button type="button" class="secondary" data-stats-refresh>Ανανέωση από OneDrive</button></section>';
 }
 function paint(){
  const el=document.querySelector('#sandStatsContent');if(!el)return;
  if(state==='loading'){el.innerHTML='<section><p role="status">Ανάγνωση στατιστικών από OneDrive…</p></section>';return}
  if(state==='error'&&!data){el.innerHTML='<section><p role="status">Σύνδεσε το OneDrive για να εμφανιστούν τα στατιστικά.</p><button type="button" data-sand-connect>Σύνδεση Microsoft</button><button type="button" class="secondary" data-stats-refresh>Νέα προσπάθεια</button></section>';return}
  el.innerHTML=statsContent();
  if(state==='error')el.insertAdjacentHTML('afterbegin','<section><p role="status">Δεν ήταν δυνατή η ανάγνωση του OneDrive. '+(data?'Εμφανίζονται διαθέσιμα τοπικά στοιχεία.':'Συνδέσου για να εμφανιστούν τα στοιχεία.')+'</p><button type="button" data-sand-connect>Σύνδεση Microsoft</button></section>');
 }
 window.sandStatsMarkup=()=>'<div class="sandPageHeading"><h1>Στατιστικά</h1></div><div id="sandStatsContent"></div>';
 // Φορτώνουν μία φορά και μένουν. Ξανακατεβαίνει το Excel μόνο αν άλλαξε στο OneDrive.
 let tag='',running=null;
 async function fetchStats(force){
  // Ό,τι διάβασε η εφαρμογή στο άνοιγμα δείχνεται αμέσως.
  const cached=window.fishingCachedBook?.();
  if(!force&&!data&&cached?.trips?.length){data=cached.trips;tag=cached.cloudTag||'';source='Στοιχεία από το Excel στο OneDrive';state='ready'}
  let id=++request;if(!data)state='loading';paint();
  try{
   const access=await window.sandApp.getToken();if(!access)throw Error('login');
   const root='https://graph.microsoft.com/v1.0/me/drive',name='Ημερολόγιο Αλιείας ΙΧΘΥΣ.xlsm';
   const get=async u=>{let r=await fetch(u,{headers:{Authorization:'Bearer '+access},cache:'no-store'});if(!r.ok)throw Error('OneDrive');return r};
   let meta=await(await get(root+'/root:/'+encodeURIComponent(name))).json();
   if(!force&&tag&&tag===meta.eTag&&state==='ready')return;
   // Αν η εφαρμογή έχει ήδη διαβάσει αυτή την έκδοση του Excel, δεν ξανακατεβαίνει.
   let book=window.fishingCachedBook?.();
   if(force||!book||book.cloudTag!==meta.eTag){
    let blob=await(await get(root+'/items/'+encodeURIComponent(meta.id)+'/content')).arrayBuffer();
    book=await window.fishingReadCloudBook(new File([blob],'current.xlsm'));
   }
   if(id!==request)return;data=book.trips;tag=meta.eTag;source='Στοιχεία από το Excel στο OneDrive';state='ready';
  }catch{
   if(id!==request)return;
   if(!tag){let local=window.sandApp.getTrips().filter(t=>!t.excelSource);data=local.length?local:null;source=local.length?'Τοπικές εγγραφές · χωρίς επιβεβαίωση OneDrive':''}
   state='error';
  }
  paint();
 }
 window.sandLoadStats=force=>{
  paint();
  if(force===true)return running=fetchStats(true).finally(()=>running=null);
  return running||(running=fetchStats(false).finally(()=>running=null));
 };
 window.sandWizardSummary=(t,mode)=>{
  if(!t||!['common','catch','expenses'].includes(mode))return '';
  const c=t.catches?.at(-1);if(!c||!c.species&&!c.weight)return '';
  return '<section class="sandSummary"><h3>Αλίευμα '+t.catches.length+'</h3>'+
   (c.species?'<div><span>Είδος</span><strong>'+esc(c.species)+'</strong></div>':'')+
   (c.weight?'<div><span>Βάρος</span><strong>'+esc(c.weight)+' κιλά</strong></div>':'')+'</section>';
 };


 function openPeriodPicker(kind){
  const dialog=document.createElement('dialog');dialog.className='statsDialog';
  const fullMonths=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat('el-GR',{month:'long'}).format(new Date(2026,i,1)));
  const years=[...new Set([new Date().getFullYear(),year,...(data||[]).map(t=>Number(t.common?.date?.slice(0,4))).filter(y=>y>=1900&&y<=9998)])].sort((a,b)=>b-a);
  dialog.innerHTML='<form method="dialog"><h2>Επιλογή περιόδου</h2>'+
   (kind==='month'?'<label>Μήνας<select name="month">'+fullMonths.map((m,i)=>'<option value="'+i+'"'+(month===i?' selected':'')+'>'+esc(m)+'</option>').join('')+'</select></label>':
    kind==='quarter'?'<label>Τρίμηνο<select name="quarter">'+Array.from({length:4},(_,i)=>'<option value="'+i+'"'+(Math.floor(month/3)===i?' selected':'')+'>'+(i+1)+'ο τρίμηνο</option>').join('')+'</select></label>':'')+
   '<label>Έτος<input name="year" type="number" inputmode="numeric" min="1900" max="9998" step="1" required list="statsYears" value="'+year+'"><datalist id="statsYears">'+years.map(y=>'<option value="'+y+'"></option>').join('')+'</datalist></label>'+
   '<div class="statsDialogActions"><button type="button" data-stats-cancel>Άκυρο</button><button type="submit">Εμφάνιση</button></div></form>';
  document.body.appendChild(dialog);
  dialog.querySelector('[data-stats-cancel]').onclick=()=>{dialog.close();dialog.remove()};
  dialog.querySelector('form').onsubmit=e=>{
   e.preventDefault();const f=new FormData(e.target),y=Number(f.get('year'));
   if(!Number.isInteger(y)||y<1900||y>9998)return;
   year=y;if(kind==='month')month=Number(f.get('month'));if(kind==='quarter')month=Number(f.get('quarter'))*3;
   period=kind;dialog.close();dialog.remove();paint();
  };
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 }
 document.addEventListener('click',async e=>{
  let b=e.target.closest?.('[data-sand-page],[data-stats-period],[data-stats-shift],[data-stats-refresh],[data-sand-connect]');
  if(!b)return;
  if(b.dataset.sandPage){window.sandApp.go(b.dataset.sandPage);return}
  if(b.dataset.statsPeriod){openPeriodPicker(b.dataset.statsPeriod);return}
  if(b.dataset.statsShift){let delta=Number(b.dataset.statsShift)*(period==='year'?12:period==='quarter'?3:1);let d=new Date(year,month+delta,1);year=d.getFullYear();month=d.getMonth();paint();return}
  if(b.hasAttribute('data-stats-refresh')){data=null;tag='';window.sandLoadStats(true);return}
  if(b.hasAttribute('data-sand-connect')){b.disabled=true;try{await window.sandApp.connect();if(document.querySelector('#sandStatsContent'))await window.sandLoadStats();else window.fishingCheckHealth?.(true)}catch(err){alert('Η σύνδεση Microsoft δεν ολοκληρώθηκε.')}finally{b.disabled=false}}
 });
})();
