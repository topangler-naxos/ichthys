document.addEventListener('click',e=>{
 const settings=e.target.closest?.('[data-sand-settings]');
 if(settings){const details=document.getElementById('sandSettings');if(details){details.open=true;details.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});details.querySelector('summary')?.focus({preventScroll:true})}}
 if(e.target.closest?.('[data-sand-home]'))window.scrollTo({top:0,behavior:'auto'});
});
