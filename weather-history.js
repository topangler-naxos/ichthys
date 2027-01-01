// Optional historical estimates for the Astrakeri–Erikoussa sea corridor.
(()=>{
const points=[
 {name:'Μέση διαδρομής',lat:39.839,lon:19.667},
 {name:'Προς Αστρακερή',lat:39.805,lon:19.740},
 {name:'Προς Ερείκουσα',lat:39.870,lon:19.600}
];
let chosen=0, memo=new Map();
const labels={wind:'Άνεμος',strength:'Ένταση',water:'Θερμοκρασία νερού',sky:'Ουρανός'};
const norm=s=>String(s||'').toLocaleUpperCase('el-GR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const compass=['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function beaufort(v){return [1,4,7,11,17,22,28,34,41,48,56,64].findIndex(x=>v<x) < 0 ? 12 : [1,4,7,11,17,22,28,34,41,48,56,64].findIndex(x=>v<x)}
function hour(s,fallback){let m=String(s||'').match(/^(\d{1,2}):(\d{2})/);return m&&+m[1]<24?+m[1]:fallback}
function nextDay(s){return new Date(Date.parse(s+'T12:00:00Z')+86400000).toISOString().slice(0,10)}
function sky(cloud,codes){
 if(codes.some(x=>x>=95))return 'ΚΑΤΑΙΓΙΔΑ';
 if(codes.some(x=>x>=61&&x<=82))return 'ΒΡΟΧΗ';
 if(codes.some(x=>x>=51&&x<=57))return 'ΨΙΛΟΒΡΟΧΟ';
 if(codes.some(x=>x===45||x===48))return 'ΟΜΙΧΛΗ';
 return cloud<15?'ΚΑΘΑΡΟΣ':cloud<45?'ΑΡΑΙΗ ΣΥΝΕΦΙΑ':'ΣΥΝΕΦΙΑ';
}
async function lookup(c,point){
 let date=c.date,start=hour(c.departure,6),end=hour(c.return,18),overnight=end<start;
 let last=overnight?nextDay(date):date;
 let common=new URLSearchParams({latitude:point.lat,longitude:point.lon,start_date:date,end_date:last,timezone:'Europe/Athens',cell_selection:'sea'});
 async function get(base,vars,extra={}){
  let q=new URLSearchParams(common);q.set('hourly',vars);for(let [k,v] of Object.entries(extra))q.set(k,v);
  let res=await fetch(base+'?'+q);if(!res.ok)throw Error('Η υπηρεσία δεν επέστρεψε στοιχεία.');return res.json();
 }
 let [w,m]=await Promise.allSettled([
  get('https://archive-api.open-meteo.com/v1/archive','wind_speed_10m,wind_direction_10m,weather_code,cloud_cover',{wind_speed_unit:'kn'}),
  get('https://marine-api.open-meteo.com/v1/marine','sea_surface_temperature')
 ]);
 function indexes(h){return (h?.time||[]).map((t,i)=>({t,i})).filter(({t})=>t>=date+'T'+String(start).padStart(2,'0')+':00'&&t<=last+'T'+String(end).padStart(2,'0')+':59').map(x=>x.i)}
 let out={},grids=[];
 if(w.status==='fulfilled'){
  let d=w.value,h=d.hourly,ids=indexes(h),speeds=ids.map(i=>h.wind_speed_10m?.[i]).filter(v=>Number.isFinite(v)&&v>=0);
  let dirs=ids.filter(i=>Number.isFinite(h.wind_direction_10m?.[i])&&Number.isFinite(h.wind_speed_10m?.[i]));
  if(speeds.length){let b=speeds.map(beaufort),lo=Math.min(...b),hi=Math.max(...b);out.strength=lo===hi?(lo===0?'ΑΠΝΟΙΑ':String(lo)):(lo===0?'ΑΠΝΟΙΑ':lo)+'-'+hi}
  if(dirs.length&&speeds.some(v=>v>=1)){
   let x=0,y=0;for(let i of dirs){let a=h.wind_direction_10m[i]*Math.PI/180,v=h.wind_speed_10m[i];x+=v*Math.cos(a);y+=v*Math.sin(a)}
   if(Math.hypot(x,y)>0.1)out.wind=compass[(Math.round((Math.atan2(y,x)*180/Math.PI+360)/45))%8];
  }else if(speeds.length)out.wind='ΑΠΝΟΙΑ';
  let clouds=ids.map(i=>h.cloud_cover?.[i]).filter(Number.isFinite),codes=ids.map(i=>h.weather_code?.[i]).filter(Number.isFinite);
  if(clouds.length)out.sky=sky(clouds.reduce((a,b)=>a+b,0)/clouds.length,codes);
  grids.push('Άνεμος/ουρανός '+d.latitude+', '+d.longitude);
 }
 if(m.status==='fulfilled'){
  let d=m.value,h=d.hourly,vals=indexes(h).map(i=>h.sea_surface_temperature?.[i]).filter(Number.isFinite);
  if(vals.length)out.water=(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1);
  grids.push('Θάλασσα '+d.latitude+', '+d.longitude);
 }
 if(!Object.keys(out).length)throw Error('Δεν βρέθηκαν διαθέσιμα ιστορικά στοιχεία για την ημερομηνία.');
 return {out,grids,start,end,overnight};
}
window.fishingWeatherRender=()=>{
 document.querySelector('#weatherHistory')?.remove();
 let t=trip(),c=t?.common;
 if(!c||!['commonEdit','common','commonVoice'].includes(mode))return;
 if(!/ΑΣΤΡΑΚΕΡ|ΕΡΕΙΚΟΥΣ|ΕΡΙΚΟΥΣ/.test(norm(c.area)))return;
 let field=fields()[index]?.[0];
 if(mode!=='commonEdit'&&!['wind','strength','water','sky'].includes(field))return;
 let anchor=app.querySelector('section');if(!anchor)return;
 let panel=document.createElement('section');panel.id='weatherHistory';
 panel.innerHTML='<details><summary>Ιστορικός καιρός · Αστρακερή–Ερείκουσα</summary><p class="muted">Εκτιμήσεις μοντέλων για επιλεγμένο θαλάσσιο σημείο. Η αναζήτηση στέλνει την ημερομηνία και τις συντεταγμένες στο Open-Meteo.</p><label>Θαλάσσιο σημείο<select id="weatherPoint"></select></label><button type="button" class="secondary" id="weatherFetch">Αναζήτηση ιστορικού καιρού</button><div id="weatherResult" aria-live="polite"></div><small class="muted">Πηγές: Open-Meteo Historical Weather και Marine. Οι τιμές μπορεί να διαφέρουν από το Simrad.</small></details>';
 anchor.before(panel);
 let select=panel.querySelector('select'),result=panel.querySelector('#weatherResult'),button=panel.querySelector('#weatherFetch');
 points.forEach((p,i)=>{let o=document.createElement('option');o.value=i;o.textContent=p.name;select.append(o)});select.value=chosen;
 select.onchange=()=>{chosen=+select.value;result.replaceChildren()};
 button.onclick=async()=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(c.date||'')||c.date>new Date().toISOString().slice(0,10)){result.textContent='Συμπλήρωσε μια παλαιότερη ημερομηνία πρώτα.';return}
  let key=JSON.stringify([c.date,c.departure,c.return,chosen]),p=points[chosen];
  button.disabled=true;select.disabled=true;result.textContent='Αναζήτηση…';
  try{
   let r=memo.get(key)||await lookup({...c},p);memo.set(key,r);
   if(!panel.isConnected)return;
   result.replaceChildren();
   let list=document.createElement('ul');
   for(let [k,v] of Object.entries(r.out)){let li=document.createElement('li');li.textContent=labels[k]+': '+(k==='water'?v.replace('.',',')+' °C':v)+(c[k]?' · υπάρχει ήδη':'');list.append(li)}
   result.append(list);
   let note=document.createElement('p');note.className='muted';note.textContent=p.name+' · '+String(r.start).padStart(2,'0')+':00–'+String(r.end).padStart(2,'0')+':00'+(r.overnight?' (επόμενη ημέρα)':'')+' · '+r.grids.join(' / ');result.append(note);
   let apply=document.createElement('button');apply.type='button';apply.textContent='Συμπλήρωση μόνο των κενών';result.append(apply);
   apply.onclick=()=>{
    let active=trip()?.common;if(active!==c)return;
    for(let [k,v] of Object.entries(r.out))if(!String(c[k]??'').trim())c[k]=v;
    save();render();
   };
  }catch(e){if(panel.isConnected)result.textContent='Η αναζήτηση δεν ολοκληρώθηκε. Έλεγξε τη σύνδεση ή δοκίμασε αργότερα.'}
  finally{button.disabled=false;select.disabled=false}
 };
};
window.fishingWeatherRender();
})();
