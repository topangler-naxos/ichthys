// Guided voice editing of a current-year trip in the live workbook.
(()=>{
const KEY='ichthys-voice-edits-v58';
const fields={
 date:['Ημερομηνία','ημερομηνία'],departure:['Αναχώρηση','αναχώρηση','ώρα αναχώρησης'],
 return:['Επιστροφή','επιστροφή','ώρα επιστροφής'],area:['Περιοχή','περιοχή'],
 miles:['Μίλια','μίλια'],wind:['Άνεμος','άνεμος'],strength:['Ένταση ανέμου','ένταση ανέμου'],
 water:['Θερμοκρασία νερού','θερμοκρασία νερού'],sky:['Ουρανός','ουρανός'],moon:['Σελήνη','σελήνη'],
 fuel:['Βενζίνη','βενζίνη','καύσιμο'],auxFuel:['Βοηθητική μηχανή','βοηθητική μηχανή'],
 fuelPrice:['Τιμή καυσίμου','τιμή καυσίμου'],baitCost:['Έξοδο δολώματος','έξοδο δολώματος'],
 species:['Είδος','είδος'],weight:['Βάρος','βάρος','κιλά'],time:['Ώρα αλιεύματος','ώρα αλιεύματος'],
 technique:['Τεχνική','τεχνική'],bait:['Δόλωμα','δόλωμα'],price:['Τιμή ανά κιλό','τιμή','τιμή ανά κιλό'],
 sale:['Πώληση','πώληση']
};
const commonKeys=['date','departure','return','area','miles','wind','strength','water','sky','moon','fuel','auxFuel','fuelPrice','baitCost'];
const catchKeys=['species','weight','time','technique','bait','price','sale'];
const numeric=new Set(['miles','water','fuel','auxFuel','fuelPrice','baitCost','weight','price']);
const times=new Set(['departure','return','time']);
const norm=s=>String(s??'').toLocaleLowerCase('el-GR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ς/g,'σ').replace(/[.!?;]+$/,'').trim();
const clone=x=>JSON.parse(JSON.stringify(x));
const year=()=>String(new Date().getFullYear());
const fmt=d=>String(d||'').split('-').reverse().join('/');
let resolving=false,pendingTyped=Promise.resolve();
let catchHistory=[];let dialog,stage='date',fresh=[],draft=null,selected=-1,field=null,scope='common',rec=null,epoch=0,auto=false,initialDate='',loading=false;
function readDrafts(){try{return JSON.parse(window.fishingStorage.getItem(KEY)||'{}')}catch{return {}}}
function pendingDates(){
 return Object.entries(readDrafts()).filter(([,d])=>d?.trip&&d?.base&&(d.pendingUpload||JSON.stringify(d.base)!==JSON.stringify(d.trip))).map(([date])=>date)
}
function removePendingDates(dates){
 const all=readDrafts(),pending=new Set(pendingDates()),removed=[];
 for(const date of dates)if(pending.has(date)&&Object.hasOwn(all,date)){delete all[date];removed.push(date)}
 if(removed.length)window.fishingStorage.setItem(KEY,JSON.stringify(all));
 return removed
}
window.fishingRenderPendingReset=function(){
 const panel=document.querySelector('#voicePendingReset');if(!panel)return;
 const dates=pendingDates().sort();panel.replaceChildren();
 if(!dates.length)return;
 const details=el('details');details.append(el('summary','Εκκαθάριση εκκρεμών διορθώσεων ('+dates.length+')'));
 details.append(el('p','Αν έχεις ήδη περάσει τις αλλαγές στο Excel, επίλεξε τις ημερομηνίες που θέλεις να αφαιρέσεις από τις εκκρεμότητες. Το Excel δεν θα αλλάξει.'));
 const boxes=dates.map(date=>{
  let label=el('label'),check=el('input');check.type='checkbox';check.value=date;check.style.cssText='width:24px;height:24px;flex:none;margin:0 10px 0 0';
  label.style.cssText='display:flex;align-items:center;padding:8px 0';label.append(check,document.createTextNode(fmt(date)));details.append(label);return check
 });
 const pick=button('Εκκαθάριση επιλεγμένων',()=>reset(boxes.filter(c=>c.checked).map(c=>c.value)));
 details.append(pick,button('Εκκαθάριση όλων των εκκρεμοτήτων',()=>reset(dates)));panel.append(details);
 function reset(selected){
  if(!selected.length){alert('Επίλεξε τουλάχιστον μία ημερομηνία.');return}
  if(stage==='saving'||resolving||dialog?.open){alert('Κλείσε πρώτα τη φωνητική διόρθωση ή περίμενε να ολοκληρωθεί η αποθήκευση.');return}
  if(!confirm('Να αφαιρεθούν οι εκκρεμείς τοπικές διορθώσεις για '+selected.map(fmt).join(', ')+'; Οι εγγραφές στο Excel δεν θα αλλάξουν.'))return;
  try{
   removePendingDates(selected);
   const stillPending=pendingDates();
   if(selected.some(d=>stillPending.includes(d)))throw Error('pending');
   window.fishingRenderPendingReset();
   const health=document.querySelector('#syncHealth');if(health)health.textContent='Οι επιλεγμένες εκκρεμότητες εκκαθαρίστηκαν.';
   if(!window.voicePendingStatus())window.fishingCheckHealth?.(true);
  }catch{alert('Δεν ολοκληρώθηκε η εκκαθάριση. Δοκίμασε ξανά.')}
 }
};
window.voicePendingStatus=function(el=document.querySelector('#syncHealth')){
 if(!el)return false;
 let dates=pendingDates();
 if(!dates.length)return false;
 el.textContent=stage==='saving'?'Η φωνητική διόρθωση περιμένει επιβεβαίωση από το OneDrive.':'Εκκρεμεί φωνητική διόρθωση στη συσκευή · '+dates.map(fmt).join(', ');
 return true
};
function persist(){if(!draft)return;const all=readDrafts();all[draft.base.common.date]=draft;window.fishingStorage.setItem(KEY,JSON.stringify(all));if(!window.voicePendingStatus())window.fishingCheckHealth?.(true)}
function forget(){if(!draft)return;const all=readDrafts();delete all[draft.base.common.date];window.fishingStorage.setItem(KEY,JSON.stringify(all));if(!window.voicePendingStatus())window.fishingCheckHealth?.(true)}
function el(tag,txt){let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e}
function stop(){auto=false;epoch++;if(rec){let r=rec;rec=null;r.onend=null;r.onresult=null;r.onerror=null;try{r.abort()}catch{}}window.speechSynthesis?.cancel()}
function message(t){if(dialog)dialog.querySelector('[data-v-status]').textContent=t}
function button(text,fn){let b=el('button',text);b.type='button';b.className='secondary';b.onclick=fn;return b}
function mount(){
 if(dialog?.isConnected)return;
 dialog=el('dialog');dialog.id='voiceEditDialog';dialog.style.cssText='width:min(94vw,560px);max-height:88vh;overflow:auto;border:1px solid #a9c1de;border-radius:20px;padding:20px;color:#193653;background:#f8fbff';
 dialog.innerHTML='<h2>🎙 Φωνητική διόρθωση</h2><p data-v-status aria-live="polite"></p><div data-v-body></div><div data-v-actions></div>';
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});document.body.append(dialog);
}
async function close(){
 if(stage==='saving'||resolving)return;
 stop();
 if(!draft){dialog?.close();return}
 const current=draft;
 await pendingTyped;
 if(draft!==current||stage==='saving'||resolving)return;
 const changed=current.pendingUpload||JSON.stringify(current.base)!==JSON.stringify(current.trip);
 if(changed)persist();else forget();
 draft=null;adding=false;selected=-1;field=null;scope='common';stage='date';
 draw();dialog.scrollTop=0;
 message(changed?'Οι αλλαγές έμειναν στη συσκευή. Επίλεξε ημερομηνία.':'Πες την ημερομηνία της εξόρμησης ή διάλεξέ την από τη λίστα.');
}
function panel(){let b=dialog.querySelector('[data-v-body]'),a=dialog.querySelector('[data-v-actions]');b.replaceChildren();a.replaceChildren();return [b,a]}
function controls(a,listen=true){
 if(listen)a.append(button(auto?'⏸ Παύση μικροφώνου':'🎙 Μίλα',()=>{if(auto){stop();message('Το μικρόφωνο σταμάτησε.');draw()}else{auto=true;draw();listenNow()}}));
 a.append(button('Κλείσιμο',close));
}
function prompt(text){
 message(text);
 if(!auto)return;
 const g=++epoch;
 if(rec){let r=rec;rec=null;r.onend=null;r.onresult=null;try{r.abort()}catch{}}
 const resume=()=>{if(auto&&epoch===g&&dialog.open)listenNow()};
 if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
  try{window.speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.lang='el-GR';
   let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(watch);resume()};
   u.onend=finish;u.onerror=finish;let watch=setTimeout(finish,8000);window.speechSynthesis.speak(u);return;
  }catch{}
 }
 setTimeout(resume,150);
}
function listenNow(){
 if(!auto||!dialog?.open||rec)return;
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){stop();message('Η φωνή δεν υποστηρίζεται εδώ. Χρησιμοποίησε Chrome ή Edge.');draw();return}
 let r=new Speech(),used=false,timer=null,last='';rec=r;r.lang='el-GR';r.continuous=false;r.interimResults=true;
 const accept=raw=>{
  if(used||rec!==r||!auto)return;used=true;clearTimeout(timer);rec=null;r.onend=null;r.onresult=null;try{r.abort()}catch{}
  handle(raw);
 };
 r.onresult=e=>{holdDisplay();
  for(let i=e.resultIndex;i<e.results.length;i++){
   let x=e.results[i],raw=x[0].transcript.trim();if(!raw)continue;
   message('Άκουσα «'+raw+'»');
   if(x.isFinal){accept(raw);return}
   if(raw!==last){last=raw;clearTimeout(timer);timer=setTimeout(()=>accept(raw),stage==='date'||stage==='confirm'||stage==='review'?1500:2200)}
  }
 };
 r.onerror=e=>{clearTimeout(timer);if(rec!==r)return;
  if(['not-allowed','service-not-allowed','audio-capture','network'].includes(e.error)){stop();message('Το μικρόφωνο ή η υπηρεσία φωνής δεν είναι διαθέσιμη ('+e.error+').');draw()}
 };
 r.onend=()=>{if(rec!==r)return;if(last&&!used){accept(last);return}rec=null;clearTimeout(timer);if(auto)setTimeout(listenNow,500)};
 try{holdDisplay();r.start()}catch{rec=null;stop();message('Δεν ξεκίνησε το μικρόφωνο.');draw()}
}
async function loadBook(){
 if(loading)return;loading=true;let [b,a]=panel();message('Ανάγνωση του τρέχοντος Excel από OneDrive…');
 try{
  let access;try{access=await token()}catch{}
  if(!access){b.append(button('Σύνδεση Microsoft',async()=>{try{await connect();await loadBook()}catch(e){message(e.message)}}));controls(a,false);message('Συνδέσου στο OneDrive για να βρεις τις εξορμήσεις.');return}
  const graph='https://graph.microsoft.com/v1.0/me/drive',name='Ημερολόγιο Αλιείας ΙΧΘΥΣ.xlsm';
  const get=async u=>{let r=await fetch(u,{headers:{Authorization:'Bearer '+access},cache:'no-store'});if(!r.ok)throw Error('OneDrive ('+r.status+').');return r};
  let meta=await(await get(graph+'/root:/'+encodeURIComponent(name))).json();
  let bytes=await(await get(graph+'/items/'+encodeURIComponent(meta.id)+'/content')).arrayBuffer();
  let bookNow=await window.fishingReadCloudBook(new File([bytes],'current.xlsm'));
  catchHistory=bookNow.trips;fresh=bookNow.trips.filter(t=>t.common.date?.startsWith(year()+'-')).sort((a,b)=>b.common.date.localeCompare(a.common.date));
  if(initialDate){let d=initialDate;initialDate='';chooseDate(d);return}
  stage='date';draw();prompt('Πες την ημερομηνία της εξόρμησης.');
 }catch(e){message('Δεν διαβάστηκε το Excel. '+(e.message||''));b.append(button('Νέα προσπάθεια',loadBook));controls(a,false)}
 finally{loading=false}
}
let pending=null,waiting=null;
function chooseDate(d){
 pending=waiting=null;
 if(!d?.startsWith(year()+'-')){stage='date';draw();prompt('Επίλεξε ημερομηνία του τρέχοντος έτους.');return}
 const source=fresh.find(t=>t.common.date===d);
 if(!source){stage='date';draw();prompt('Δεν βρέθηκε εξόρμηση σε αυτή την ημερομηνία. Πες άλλη ημερομηνία.');return}
 const saved=readDrafts()[d];
 if(saved){draft=saved}else{
  let base=clone(source);base.id='voice-'+uid();draft={base,trip:clone(base)};
 }
 selected=-1;scope='common';field=null;stage='field';persist();draw();
 prompt('Εξόρμηση '+fmt(d)+'. Πες πεδίο, αλίευμα και αριθμό, προσθήκη αλιεύματος ή αποθήκευση.');
}
function setField(k,which='common'){
 if(which==='catch'&&selected<0){
  if(!draft.trip.catches.length){prompt('Πες προσθήκη αλιεύματος.');return}
  selected=0;
 }
 field=k;scope=which;stage='value';draw();prompt(fields[k][0]+'. Πες τη νέα τιμή.');
}
function addCatch(){
 draft.trip.catches.push(window.fishingFillCatch(draft.trip,{id:uid(),overrides:{}},[...fresh,...catchHistory.filter(x=>!x.common.date?.startsWith(year()+'-'))].filter(x=>x.common.date&&x.common.date<draft.trip.common.date)));
 selected=draft.trip.catches.length-1;persist();setField('species','catch');adding=true;
}
let adding=false,addIndex=0;
function nextAddedField(){
 let order=['species','weight','time','technique','bait','price','sale'];
 addIndex=order.indexOf(field)+1;
 if(addIndex<order.length){setField(order[addIndex],'catch');return}
 adding=false;stage='field';draw();prompt('Καταχωρήθηκε. Πες άλλο πεδίο ή αποθήκευση.');
}
// whole sentence: several fields at once, shown for review before they change anything
const extraNames={strength:['ενταση'],water:['θερμοκρασια','νερο'],fuel:['καυσιμα'],baitCost:['δολωματα εξοδο'],time:['ωρα']};
function named(raw,keys){
 const words=String(raw).replace(/(?<!\d)[.,;!?]|[.,;!?](?!\d)/g,' ').trim().split(/\s+/),w=words.map(norm),marks=[];
 const forms=keys.flatMap(k=>[...fields[k].slice(1),...(extraNames[k]||[])].map(f=>[k,norm(f).split(' ')])).sort((a,b)=>b[1].length-a[1].length);
 for(let i=0;i<w.length;){const hit=forms.find(([,f])=>f.every((x,j)=>w[i+j]===x));if(hit){marks.push({k:hit[0],at:i,from:i+hit[1].length});i+=hit[1].length}else i++}
 const values={};
 marks.forEach((m,i)=>{const text=words.slice(m.from,marks[i+1]?.at??words.length).filter((x,j,a)=>!(norm(x)==='και'&&(j===0||j===a.length-1))).join(' ');if(!text)return;
  let v=normalizedValue(m.k,text);
  if(v!==null&&m.k==='wind')v=window.fishingWindDirection(text)||v;
  if(v!==null&&['area','sky','moon','technique','bait','sale'].includes(m.k))v=(window.fishingListOptions?.(m.k)||[]).find(o=>norm(o)===norm(text))||v;
  if(v!==null)values[m.k]=v});
 return values;
}
function catchSentence(raw){
 const target=selected>=0?draft.trip.catches[selected]:null;
 const parsed=window.fishingParseCatch(raw,target?.technique||draft.trip.catches.at(-1)?.technique||'');
 const byName=named(raw,['weight','time','price']);
 const values={...byName,...parsed.values};
 const left=Object.keys(byName).length&&!Object.keys(parsed.values).length?[]:parsed.left.filter(x=>!['βαρος','τιμη'].includes(norm(x)));
 return {values,left};
}
function isFish(v){return Object.keys(v).length>=2&&!!(v.species||v.weight)}
function review(target,values,left=[]){
 pending={target,values,left};stage='review';draw();
 const list=Object.entries(values).map(([k,v])=>fields[k][0]+' '+(k==='date'?fmt(v):v)).join(', ');
 prompt((target==='new'?'Νέο ψάρι. ':target==='common'?'Εξόρμηση. ':'Αλίευμα '+(target+1)+'. ')+list+'. Σωστά;');
}
async function applyPending(){
 const p=pending;if(!p||resolving)return;
 const values={...p.values};
 if(values.species&&!(window.fishingListOptions?.('species')||[]).includes(values.species)){
  resolving=true;
  try{const choice=window.fishingChooseSpecies(values.species);
   const add=[...document.querySelectorAll('dialog button')].find(b=>b.textContent==='Προσθήκη στη λίστα');add?.click();
   values.species=await choice}finally{resolving=false}
  if(!values.species){pending=null;stage='field';draw();prompt('Πες το ξανά.');return}
 }
 if(p.target==='common'){Object.assign(draft.trip.common,values);for(const k of Object.keys(values))for(const c of draft.trip.catches)if(c.overrides)delete c.overrides[k];scope='common';selected=-1}
 else if(p.target==='new'){
  const c={id:uid(),overrides:{},...values};
  draft.trip.catches.push(window.fishingFillCatch(draft.trip,c,[...fresh,...catchHistory.filter(x=>!x.common.date?.startsWith(year()+'-'))].filter(x=>x.common.date&&x.common.date<draft.trip.common.date)));
  selected=draft.trip.catches.length-1;scope='catch';
 }else{Object.assign(draft.trip.catches[p.target],values);selected=p.target;scope='catch'}
 pending=null;adding=false;field=null;stage='field';persist();draw();prompt('Καταχωρήθηκε. Πες άλλο ή αποθήκευση.');
}
const addWords=/^(?:προσθηκη αλιευματοσ|προσθηκη ψαριου|νεο αλιευμα|νεο ψαρι|αλλο αλιευμα|αλλο ψαρι)(?=\s|$)/;
function sentence(raw){
 const n=norm(raw),words=String(raw).trim().split(/\s+/);
 const restAfter=m=>words.slice(m.trim().split(/\s+/).length).join(' ');
 if(waiting){
  let m=n.match(/^(?:αλιευμα|ψαρι)\s+(\S+)$/),num=m?fishingSpeechParse.number(m[1]):NaN;
  if(Number.isInteger(num)&&num>=1&&num<=draft.trip.catches.length){const w=waiting;waiting=null;review(num-1,w.values,w.left);return true}
  if(addWords.test(n)||n==='νεο'){const w=waiting;waiting=null;review('new',w.values,w.left);return true}
  waiting=null;
 }
 let m=n.match(addWords);
 if(m&&n.length>m[0].length){const p=catchSentence(restAfter(m[0]));if(Object.keys(p.values).length){review('new',p.values,p.left);return true}}
 m=n.match(/^(?:αλιευμα|ψαρι)\s+(\S+)\s+/);
 if(m){const num=fishingSpeechParse.number(m[1]);if(Number.isInteger(num)&&num>=1&&num<=draft.trip.catches.length){
  selected=num-1;const rest=restAfter(m[0]);const p=catchSentence(rest);const v={...p.values,...named(rest,catchKeys)};
  if(Object.keys(v).length){review(num-1,v,p.left);return true}
 }}
 const inCatch=scope==='catch'&&selected>=0;
 const trip=named(raw,commonKeys);
 if(Object.keys(trip).length&&!(inCatch&&field==='bait')){review('common',trip);return true}
 const p=catchSentence(raw);
 const own=inCatch?draft.trip.catches[selected]?.species:'',other=!!(own&&p.values.species&&p.values.species!==own);
 if(inCatch&&!other){
  const v={...p.values,...named(raw,catchKeys)};
  if(isFish(p.values)||Object.keys(named(raw,catchKeys)).length>=(stage==='value'?2:1)){review(selected,v,p.left);return true}
 }else if(isFish(p.values)){
  waiting=p;stage='field';draw();prompt('Σε ποιο ψάρι; Πες ψάρι και αριθμό, ή νέο ψάρι.');return true;
 }
 return false;
}
function isSpokenInstruction(raw){return /^(?:πεσ|λεγε|στη νεα τιμη|νεα τιμη)(?:\s|$)/.test(norm(raw))}
function normalizedValue(k,raw){
 if(k==='date'){let d=fishingSpeechParse.date(raw);return d&&d.startsWith(year()+'-')?d:null}
 if(times.has(k))return fishingSpeechParse.time(raw);
 if(numeric.has(k)){let n=fishingNumberParse.decimal(raw);return Number.isFinite(n)&&n>=0?String(n):null}
 if(k==='strength')return fishingNumberParse.strength(raw);
 if(k==='species'&&isSpokenInstruction(raw))return null;
 return raw.trim().toLocaleUpperCase('el-GR')||null;
}
async function handle(raw){
 if(resolving)return;
 let n=norm(raw);
 if(['κλεισιμο','εξοδος','σταματα','σταματα φωνη'].map(norm).includes(n)){stop();draw();return}
 if(stage==='date'){let d=fishingSpeechParse.date(raw);if(d)chooseDate(d);else prompt('Δεν αναγνώρισα ημερομηνία. Πες ημέρα και μήνα.');return}
 if(!draft)return;
 if(stage==='confirm'){
  if(['ναι','αποθηκευση','ναι αποθηκευση'].includes(n)){saveDraft();return}
  if(['οχι','πισω'].includes(n)){stage='field';draw();prompt('Πες το πεδίο που θέλεις να αλλάξεις.');return}
  prompt('Να αποθηκευτούν οι αλλαγές; Πες ναι ή όχι.');return;
 }
 if(stage==='review'){
  if(/^(ναι|σωστο|σωστα|ενταξει|ναι σωστα|μαλιστα)$/.test(n)){applyPending();return}
  if(/^(οχι|λαθοσ|διορθωση|πισω|ακυρο)$/.test(n)){pending=null;stage='field';draw();prompt('Πες το ξανά.');return}
  prompt('Σωστά; Πες ναι ή όχι.');return;
 }
 if(n==='αποθηκευση'||n==='αποθηκευσε'){await pendingTyped;if(resolving||stage==='saving')return;stage='confirm';draw();prompt('Να αποθηκευτούν οι αλλαγές στο Excel; Πες ναι ή όχι.');return}
 if((stage==='field'||stage==='value')&&sentence(raw))return;
 if(stage==='value'){
  if(['πισω','ακυρο'].includes(n)){adding=false;stage='field';draw();prompt('Πες πεδίο.');return}
  if(adding&&['παραλειψη','επομενο'].includes(n)){nextAddedField();return}
  if(adding&&['ολοκληρωθηκε','ολοκληρωθηκαν'].includes(n)){adding=false;stage='field';draw();prompt('Πες αποθήκευση ή άλλο πεδίο.');return}
  let v=normalizedValue(field,raw);
  if(v!==null&&field==='species'){resolving=true;try{v=await window.fishingChooseSpecies(v)}finally{resolving=false}if(v===null){message('Η τιμή δεν άλλαξε. Διόρθωσέ την ή δοκίμασε ξανά.');return}}if(v===null||v===undefined){prompt(field==='species'?'Πες μόνο το όνομα του είδους.':'Δεν αναγνώρισα την τιμή. Πες ξανά '+fields[field][0]);return}
  let obj=scope==='common'?draft.trip.common:draft.trip.catches[selected];
  if(!obj){stage='field';draw();prompt('Διάλεξε αλίευμα.');return}
  obj[field]=v;if(scope==='common')for(const c of draft.trip.catches)if(c.overrides)delete c.overrides[field];persist();
  if(adding){nextAddedField();return}
  stage='field';draw();prompt('Καταχωρήθηκε. Πες άλλο πεδίο ή αποθήκευση.');return;
 }
 if(['προσθηκη αλιευματος','προσθηκη ψαριου','νεο αλιευμα','αλλο αλιευμα'].map(norm).includes(n)){addCatch();return}
 let m=n.match(/^(?:αλιευμα|ψαρι)\s+(.+)$/);
 if(m){let num=fishingSpeechParse.number(m[1]);if(Number.isInteger(num)&&num>=1&&num<=draft.trip.catches.length){
  selected=num-1;scope='catch';draw();prompt('Αλίευμα '+num+'. Πες πεδίο, όπως βάρος ή τιμή.');return
 }}
 if(n==='εξορμηση'){selected=-1;scope='common';draw();prompt('Πες στοιχείο εξόρμησης.');return}
 let candidates=scope==='catch'?catchKeys:commonKeys;
 let key=candidates.find(k=>fields[k].slice(1).some(v=>norm(v)===n));
 if(!key){let k=[...commonKeys,...catchKeys].find(k=>fields[k].slice(1).some(v=>norm(v)===n));if(k){key=k;scope=commonKeys.includes(k)?'common':'catch'}}
 if(key){setField(key,commonKeys.includes(key)?'common':'catch');return}
 prompt('Πες πεδίο, αλίευμα και αριθμό, προσθήκη αλιεύματος ή αποθήκευση.');
}
// Validate the actual generated workbook before sending any bytes to OneDrive.
async function verifiedVoiceEdit(buffer,trip,remember){
 const result=await window.fishingPrepareCurrentYearEdit(buffer,trip);
 const parsed=await window.fishingReadCloudBook(new File([result],'check.xlsm'));
 const actual=parsed.trips.find(t=>t.common.date===trip.common.date);
 if(!actual||actual.catches.length!==trip.catches.length)throw Error('Δεν επαληθεύτηκαν τα αλιεύματα. Δεν στάλθηκε αλλαγή.');
 const eq=(k,a,b)=>{let x=String(a??'').trim(),y=String(b??'').trim();if(numeric.has(k)&&x&&y)return Number(x.replace(',','.'))===Number(y.replace(',','.'));return x.toLocaleUpperCase('el-GR')===y.toLocaleUpperCase('el-GR')};
 const base=trip.mergeBase;
 for(const k of commonKeys)if(!eq(k,base.common[k],trip.common[k])&&!eq(k,actual.common[k],trip.common[k]))throw Error('Δεν επαληθεύτηκε το πεδίο '+fields[k][0]+'. Δεν στάλθηκε αλλαγή.');
 for(let i=0;i<trip.catches.length;i++)for(const k of catchKeys)if(!eq(k,base.catches[i]?.[k],trip.catches[i][k])&&!eq(k,actual.catches[i]?.[k],trip.catches[i][k]))throw Error('Δεν επαληθεύτηκε το αλίευμα '+(i+1)+' · '+fields[k][0]+'. Δεν στάλθηκε αλλαγή.');
 remember(parsed.trips); return result;
}
async function saveDraft(){
 await pendingTyped;if(resolving||stage==='saving'||!draft)return;
 if(!draft)return;
 for(const c of draft.trip.catches){if(String(c.species||'').trim().toLocaleUpperCase('el-GR')==='ΤΣΑΟΥΣΗ'){const r=window.fishingResolveSpecies(c.species);if(r.value)c.species=r.value}}
 if(fishingSameTrip(draft.base,draft.trip)){stage='field';draw();message('Δεν υπάρχουν αλλαγές για αποθήκευση.');return}
 const bad=draft.trip.catches.findIndex((c,i)=>i>=draft.base.catches.length&&(!String(c.species||'').trim()||isSpokenInstruction(c.species)));
 if(bad>=0){selected=bad;setField('species','catch');message('Συμπλήρωσε μόνο το όνομα στο αλίευμα '+(bad+1)+'.');return}
 stop();try{persist()}catch{message('Δεν αποθηκεύτηκε τοπικά η διόρθωση. Έλεγξε τον χώρο της συσκευής.');return}stage='saving';window.voicePendingStatus();window.holdDisplay?.();draw();message('Αποθήκευση στο OneDrive…');
 let snapshot={...clone(draft.trip),mergeBase:clone(draft.base)};
 if(draft.pendingUpload)snapshot.pendingUpload=draft.pendingUpload;
 try{
  const active=draft;
  let updated;
  const prepare=(buffer,trip)=>verifiedVoiceEdit(buffer,trip,rows=>{updated=rows});
  let result=await saveTripToCloud(snapshot,async()=>{let a=await token();if(!a)throw Error('Χρειάζεται σύνδεση Microsoft.');return a},text=>{if(draft===active)message(text)},prepare,true);
  if(draft!==active)return;
  fresh=(updated||fresh.map(t=>t.common.date===active.base.common.date?clone(active.trip):t))
   .filter(t=>t.common.date?.startsWith(year()+'-')).sort((a,b)=>b.common.date.localeCompare(a.common.date));
  const savedList=fresh;
  forget();draft=null;adding=false;selected=-1;field=null;scope='common';stage='date';draw();dialog.scrollTop=0;message(result.backupPending?'Το Excel ενημερώθηκε. Το αντίγραφο ασφαλείας εκκρεμεί.':'Οι αλλαγές αποθηκεύτηκαν και επιβεβαιώθηκαν στο Excel.');
  if(result.backupTask)result.backupTask.then(ok=>{if(stage==='date'&&fresh===savedList&&dialog.open)message(ok?'Το Excel και το αντίγραφο ασφαλείας ενημερώθηκαν.':'Το Excel ενημερώθηκε. Το αντίγραφο ασφαλείας εκκρεμεί.')}).catch(()=>{});
 }catch(e){if(snapshot.pendingUpload)draft.pendingUpload=snapshot.pendingUpload;stage='field';persist();draw();if(String(e.message).includes('423')){dialog.querySelector('[data-v-actions]').prepend(button('Νέα προσπάθεια αποθήκευσης',saveDraft));message('Το Excel παραμένει κλειδωμένο (423). Η διόρθωση έμεινε στη συσκευή. Κλείσε το Excel και πάτησε Νέα προσπάθεια.');return}message('Δεν επιβεβαιώθηκε η αποθήκευση. '+(e.message||'')+' Οι αλλαγές διατηρήθηκαν.')}
}
function draw(){
 if(!dialog)return;let [b,a]=panel();
 if(stage==='date'){
  let select=el('select');select.append(new Option('Διάλεξε ημερομηνία',''));
  const pending=pendingDates();for(let t of fresh)select.append(new Option((pending.includes(t.common.date)?'Εκκρεμεί · ':'')+fmt(t.common.date)+' · '+(t.common.area||''),t.common.date));
  select.onchange=()=>{if(select.value)chooseDate(select.value)};b.append(select);controls(a);return;
 }
 if(stage==='review'&&pending){
  b.append(el('h3',pending.target==='new'?'Νέο ψάρι':pending.target==='common'?'Στοιχεία εξόρμησης':'Αλίευμα '+(pending.target+1)));
  const ul=el('ul');for(const [k,v] of Object.entries(pending.values))ul.append(el('li',fields[k][0]+': '+(k==='date'?fmt(v):v)));b.append(ul);
  if(pending.left.length)b.append(el('p','Δεν κατάλαβα: '+pending.left.join(' ')));
  a.append(button('Σωστό',applyPending),button('Διόρθωση',()=>{pending=null;stage='field';draw()}));controls(a);return;
 }
 if(stage==='saving'){b.append(el('p','Η διόρθωση έχει κρατηθεί στη συσκευή.'));return}
 if(!draft){controls(a,false);return}
 b.append(el('h3',fmt(draft.base.common.date)+' · '+(draft.trip.common.area||'')));
 if(stage==='value'){let obj=scope==='common'?draft.trip.common:draft.trip.catches[selected];b.append(el('p',fields[field][0]+' · Τώρα: '+(obj?.[field]||'—')));
  let input=el('input');input.type='text';input.value=obj?.[field]??'';input.setAttribute('aria-label',fields[field][0]);if(numeric.has(field))input.inputMode='decimal';b.append(input);
  b.append(button('Καταχώρηση τιμής',()=>{let value=input.value.trim();if(!value){message('Συμπλήρωσε την τιμή ή επέλεξε πίσω.');return}const resume=auto;stop();auto=resume;handle(value)}));
 }
 if(stage==='field'){b.append(el('p','Πες όλα μαζί. Ψάρι: είδος, κιλά, ώρα (π.χ. «στις 11»), τεχνική, δόλωμα, τιμή, πώληση. Εξόρμηση: όνομα και τιμή, π.χ. «μίλια 20, καύσιμο 15».'))}
 if(stage==='field'||stage==='confirm'){
  let changes=[];
  for(let k of commonKeys)if(String(draft.base.common[k]??'')!==String(draft.trip.common[k]??''))changes.push(fields[k][0]+': '+(draft.trip.common[k]||'—'));
  draft.trip.catches.forEach((c,i)=>{for(let k of catchKeys)if(String(draft.base.catches[i]?.[k]??'')!==String(c[k]??''))changes.push('Αλίευμα '+(i+1)+' · '+fields[k][0]+': '+(c[k]||'—'))});
  const missing=draft.trip.catches.map((c,i)=>({c,i})).filter(({c,i})=>i>=draft.base.catches.length&&!String(c.weight??'').trim());
  if(missing.length){b.append(el('p','Χωρίς βάρος: αλίευμα '+missing.map(x=>x.i+1).join(', ')+'. Μπορείς να το συμπληρώσεις αργότερα.'));if(stage==='field')for(const {i} of missing)b.append(button('Βάρος αλιεύματος '+(i+1),()=>{selected=i;setField('weight','catch')}))}
  b.append(el('p',changes.length?'Αλλαγές':'Δεν έχουν γίνει αλλαγές.'));
  let ul=el('ul');for(let c of changes)ul.append(el('li',c));b.append(ul);
  if(stage==='field'){
   b.append(button('Στοιχεία εξόρμησης',()=>{scope='common';selected=-1;draw()}));
   draft.trip.catches.forEach((c,i)=>b.append(button('Αλίευμα '+(i+1)+' · '+(c.species||''),()=>{selected=i;scope='catch';draw()})));
   b.append(button('+ Αλίευμα',addCatch));
   for(let k of scope==='catch'?catchKeys:commonKeys){
    let target=scope==='catch'?draft.trip.catches[selected]:draft.trip.common;
    if(!target)continue;
    let row=el('div'),label=el('label',fields[k][0]),input=el('input');
    row.style.cssText='margin:10px 0;display:grid;grid-template-columns:1fr auto;gap:6px;align-items:end';
    label.style.cssText='display:grid;gap:4px';input.type=k==='date'?'date':'text';
    input.value=target[k]??'';input.setAttribute('aria-label',fields[k][0]);input.autocomplete='off';
    input.inputMode=numeric.has(k)?'decimal':'text';
    input.style.cssText='width:100%;box-sizing:border-box;padding:10px;border:1px solid #a9c1de;border-radius:9px;font-size:16px;color:#193653;background:white';
    input.addEventListener('focus',()=>{if(auto){stop();message('Μπορείς να πληκτρολογήσεις την τιμή.')}});
    input.addEventListener('change',()=>{
     let raw=input.value.trim(),old=String(target[k]??'');
     pendingTyped=pendingTyped.then(async()=>{
      if(raw===old)return;
      let v=k==='date'?(raw.startsWith(year()+'-')?raw:null):normalizedValue(k,raw);
      if(v!==null&&k==='species')v=await window.fishingChooseSpecies(v);
      if(v===null){input.value=old;message('Η τιμή δεν άλλαξε. Έλεγξέ την.');return}
      target[k]=v;if(commonKeys.includes(k))for(let c of draft.trip.catches)if(c.overrides)delete c.overrides[k];
      input.value=v;persist();message('Η τιμή ενημερώθηκε στη διόρθωση.');
     }).catch(()=>{input.value=old;message('Δεν ενημερώθηκε η τιμή.');});
    });
    label.append(input);row.append(label,button('🎙',()=>setField(k,scope)));b.append(row);
   }
   a.append(button('Αποθήκευση',()=>{stage='confirm';draw();prompt('Να αποθηκευτούν οι αλλαγές; Πες ναι ή όχι.')}));
  }else{a.append(button('Ναι, αποθήκευση',saveDraft),button('Πίσω',()=>{stage='field';draw()}))}
 }
 if(stage==='value')a.append(button('Πίσω',()=>{adding=false;stage='field';draw()}));
 controls(a);
}
window.fishingStartVoiceEdit=async date=>{
 mount();stop();draft=null;fresh=[];initialDate=date||'';stage='date';auto=true;dialog.showModal();await loadBook();
};
const priorPersist=window.fishingPersistPending;
window.fishingPersistPending=t=>{
 if(draft&&t?.id===draft.trip.id){draft.pendingUpload=t.pendingUpload;persist();return}
 priorPersist?.(t);
};
document.addEventListener('click',e=>{let b=e.target.closest?.('[data-voice-edit]');if(b){e.preventDefault();window.fishingStartVoiceEdit(b.dataset.voiceEdit||'')}});
})();
