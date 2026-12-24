 // 10.26 · Ster op GitHub. Een vaste link bij Meer, en na drie minuten spelen één keer een kaart in de bibliotheek.
 // Klikken of sluiten: de kaart komt niet meer terug. Er gaat niets naar GitHub voordat iemand op de link klikt.
 {
  const REPO='https://github.com/Farmeobaasje/PocketFold',KEY='pf.ster',GENOEG=180;
  const lees=()=>{try{return localStorage.getItem(KEY)||'0'}catch{return 'klaar'}},zet=v=>{try{localStorage.setItem(KEY,v)}catch{}};
  const teksten=[],tekst=()=>teksten.forEach(f=>f());
  const link=f=>{const a=document.createElement('a');a.href=REPO;a.target='_blank';a.rel='noopener';a.className='pf126-ster';teksten.push(()=>a.textContent='★ '+f());return a};
  const blok=(kop,uitleg)=>{
   const el=document.createElement('div'),d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');
   el.className='pf110-row pf-panel pf126-kaart';el.setAttribute('data-no-lang','');d.append(b,s);el.append(d);
   teksten.push(()=>{b.textContent=kop();s.textContent=uitleg()});return el;
  };
  if(!studio){
   const vast=blok(()=>t('PocketFold op GitHub','PocketFold on GitHub','PocketFold en GitHub','PocketFold auf GitHub'),()=>t('Gratis en open source. Bekijk de code, meld een probleem of geef een ster.','Free and open source. See the code, report a problem or leave a star.','Gratis y de código abierto. Mira el código, informa de un problema o deja una estrella.','Kostenlos und Open Source. Sieh dir den Code an, melde ein Problem oder gib einen Stern.'));
   vast.append(link(()=>'GitHub'));id('more')?.prepend(vast);
  }
  const speelt=()=>root.classList.contains('fg-playing')||document.body.classList.contains('playing')||id('player')?.hidden===false;
  let kaart=null;
  function toon(){
   if(kaart||speelt()||!(Number(lees())>=GENOEG))return;
   const plek=studio?id('items')?.closest('section'):id('library');if(!plek)return;
   kaart=blok(()=>t('Leuk gespeeld?','Enjoying PocketFold?','¿Te gusta PocketFold?','Gefällt dir PocketFold?'),()=>t('PocketFold is gratis en open source. Met een ster op GitHub help je anderen het te vinden.','PocketFold is free and open source. A star on GitHub helps others find it.','PocketFold es gratis y de código abierto. Una estrella en GitHub ayuda a que otros lo encuentren.','PocketFold ist kostenlos und Open Source. Ein Stern auf GitHub hilft anderen, es zu finden.'));
   const weg=()=>{zet('klaar');kaart.remove()},a=link(()=>t('Geef een ster','Star on GitHub','Dar una estrella','Stern geben')),x=document.createElement('button');
   a.addEventListener('click',()=>setTimeout(weg));x.type='button';x.className='pf126-weg';x.onclick=weg;teksten.push(()=>x.textContent=t('Nee, bedankt','No thanks','No, gracias','Nein, danke'));
   kaart.append(a,x);tekst();plek.before(kaart);
  }
  setInterval(()=>{const n=lees();if(n==='klaar')return;if(speelt()){if(!document.hidden)zet(String(Number(n)+5))}else toon()},5000);
  document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(tekst)});
  tekst();toon();
 }
