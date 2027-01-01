// Βυθός: colours the buttons in turn and shows the last trip on the home page.
(()=>{
 const app=document.getElementById('app');if(!app)return;
 const num=v=>{const n=Number(String(v??'').trim().replace(',','.'));return String(v??'').trim()!==''&&Number.isFinite(n)?n:null};
 function lastTrip(){
  const list=(window.sandApp?.getTrips()||[]).filter(t=>/^\d{4}-\d{2}-\d{2}$/.test(t.common?.date||'')&&(t.catches||[]).some(c=>num(c.weight)!==null));
  return list.reduce((best,t)=>!best||t.common.date>best.common.date?t:best,null);
 }
 function paint(){
  const page=document.body.dataset.page;
  if(page==='home'){
   const brand=app.querySelector('.brand');
   if(brand&&!brand.querySelector('.seaSub'))brand.insertAdjacentHTML('beforeend','<div class="seaSub">ΗΜΕΡΟΛΟΓΙΟ ΑΛΙΕΙΑΣ</div>');
  }
  // Η τελευταία εξόρμηση φαίνεται στη σελίδα της καταχώρησης, όχι στην αρχική.
  if(page==='common'||page==='commonVoice'){
   const t=!app.querySelector('.seaLast')&&lastTrip();
   if(t){
    let kg=0,value=0,priced=false;
    for(const c of t.catches){const w=num(c.weight),p=num(c.price);kg+=w||0;if(w!==null&&p!==null){value+=w*p;priced=true}}
    const card=document.createElement('div');card.className='seaLast';
    const title=document.createElement('small'),row=document.createElement('div');
    const [,m,d]=t.common.date.split('-');
    title.textContent=['Τελευταία εξόρμηση',Number(d)+'/'+Number(m)+'/'+t.common.date.slice(0,4),t.common.area,t.excelSource?'από Excel':'μόνο στο κινητό'].filter(Boolean).join(' · ');
    for(const text of [kg.toLocaleString('el-GR',{maximumFractionDigits:1})+' κιλά',priced?Math.round(value).toLocaleString('el-GR')+' €':'']){const b=document.createElement('b');b.textContent=text;row.append(b)}
    card.append(title,row);app.append(card);
   }
  }
  let k=0;
  for(const b of app.querySelectorAll('button.secondary')){
   if(b.closest('.sandNav,.sandPeriod,.sandExactHome'))continue;
   const hue=String(k++%5);if(b.dataset.hue!==hue)b.dataset.hue=hue;
  }
 }
 new MutationObserver(paint).observe(app,{childList:true,subtree:true});
 paint();
})();
// Σύρσιμο δεξιά/αριστερά αλλάζει καρτέλα, με τη σειρά της κάτω μπάρας.
(()=>{
 const PAGES=['home','allTrips','stats','settings'];let start=null;
 const blocked=el=>{
  if(el.closest?.('input,textarea,select,dialog,[contenteditable]'))return true;
  for(;el&&el!==document.body;el=el.parentElement)if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true;
  return false;
 };
 addEventListener('touchstart',e=>{const t=e.touches[0];start=e.touches.length===1&&!blocked(e.target)&&t.clientX>24&&t.clientX<innerWidth-24?{x:t.clientX,y:t.clientY,at:Date.now()}:null},{passive:true});
 addEventListener('touchcancel',()=>{start=null},{passive:true});
 addEventListener('touchend',e=>{
  const s=start;start=null;if(!s||document.querySelector('dialog[open]'))return;
  const t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
  if(Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(dy)||Date.now()-s.at>700)return;
  const i=PAGES.indexOf(document.body.dataset.page),next=PAGES[i+(dx<0?1:-1)];
  if(i>=0&&next)window.sandApp?.go(next);
 },{passive:true});
})();
