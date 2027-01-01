// «Πόσων χρονών είναι;» κουμπί στην αρχική με τον πίνακα ηλικίας ανά κιλό.
(()=>{
 const app=document.getElementById('app');
 const ROWS=[['Τσαούσι','','3 5 6 8 9 10 11 13 14 16'],['Σφυρίδα','≈','2 3 3 4 4 5 5 6 6 6'],['Στήρα','≈','6 10 12 15 17 19 21 24 26 29'],['Φαγκρί','≈','6 10 12 14 15 17 18 19 20+ 20+'],['Συνα\u00adγρίδα','','4 7 10 12 15 19 25 25+ 25+ 25+'],['Ροφός','≈','4 5 6 7 8 9 10 10 11 12']];
 const color=v=>{const m=parseInt(v);return isNaN(m)?'transparent':m<=5?'#5fd39a':m<=9?'#e8cf6a':m<=13?'#e99f63':m<=19?'#e07396':'#a98bf0'};
 let open=false;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 function card(){
  const c=el('div','ageCard'),g=el('div','ageGrid');
  g.append(el('div'));for(let i=1;i<=10;i++)g.append(el('div','ageKg',i));
  for(const [name,rough,values] of ROWS){
   const n=el('div','ageName',name);if(rough)n.append(el('small','',rough));g.append(n);
   for(const v of values.split(' ')){const x=el('div','ageCell',v);x.style.borderBottomColor=color(v);g.append(x)}
  }
  c.append(g,el('div','ageNote','Πάνω: κιλά · μέσα: χρόνια, περίπου. ≈ σημαίνει ότι οι μελέτες διαφωνούν ή δεν έχουν τόσο μεγάλα ψάρια.'),el('div','ageNote','Μελέτες: τσαούσι Αδριατική, σφυρίδα Συρία, στήρα Τουρκία, συναγρίδα Κορσική, ροφός Κορσική. Φαγκρί: εκτίμηση.'));
  return c;
 }
 function paint(){
  if(document.body.dataset.page!=='home')return;
  const home=app.querySelector('.sandExactHome');
  if(!home||home.querySelector('.ageBtn'))return;
  const b=el('button','ageBtn'),c=card();b.type='button';
  const show=()=>{c.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent='Πόσων χρονών είναι; '+(open?'▴':'▾')};
  b.addEventListener('click',()=>{open=!open;show();if(open)c.scrollIntoView({block:'nearest',behavior:'smooth'})});
  show();home.append(b,c);
 }
 new MutationObserver(paint).observe(app,{childList:true,subtree:true});
 paint();
})();
