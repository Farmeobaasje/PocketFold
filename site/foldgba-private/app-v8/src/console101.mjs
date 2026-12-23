// De banner en de navigatie bovenaan de GBA-pagina.
const $=id=>document.getElementById(id)
const pages=['games','skins','options','more']
const panels=['shelf','skin-shop','settings','more']
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
const hash=()=>pages.includes(location.hash.slice(1))?location.hash.slice(1):'games'
const suffix=p=>p==='games'?'':'#'+p
function initGBA(){
 const featured=$('featured')
 featured.insertAdjacentHTML('beforebegin',`<div id="gba-banner">
 <div>
   <div class="gba-label" data-no-lang>mGBA / EmulatorJS</div>
   <h2 class="gba-title" data-no-lang>GBA</h2>
   <div id="gba-slot"></div>
   <p class="gba-empty" data-no-lang><span lang="nl">Kies een game uit je bibliotheek of open een eigen ROM.</span><span lang="en">Pick a game from your library or open a ROM.</span><span lang="es">Elige un juego de tu biblioteca o abre una ROM.</span><span lang="de">Wähle ein Spiel aus deiner Bibliothek oder öffne eine ROM.</span></p>
 </div>
 <svg class="gba-machine" viewBox="0 0 380 191" fill="none" aria-hidden="true" data-no-lang>
  <defs>
   <linearGradient id="gba-rim" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#dfcdff"/><stop offset=".48" stop-color="#a78bf5"/><stop offset="1" stop-color="#6747ad"/></linearGradient>
   <linearGradient id="gba-body" x2=".35" y2="1"><stop stop-color="#443472"/><stop offset="1" stop-color="#201838"/></linearGradient>
   <linearGradient id="gba-sky" x2="0" y2="1"><stop stop-color="#331c72"/><stop offset=".7" stop-color="#f87098"/><stop offset="1" stop-color="#ffbf70"/></linearGradient>
   <path id="gba-case" d="M92 9Q190 1 288 9L343 18Q359 21 366 40Q383 93 364 141Q355 160 335 157L295 154Q277 155 258 165Q238 177 190 177Q142 177 122 165Q103 155 85 154L45 157Q25 160 16 141Q-3 93 14 40Q21 21 37 18Z"/>
   <clipPath id="gba-frame"><rect x="101" y="24" width="178" height="119" rx="4"/></clipPath>
  </defs>
  <g fill="#927ec8" stroke="#dacbff" stroke-width="2"><path d="M26 26Q25 11 46 10L94 7V22Z"/><path d="M354 26Q355 11 334 10L286 7V22Z"/></g>
  <use href="#gba-case" y="8" fill="#17112f" stroke="#9e7ee6" stroke-width="2"/>
  <use href="#gba-case" fill="url(#gba-body)" stroke="url(#gba-rim)" stroke-width="5"/>
  <path d="M92 10Q190 5 288 10L289 137Q287 169 190 171Q93 169 91 137Z" fill="#151127" stroke="#7963b1" stroke-width="1.5"/>
  <g clip-path="url(#gba-frame)">
   <rect x="101" y="24" width="178" height="119" fill="url(#gba-sky)"/>
   <circle cx="217" cy="85" r="29" fill="#ffcf8c"/>
   <path fill="#623997" d="M101 99L132 67L165 91L180 76L225 108L260 66L283 86V143H101Z"/>
   <path fill="#301e5b" d="M101 79L161 117L173 110L201 125L258 95L280 99V143H101Z"/>
   <path fill="#151326" d="M101 106L144 119L167 130L203 136L281 105V145H101Z"/>
  </g>
  <rect x="101" y="24" width="178" height="119" rx="4" stroke="#957dbc" stroke-width="1.2"/>
  <circle cx="50" cy="73" r="33" fill="#16102b" stroke="#574580" stroke-width="2"/>
  <path d="M50 50v46M27 73h46" stroke="#e9e1ff" stroke-width="13" stroke-linejoin="round"/>
  <g stroke="#c6a9ff" stroke-linecap="round" stroke-width="5"><path d="M52 119l11 -4M52 133l11 -4"/></g>
  <g fill="#15112c"><circle cx="312" cy="88" r="18"/><circle cx="347" cy="67" r="18"/></g>
  <g fill="#b797ff" stroke="#dcc9ff" stroke-width="2"><circle cx="312" cy="87" r="13"/><circle cx="347" cy="66" r="13"/></g>
  <path d="M309 82v10h4q5 -2 0 -5q5 -3 0 -5ZM309 87h4M343 71l4 -10 4 10M345 68h5" stroke="#413265" stroke-width="2" stroke-linejoin="round"/>
  <g stroke="#8f7abc" stroke-linecap="round" stroke-width="3"><path d="M314 119l9 15M321 116l9 15M328 113l9 15M335 110l9 15M342 107l9 15"/></g>
  <circle cx="310" cy="37" r="3.5" fill="#7af6cc"/>
  <path stroke="#82729f" stroke-width="3" stroke-linecap="round" d="M179 155h22"/>
 </svg>
</div>
`)
 $('gba-slot').replaceWith(featured)
 const nav=$('pf-systems')
 $('shelf').before(nav)
 function refresh(){
  nav.hidden=!$('player').hidden
  const p=pages[panels.findIndex(id=>$('tab-'+id).getAttribute('aria-pressed')==='true')]
  if(!p||nav.hidden)return
  for(const a of nav.querySelectorAll('a'))if(a.search!=='?lab')a.hash=suffix(p)
  if(hash()!==p)history.replaceState(null,'',location.pathname+location.search+suffix(p))
 }
 const ready=()=>{
  if(document.documentElement.dataset.ready!=='true')return
  watcher.disconnect()
  new MutationObserver(refresh).observe($('player'),{attributes:true,attributeFilter:['hidden']})
  const route=()=>{const p=hash();$('tab-'+panels[pages.indexOf(p)]).click();refresh()}
  if(hash()!=='games')route()
  addEventListener('hashchange',route)
  new MutationObserver(refresh).observe($('tabs'),{subtree:true,attributes:true,attributeFilter:['aria-pressed']})
  refresh()
 }
 const watcher=new MutationObserver(ready)
 watcher.observe(document.documentElement,{attributes:true,attributeFilter:['data-ready']})
 ready()
}
write('pf-last-system','gba')
initGBA()
