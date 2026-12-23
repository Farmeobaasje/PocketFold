function pfPulse(system){
 try{
  if(typeof navigator.vibrate!=='function'||document.hidden)return false;
  const ms=Number(localStorage.getItem('pf106.haptic.'+system)??12);
  return [8,12,22].includes(ms)&&navigator.vibrate(ms);
 }catch{return false}
}
