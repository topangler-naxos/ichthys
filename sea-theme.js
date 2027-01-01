// Βυθός: colours the buttons in turn and shows the last trip on the home page.
(()=>{
 const app=document.getElementById('app');if(!app)return;
 const num=v=>{const n=Number(String(v??'').trim().replace(',','.'));return String(v??'').trim()!==''&&Number.isFinite(n)?n:null};
 function lastTrip(){
  const list=(window.sandApp?.getTrips()||[]).filter(t=>/^\d{4}-\d{2}-\d{2}$/.test(t.common?.date||'')&&(t.catches||[]).some(c=>num(c.weight)!==null));
  return list.reduce((best,t)=>!best||t.common.date>best.common.date?t:best,null);
 }
 function paint(){
  if(document.body.dataset.page==='home'){
   const brand=app.querySelector('.brand');
   if(brand&&!brand.querySelector('.seaSub'))brand.insertAdjacentHTML('beforeend','<div class="seaSub">ΗΜΕΡΟΛΟΓΙΟ ΑΛΙΕΙΑΣ</div>');
   const home=app.querySelector('.sandExactHome'),t=home&&!home.querySelector('.seaLast')&&lastTrip();
   if(t){
    let kg=0,value=0,priced=false;
    for(const c of t.catches){const w=num(c.weight),p=num(c.price);kg+=w||0;if(w!==null&&p!==null){value+=w*p;priced=true}}
    const card=document.createElement('div');card.className='seaLast';
    const title=document.createElement('small'),row=document.createElement('div');
    const [,m,d]=t.common.date.split('-');
    title.textContent=['Τελευταία εξόρμηση',Number(d)+'/'+Number(m),t.common.area].filter(Boolean).join(' · ');
    for(const text of [kg.toLocaleString('el-GR',{maximumFractionDigits:1})+' κιλά',priced?Math.round(value).toLocaleString('el-GR')+' €':'']){const b=document.createElement('b');b.textContent=text;row.append(b)}
    card.append(title,row);home.append(card);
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
