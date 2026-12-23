// Original skins use 900x926. The pf series has individual 951x1056 profiles.
import {known} from './api.php?route=file&name=src/mapped.mjs';
export const SKINS = [
  ['blue', 'Blauw', 'skin.webp'], ['purple', 'Paars', 'skin-purple.webp'], ['red', 'Rood', 'skin-red.webp'], ['white', 'Wit', 'skin-white.webp'],
  ['black', 'Zwart', 'skin-black.webp'], ['chibi', 'Chibi', 'skin-chibi.webp'], ['anime', 'Anime', 'skin-anime.webp'],
  // Groot scherm: het speelvak loopt over de volle breedte.
  ...[['chibired', 'Chibi rood'], ['cosmic', 'Cosmic'], ['dark', 'Dark Energy'], ['umbreon', 'Umbreon'], ['venusaur', 'Venusaur'], ['charizap', 'Charizard & Zapdos'],
    ['gengar', 'Gengar'], ['mewtodragonite', 'Mewtwo & Dragonite'], ['dragonball', 'Dragon Ball'], ['naruto', 'Naruto']].map(([id, name]) => [id, name, `skin-${id}.webp`, true]),
  ...["Blastoise", "Charizard", "Garchomp", "Greninja", "Lucario", "Lugia", "Mewtwo", "Pikachu", "Rayquaza", "Venusaur"].map(name=>['pf'+name.toLowerCase(),name+(name==='Venusaur'?' · Frenzy Plant':''),'pf-'+name.toLowerCase()+'.webp',true])
].map(([id, name, file, wide = false]) => ({ id, name, wide, url: new URL('api.php?route=file&name=src/'+file, document.baseURI).href }));
// Voegt de skin toe die de beheerder heeft geupload.
export const skinList = site => site?.skin ? [...SKINS, { id: 'custom', name: 'Eigen skin', profile:known[site.skin.v], wide:site.skin.wide===true, url: new URL('./api.php?route=skin&v=' + site.skin.v, document.baseURI).href }] : SKINS;
export const findSkin = (list, id) => list.find(s => s.id === id) ?? list[0];
export const nextSkin = (list, id) => list[(list.indexOf(findSkin(list, id)) + 1) % list.length];
export function skinPicker(box,list,current,onPick){
 let fav=[];try{fav=JSON.parse(localStorage.getItem('fg-fav')||'[]')}catch{}
 if(!Array.isArray(fav))fav=[];let active=current,preview=current;
 box.innerHTML='<div class="gallery"><div><img id="large" alt=""><b id="skin-title"></b><div class="row"><button id="apply" class="primary">Gebruiken</button><button id="star" aria-label="Favoriet"></button></div></div><div><select aria-label="Filter skins" id="group"><option value="all">Alle skins</option><option value="fav">Favorieten</option><option value="wide">Groot scherm</option><option value="classic">Klassiek</option></select><div id="tiles"></div></div></div>';
 const el=id=>box.querySelector('#'+id);
 function draw(){
  const s=findSkin(list,preview);el('large').src=s.url;el('large').alt=s.name;el('skin-title').textContent=s.name;
  el('apply').disabled=active===preview;el('apply').textContent=active===preview?'Actief':'Gebruiken';
  el('star').textContent=fav.includes(preview)?'★':'☆';el('star').setAttribute('aria-pressed',fav.includes(preview));
  const mode=el('group').value;
  const items=list.filter(x=>mode==='all'||(mode==='fav'?fav.includes(x.id):!!x.wide===(mode==='wide')));
  if(el('tiles').children?.length && el('tiles').dataset.ids===items.map(x=>x.url+fav.includes(x.id)).join()){
    Array.from(el('tiles').children).forEach((b,i)=>b.setAttribute('aria-pressed',items[i].id===preview));return;
  }
  el('tiles').dataset.ids=items.map(x=>x.url+fav.includes(x.id)).join();
  el('tiles').replaceChildren(...items.map(x=>{
    const b=document.createElement('button'),img=new Image();img.src=x.url;img.alt='';img.loading='lazy';
    b.append(img,document.createTextNode((fav.includes(x.id)?'★ ':'')+x.name));b.setAttribute('aria-pressed',x.id===preview);
    b.onclick=()=>onPick(x.id);return b;
  })); if(!items.length)el('tiles').textContent='Markeer een skin met de ster.';
 }
 el('group').onchange=draw;el('apply').onclick=()=>onPick(preview);
 el('star').onclick=()=>{fav=fav.includes(preview)?fav.filter(x=>x!==preview):[...fav,preview];localStorage.setItem('fg-fav',JSON.stringify(fav));draw()};
 draw();return {sync(id){active=preview=id;if(id==='custom')el('group').value='all';draw()}};
}
