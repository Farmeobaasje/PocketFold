 // PocketFold 10.11 · bovenbalkacties, Verder spelen (Vita), Snelle instellingen
 bar.host.dataset.page=studio?page:'gba';
 {
  const acts=find('.acts'),q=find('#pf-find'),add=find('#pf-add'),dir=find('#pf-dir');
  const fileBtn=()=>studio?id('open'):id('choose');
  const dirBtn=()=>studio?id('openFolder'):null;
  function actText(){
   q.placeholder=t('Zoek een game','Search a game','Buscar un juego','Spiel suchen');q.setAttribute('aria-label',q.placeholder);
   add.querySelector('span').textContent=t('Bestand','File','Archivo','Datei');add.setAttribute('aria-label',t('Bestand openen','Open file','Abrir archivo','Datei öffnen'));
   dir.querySelector('span').textContent=t('Map openen','Open folder','Abrir carpeta','Ordner öffnen');dir.setAttribute('aria-label',dir.querySelector('span').textContent);
  }
  function actSync(){
   const shelf=studio?page!=='lab':activeTab()==='shelf';
   acts.hidden=!shelf||!fileBtn();
   dir.hidden=!dirBtn();
   add.disabled=!!fileBtn()?.disabled;dir.disabled=!!dirBtn()?.disabled;
  }
  add.onclick=()=>{const b=fileBtn();if(b&&!b.disabled)b.click()};
  dir.onclick=()=>{const b=dirBtn();if(b&&!b.disabled)b.click()};
  q.oninput=()=>{
   if(!studio){const s=id('search-rom');if(s){s.value=q.value;s.dispatchEvent(new Event('input',{bubbles:true}))}id('library')?.scrollIntoView({block:'nearest'});return}
   const v=q.value.trim().toLowerCase();
   for(const row of document.querySelectorAll('#items .item'))row.hidden=!!v&&!row.textContent.toLowerCase().includes(v);
  };
  actText();actSync();
  new MutationObserver(actSync).observe(bar,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  if(studio)new MutationObserver(actSync).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden']});
  document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(actText)});
 }
 // Verder spelen op de Vita-pagina: onthoudt het laatst gestarte spel uit je bibliotheek
 if(studio&&['vita','nds','3ds','gb','gbc','nes','snes'].includes(page)){
  const KEY='pf.'+page+'.last',items=id('items'),hand=page!=='vita';
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
  const nameOf=row=>hand?(row.querySelector('b')?.firstChild?.textContent||''):(row.querySelector('b')?.textContent||'').split(' · ').slice(0,-1).join(' · ');
  const card=document.createElement('section');card.className='pf111-continue';card.hidden=true;
  card.innerHTML='<div class="art"></div><div class="meta"><small></small><h2></h2><p></p></div><button type="button" class="go"></button>';
  card.querySelector('.art').style.backgroundImage='var(--pf-cover)';
  items?.addEventListener('click',e=>{
   const b=e.target.closest('button'),row=b?.closest('.item');
   if(!row||row.parentElement!==items||b!==row.querySelector('button'))return;
   try{localStorage.setItem(KEY,JSON.stringify({name:nameOf(row),at:Date.now()}))}catch{}
  },true);
  const rowFor=last=>last&&[...(items?.querySelectorAll(':scope>.item')||[])].find(r=>nameOf(r)===last.name);
  function render(){
   const last=read(),row=rowFor(last);
   card.hidden=!row;if(!row)return;
   card.querySelector('small').textContent=t('Verder spelen','Continue playing','Seguir jugando','Weiterspielen');
   card.querySelector('h2').textContent=last.name;
   const icon=row.querySelector('img.pf112-icon');card.querySelector('.art').style.backgroundImage=icon?'url("'+icon.src+'")':'var(--pf-cover)';card.querySelector('.art').style.backgroundSize=icon?'contain':'';
   card.querySelector('p').textContent=({gb:'Game Boy',gbc:'Game Boy Color',nes:'NES',snes:'Super Nintendo',vita:'PS Vita',nds:'Nintendo DS','3ds':'Nintendo 3DS'})[page]+' · '+new Date(last.at).toLocaleString(lang,{dateStyle:'short',timeStyle:'short'});
   card.querySelector('.go').textContent='▶ '+t('Spel hervatten','Resume game','Reanudar juego','Spiel fortsetzen');
  }
  card.querySelector('.go').onclick=()=>rowFor(read())?.querySelector('button')?.click();
  const sec=items?.closest('section');if(sec)sec.before(card);
  if(items)new MutationObserver(render).observe(items,{childList:true,subtree:true});
  document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(render)});
  render();
 }
 // Snelle instellingen
 {
  const panel=document.createElement('section');panel.className='pf111-quick';panel.setAttribute('data-no-lang','');
  const head=document.createElement('h3');const grid=document.createElement('div');grid.className='grid';panel.append(head,grid);
  const rows=[];
  function row(label,control){const l=document.createElement('label');l.className='q';const s=document.createElement('span');l.append(s,control);grid.append(l);rows.push(()=>s.textContent=label());return control}
  function sw(get,set){const c=document.createElement('input');c.type='checkbox';c.setAttribute('role','switch');c.checked=get();c.onchange=()=>set(c.checked);return c}
  function sel(opts,get,set){const c=document.createElement('select');const fill=()=>{const v=get();c.replaceChildren(...opts().map(([v2,l])=>new Option(l,v2)));c.value=String(v)};fill();rows.push(fill);c.onchange=()=>set(c.value);return c}
  const fire=(el,ev='change')=>el.dispatchEvent(new Event(ev,{bubbles:true}));
  const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
  const buzz=()=>[['0',t('Uit','Off','No','Aus')],['8',t('Kort','Short','Corta','Kurz')],['12',t('Normaal','Normal','Normal','Normal')],['22',t('Lang','Long','Larga','Lang')]];
  if(!studio){
   const full=id('auto-full');
   if(full)row(()=>t('Volledig scherm','Full screen','Pantalla completa','Vollbild'),sw(()=>full.checked,v=>{full.checked=v;fire(full)}));
   const hp=id('haptics');
   if(hp)row(()=>t('Trillen','Vibration','Vibración','Vibration'),sel(()=>[...hp.options].map(o=>[o.value,window.foldText?.(o.textContent)||o.textContent]),()=>hp.value,v=>{hp.value=v;fire(hp)}));
  }else if(page!=='lab'){
   if(page==='vita'){
    const rear=()=>[...document.querySelectorAll('#home label')].map(l=>l.querySelector('input[type=checkbox]')).find(Boolean);
    const c=sw(()=>ls('pf.vita.rear')!=='0',v=>{const b=rear();if(b){b.checked=v;fire(b)}else ls('pf.vita.rear',v?'1':'0')});
    row(()=>t('Achtertouch','Rear touch','Táctil trasero','Rücktouch'),c);
    document.addEventListener('change',e=>{if(e.target===rear())c.checked=e.target.checked});
   }
   row(()=>t('Trillen','Vibration','Vibración','Vibration'),sel(buzz,()=>ls('pf106.haptic.'+page)??'12',v=>{ls('pf106.haptic.'+page,v);const b=document.getElementById('buzz-'+page);if(b){b.value=v}if(v==='22')try{navigator.vibrate?.(22)}catch{}}));
  }
  // een personage: schakelaar; meer personages: keuzelijst met Uit erbij
  const many=mascots.length>1,masNow=()=>mascotOn()?mascotKind():'off';
  const mas=many?sel(()=>[['off',t('Uit','Off','No','Aus')],...mascots.map(m=>[m.id,m.name])],masNow,v=>pickMascot(v!=='off',v!=='off'&&v)):sw(mascotOn,v=>pickMascot(v));
  row(()=>t('Mascotte','Mascot','Mascota','Maskottchen'),mas);
  document.addEventListener('pf-mascot',()=>{if(many)mas.value=masNow();else mas.checked=mascotOn()});
  const langs=()=>[['nl','Nederlands'],['en','English'],['es','Español'],['de','Deutsch']];
  row(()=>t('Taal','Language','Idioma','Sprache'),sel(langs,()=>lang,v=>{
   const s=document.querySelector('select[data-locale]');
   if(s){s.value=v;fire(s)}else{ls('foldgba-language',v);location.reload()}
  }));
  function qText(){head.textContent=t('Snelle instellingen','Quick settings','Ajustes rápidos','Schnelleinstellungen');rows.forEach(f=>f())}
  qText();document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(qText)});
  if(!studio){const sh=id('shelf');if(sh)sh.append(panel)}
  else if(page!=='lab'){const h=id('help');if(h)h.before(panel)}
 }
 // 10.19: makers van de nieuwe onderdelen bij Credits en licenties
 if(!studio){
  const ul=document.querySelector('footer.fg-credits ul');
  for(const [name,what,url,licence,terms] of [
   ['mGBA',()=>'GB · GBC','https://github.com/mgba-emu/mgba','MPL-2.0','https://github.com/mgba-emu/mgba/blob/master/LICENSE'],
   ['FCEUmm',()=>'NES','https://github.com/libretro/libretro-fceumm','GPL-2.0','https://github.com/libretro/libretro-fceumm/blob/master/Copying'],
   ['Snes9x',()=>'SNES','https://github.com/snes9xgit/snes9x',()=>t('gratis, niet-commercieel','free, non-commercial','gratis, no comercial','kostenlos, nicht kommerziell'),'https://github.com/snes9xgit/snes9x/blob/master/LICENSE'],
   ['ScaleFX',()=>t('Beeldopschaling, Sp00kyFox','Picture upscaling, Sp00kyFox','Escalado de imagen, Sp00kyFox','Bild-Hochskalierung, Sp00kyFox'),'https://github.com/libretro/glsl-shaders/tree/master/edge-smoothing/scalefx','MIT','https://github.com/libretro/glsl-shaders/blob/master/edge-smoothing/scalefx/shaders/scalefx-pass0.glsl']]){
   const li=document.createElement('li'),b=document.createElement('b'),span=document.createElement('span');
   const link=(text,href)=>Object.assign(document.createElement('a'),{textContent:text,href});
   b.textContent=name;const show=()=>span.textContent=what();show();
   const l=link('',terms),terms2=()=>l.textContent=typeof licence==='function'?licence():licence;terms2();
   li.append(b,' · ',span,document.createElement('br'),link(name,url),' · ',l);li.setAttribute('data-no-lang','');ul?.append(li);
   document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(()=>{show();terms2()})});
  }
 }
 // GBA Plus: beeldlagen. Randen, kleur, lcd-raster en flikkerdemping staan los van elkaar en stapelen in één shader.
 if(!studio&&id('filter')){
  const KEY='pf.gba.look',HELDER={randen:'sabr',kleur:'0.5',lcd:'0',flik:'1'};
  const uit=()=>t('Uit','Off','No','Aus');
  const lagen=[
   ['randen',()=>t('Randen','Edges','Bordes','Kanten'),[
    ['off',()=>t('Uit (volgt Beeld)','Off (uses Picture)','No (usa Imagen)','Aus (nach Bildfilter)')],
    ['sabr',()=>t('SABR · scherpe randen','SABR · sharp edges','SABR · bordes nítidos','SABR · scharfe Kanten')],
    ['4xScaleHQ.glslp',()=>t('4× HQ opschalen','4× HQ upscale','Escalado 4× HQ','4× HQ-Hochskalierung')],
    ['2xScaleHQ.glslp',()=>t('2× HQ opschalen (licht)','2× HQ upscale (light)','Escalado 2× HQ (ligero)','2× HQ (leicht)')],
    ['pixel',()=>t('Gelijke pixels','Even pixels','Píxeles iguales','Gleichmäßige Pixel')],
    ['bicubic',()=>t('Bicubisch · zacht','Bicubic · soft','Bicúbico · suave','Bikubisch · weich')],
    ['crt-zfast',()=>t('CRT · snel','CRT · fast','CRT · rápido','CRT · schnell')],
    ['crt-lottes',()=>'CRT · Lottes'],
    ['crt-geom.glslp',()=>t('CRT · gebogen beeld','CRT · curved','CRT · curvo','CRT · gewölbt')],
    ['crt-aperture.glslp',()=>t('CRT · apertuur','CRT · aperture','CRT · apertura','CRT · Apertur')]]],
   ['kleur',()=>t('Kleur','Colour','Color','Farbe'),[['0',uit],['0.5',()=>t('Vol','Rich','Intenso','Kräftig')],['1',()=>t('Extra vol','Extra rich','Muy intenso','Extra kräftig')]]],
   ['lcd',()=>t('Lcd-raster','LCD grid','Rejilla LCD','LCD-Raster'),[['0',uit],['0.35',()=>t('Zacht','Soft','Suave','Weich')],['0.7',()=>t('Sterk','Strong','Fuerte','Stark')]]],
   ['flik',()=>t('Flikkering dempen','Reduce flicker','Reducir parpadeo','Flimmern mindern'),[['0',uit],['1',()=>t('Aan','On','Sí','An')]]]];
  let look={...HELDER};
  try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');for(const [k,,o] of lagen)if(o.some(x=>x[0]===v?.[k]))look[k]=v[k]}catch{}
  // Laatste stap: elke spelpixel even breed (rand hooguit 1 schermpixel zacht), daarna kleur en lcd-raster.
  const eind=(kleur,lcd)=>`#if defined(VERTEX)
attribute vec4 VertexCoord;attribute vec4 TexCoord;varying vec2 vT;uniform mat4 MVPMatrix;
void main(){gl_Position=MVPMatrix*VertexCoord;vT=TexCoord.xy;}
#elif defined(FRAGMENT)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D Texture;uniform vec2 TextureSize,InputSize,OutputSize;varying vec2 vT;
void main(){
 vec2 p=vT*TextureSize,s=max(OutputSize/InputSize,vec2(1.0)),i=floor(p),f=p-i;
 vec3 c=texture2D(Texture,(i+clamp(f*s,0.0,0.5)+clamp((f-1.0)*s+0.5,0.0,0.5))/TextureSize).rgb;
${kleur||lcd?' c*=c;\n':''}${kleur?` float y=dot(c,vec3(0.2126,0.7152,0.0722));c=max(mix(vec3(y),c,${(1+.32*kleur).toFixed(3)}),0.0);c=mix(c,c*c*(3.0-2.0*c),${(.22*kleur).toFixed(3)});\n`:''}${lcd?` vec2 g=p/InputSize*vec2(240.0,160.0);vec3 m=1.0+${(.42*lcd).toFixed(3)}*cos(6.2831853*(g.x-vec3(0.2,0.5,0.8)));
 float r=1.0+${(.34*lcd).toFixed(3)}*cos(6.2831853*(g.y-0.5)),l=max(c.r,max(c.g,c.b));
 c=mix(c*m*r,c,${(.45*lcd).toFixed(3)}*l*l);\n`:''}${kleur||lcd?' c=sqrt(clamp(c,0.0,1.0));\n':''} gl_FragColor=vec4(c,1.0);
}
#endif
`;
  // Wat kan deze browser? Eén keer gemeten met een eigen, meteen weer vrijgegeven WebGL-context.
  let kan=null;
  function meet(){
   if(kan)return kan;
   kan={max:0,twee:false,proef:()=>true};
   const g=document.createElement('canvas').getContext('webgl');if(!g)return kan;
   kan.max=Math.min(g.getParameter(g.MAX_TEXTURE_SIZE)||0,g.getParameter(g.MAX_RENDERBUFFER_SIZE)||0);PF_SCREEN.limit(kan.max);
   const f=g.getShaderPrecisionFormat(g.FRAGMENT_SHADER,g.HIGH_FLOAT);
   const x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,64,64,0,g.RGBA,g.UNSIGNED_BYTE,null);
   g.bindFramebuffer(g.FRAMEBUFFER,g.createFramebuffer());g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,x,0);
   kan.twee=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE&&!!f&&f.precision>=16;
   const bouw=(soort,deel,bron)=>{const s=g.createShader(soort);g.shaderSource(s,'#define '+deel+'\n#define PARAMETER_UNIFORM\n'+bron.replace(/^\s*#version.*$/mg,''));g.compileShader(s);return g.getShaderParameter(s,g.COMPILE_STATUS)?s:null};
   const goed=new Map();
   kan.proef=(bronnen)=>{const k=bronnen.join('\n');if(!goed.has(k))goed.set(k,g.isContextLost()||bronnen.every(b=>{
     const v=bouw(g.VERTEX_SHADER,'VERTEX',b),p=bouw(g.FRAGMENT_SHADER,'FRAGMENT',b);if(!v||!p)return false;
     const q=g.createProgram();g.attachShader(q,v);g.attachShader(q,p);g.linkProgram(q);return !!g.getProgramParameter(q,g.LINK_STATUS)}));return goed.get(k)};
   return kan;
  }
  // Het spelbeeld in schermpixels: zo groot als RetroArch het tekent (3:2, passend in het canvas).
  function maat(em){
   const c=em.canvas,cs=c?getComputedStyle(c):null,d=PF_SCREEN.dpr();
   let w=Math.floor((parseFloat(cs?.width)||0)*d),h=Math.floor((parseFloat(cs?.height)||0)*d);
   if(c&&Math.abs(c.width-w)<=2&&Math.abs(c.height-h)<=2){w=c.width;h=c.height}
   if(w<16||h<16){w=720;h=480}
   if(w/h>1.5005)w=Math.round(h*1.5);else if(w/h<1.4995)h=Math.round(w/1.5);
   const m=meet().max||4096,k=Math.min(1,m/Math.max(w,h));
   return [Math.max(1,Math.floor(w*k)),Math.max(1,Math.floor(h*k))];
  }
  const plat=r=>r.type==='base64'?atob(r.value):r.value;
  // Voegt de eindstap toe achter een shader die EmulatorJS al meelevert. Geeft null als er niets te doen is.
  function maak(em){
   const kleur=+look.kleur,lcd=+look.lcd,basis=em.config?.shaders?.[look.randen];
   if(look.randen==='off'&&!kleur&&!lcd)return null;
   const eindstap={name:'pf-eind.glsl',type:'text',value:eind(kleur,lcd)};
   if(!basis)return {shader:{type:'text',value:'shaders = 1\nshader0 = pf-eind.glsl\nfilter_linear0 = true\n'},resources:[eindstap]};
   // SABR leest bij sommige hoogtes precies op een pixelgrens (dunne streepjes); een minieme verschuiving voorkomt dat.
   const delen=basis.resources.map(r=>({name:r.name,type:'text',value:plat(r).replace('vec2(1.0004, 1.0);','vec2(1.0004, 1.0) + vec2(0.0, 0.00003);')}));
   const tekst=plat(basis.shader);
   if(!kleur&&!lcd)return {shader:{type:'text',value:tekst},resources:delen};
   // Kan de browser geen tussenbeeld maken, dan alleen de eindstap: gelijke pixels met kleur, zonder randen.
   if(!meet().twee||!kan.proef([...delen.map(r=>r.value),eindstap.value]))return {shader:{type:'text',value:'shaders = 1\nshader0 = pf-eind.glsl\nfilter_linear0 = true\n'},resources:[eindstap]};
   // Het tussenbeeld krijgt een vaste maat. Met 'viewport' maakt RetroArch het geheugen ervoor één keer en laat het
   // niet goed meegroeien als het scherm daarna groter wordt: dan herhaalt de laatste pixel zich naar rechts en onder.
   const [w,h]=maat(em);tussen=w+'x'+h;
   const naam=tekst.match(/shader0\s*=\s*"?([^"\n]+?)"?\s*(\n|$)/)[1],lin=/filter_linear0\s*=\s*"?true/.test(tekst);
   return {shader:{type:'text',value:`shaders = 2\nshader0 = ${naam}\nfilter_linear0 = ${lin}\nscale_type0 = absolute\nscale_x0 = ${w}\nscale_y0 = ${h}\nshader1 = pf-eind.glsl\nfilter_linear1 = true\n`},resources:[...delen,eindstap]};
  }
  let tussen='';
  const bewaar=()=>{try{localStorage.setItem(KEY,JSON.stringify(look))}catch{}};
  // "Originele kleuren" maakt het beeld juist fletser, zoals de oude GBA. Dat en een vollere kleur sluiten elkaar uit.
  const oud=id('colors');
  function kleurSync(){if(look.kleur!=='0'&&oud?.checked){oud.checked=false;oud.dispatchEvent(new Event('change',{bubbles:true}))}}
  oud?.addEventListener('change',()=>{if(oud.checked&&look.kleur!=='0'){look.kleur='0';bewaar();fxText();apply()}});
  const vakken=[];let na=id('filter').closest('label');
  for(const [k,naam,opties] of lagen){
   const lab=document.createElement('label');lab.setAttribute('data-no-lang','');lab.className='pf111-fx';
   const s=document.createElement('span'),pick=document.createElement('select');pick.id=k==='randen'?'pf-shader':'pf-'+k;
   lab.append(s,' ',pick);na?.after(lab);na=lab;
   pick.onchange=()=>{look[k]=pick.value;bewaar();if(k==='kleur')kleurSync();apply()};
   vakken.push(()=>{s.textContent=naam();pick.replaceChildren(...opties.map(([v,l])=>new Option(l(),v)));pick.value=look[k]});
  }
  const note=document.createElement('p');note.className='pf111-fx-note';note.setAttribute('data-no-lang','');na?.after(note);
  function fxText(){
   vakken.forEach(f=>f());
   note.textContent=t('Je kunt de lagen combineren. Hapert een spel, kies dan bij Randen 2× HQ of Gelijke pixels.','You can combine these layers. If a game stutters, choose 2× HQ or Even pixels under Edges.','Puedes combinar estas capas. Si un juego va a tirones, elige 2× HQ o Píxeles iguales en Bordes.','Du kannst die Ebenen kombinieren. Ruckelt ein Spiel, wähle bei Kanten 2× HQ oder Gleichmäßige Pixel.');
  }
  fxText();document.addEventListener('change',e=>{if(e.target.matches('[data-locale]'))queueMicrotask(fxText)});
  // Verandert het canvas van maat, dan hoort daar een nieuw tussenbeeld bij. Tot die tijd blijft het beeld heel,
  // alleen iets minder scherp. Eerst rust afwachten, zodat een schuivende werkbalk niets extra kost.
  let wacht=0;
  function volg(){
   clearTimeout(wacht);
   wacht=setTimeout(()=>{const em=window.EJS_emulator;if(!tussen||!em?.gameManager||document.hidden||!em.canvas?.clientWidth)return;if(maat(em).join('x')!==tussen)em.enableShader('disabled')},140);
  }
  PF_SCREEN.onChange(volg);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)volg()});
  let patched=null,orig=null,flik=null;
  function hook(){
   const em=window.EJS_emulator;if(!em||typeof em.enableShader!=='function')return false;
   if(patched!==em){
    orig=em.enableShader.bind(em);patched=em;flik=null;
    if(em.canvas)new MutationObserver(volg).observe(em.canvas,{attributes:true,attributeFilter:['width','height']});
    em.enableShader=n=>{tussen='';const s=maak(em);if(s){em.config.shaders['pf-lagen']=s;orig('pf-lagen')}else orig(n)};
   }
   return true;
  }
  function apply(){
   // Het oude lcd-raster van Beeld is een CSS-laag; niet dubbel over het nieuwe raster heen.
   document.documentElement.toggleAttribute('data-pf-lcd',look.lcd!=='0');
   if(!hook())return;const em=window.EJS_emulator;
   if(!em.gameManager)return;
   kleurSync();
   if(flik!==look.flik){flik=look.flik;em.gameManager.setVariable('mgba_interframe_blending',flik==='1'?'mix_smart':'OFF')}
   const f=id('filter').value;
   em.enableShader({smooth:'2xScaleHQ.glslp',crt:'crt-easymode.glslp'}[f]||'disabled');
  }
  const wait=setInterval(()=>{if(hook()&&window.EJS_emulator.gameManager){clearInterval(wait);setTimeout(apply,300)}},400);
 }
