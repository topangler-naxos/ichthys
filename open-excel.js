// Κουμπί στην αρχική που ανοίγει το Excel του OneDrive.
(()=>{
 const app=document.getElementById('app'),KEY='ichthysBookUrl';
 const path='https://graph.microsoft.com/v1.0/me/drive/root:/'+encodeURIComponent('Ημερολόγιο Αλιείας ΙΧΘΥΣ.xlsm')+'?$select=webUrl';
 let url='',busy=false,asked=false;
 try{url=localStorage.getItem(KEY)||''}catch{}
 const valid=u=>typeof u==='string'&&u.startsWith('https://');
 async function lookup(){
  if(busy||!navigator.onLine)return;busy=true;
  try{
   const access=await window.sandApp.getToken();if(!access)return;
   const r=await fetch(path,{headers:{Authorization:'Bearer '+access},cache:'no-store'});if(!r.ok)return;
   const u=(await r.json()).webUrl;if(!valid(u))return;
   url=u;try{localStorage.setItem(KEY,u)}catch{}
   const a=app.querySelector('.xlsBtn');if(a)a.href=u;
  }catch{}finally{busy=false}
 }
 function paint(){
  if(document.body.dataset.page!=='home'){asked=false;return}
  const home=app.querySelector('.sandExactHome');if(!home)return;
  if(!home.querySelector('.xlsBtn')){
   const a=document.createElement('a');a.className='xlsBtn';a.textContent='Άνοιγμα Excel';a.target='_blank';a.rel='noopener';
   if(valid(url))a.href=url;else a.href='#';
   a.addEventListener('click',e=>{
    if(valid(url))return;
    e.preventDefault();lookup();
    a.textContent='Συνδέσου στο OneDrive και ξαναπάτα';setTimeout(()=>{a.textContent='Άνοιγμα Excel'},3000);
   });
   home.append(a);
  }
  if(!asked){asked=true;lookup()}
 }
 new MutationObserver(paint).observe(app,{childList:true,subtree:true});
 paint();
})();
