// Centroids in the original 951 x 1056 artwork, measured from the upper left.
// D-pad x,y,width,height | A | B | menu | FF | L/R x,width | Select/Start x,y.
export const profiles={
 blastoise:[[174,833,210,212],[845,801],[730,865],[421,764],[471,832],[155,208],[800,208],[409,1014],[544,1014]],
 charizard:[[175,833,203,202],[844,803],[730,867],[379,772],[378,832],[154,210],[798,210],[410,1015],[541,1015]],
 garchomp:[[174,832,207,206],[844,804],[730,868],[475,772],[475,830],[153,209],[801,209],[411,1015],[541,1015]],
 greninja:[[174,832,201,201],[845,804],[729,867],[476,772],[476,831],[189,138],[799,202],[411,1014],[542,1014]],
 lucario:[[179,830,172,174],[843,803],[730,867],[332,709],[402,709],[182,150],[772,150],[412,1014],[541,1014]],
 lugia:[[174,834,213,213],[843,804],[730,868],[476,773],[476,832],[189,138],[799,202],[412,1014],[541,1014]],
 mewtwo:[[172,832,184,190],[844,805],[730,869],[320,705],[396,705],[150,218],[801,218],[411,1012],[541,1012]],
 pikachu:[[175,833,204,205],[844,805],[731,870],[357,724],[422,761],[184,150],[771,150],[410,1015],[541,1015]],
 rayquaza:[[174,833,206,207],[843,803],[730,867],[350,761],[421,761],[151,207],[802,207],[410,1014],[542,1014]],
 venusaur:[[173,833,205,204],[844,804],[729,867],[349,725],[418,757],[190,135],[762,135],[410,1014],[543,1014]]
};
export function mapped(p,width,g,safe,size,fill){
 const left=safe('left'),top=safe('top'),w=width-left-safe('right'),h=g.top-top;
 const y0=g.top+g.gap,low=g.bottom-safe('bottom'),x=w/951,y=low/486,t=h/570;
 const bw=915*x,bh=458*t,game=Math.min(bw,bh*1.5);
 const screen={game,cx:left+476.5*x,cy:top+259*t,sx:fill?bw/game:1,sy:fill?bh*1.5/game:1};
 const factor=({S:.92,M:1,L:1.12})[size]||1;
 const rects={};
 function add(id,[u,v],a,b){
  const cx=left+u*x,cy=y0+(v-570)*y;
  rects[id]=[cx,cy,a,Math.min(b,2*(low+y0-cy))];
 }
 add('dpad',p[0],p[0][2]*x,p[0][3]*y);
 for(const [id,i] of [['a',1],['b',2]])add(id,p[i],Math.min(110*x,Math.max(40,92*x*factor)),Math.min(155*y,Math.max(40,92*y*factor)));
 for(const [id,i] of [['l',5],['r',6]]){
  const [u,a]=p[i],ht=Math.min(g.gap?Infinity:160*t,130*y,Math.max(38,52*y*factor));
  rects[id]=[left+u*x,g.gap?y0+ht/2:g.top,a*x,ht];
 }
 for(const [id,i] of [['select',7],['start',8]])add(id,p[i],Math.min(124*x,Math.max(46,102*x*factor)),Math.max(38,40*y*factor));
 const dx=Math.abs(p[3][0]-p[4][0])*x,dy=Math.abs(p[3][1]-p[4][1])*y;
 const mw=Math.max(40,46*x*factor),mh=Math.max(40,41*y*factor);
 const horizontal=dx/mw>dy/mh;
 for(const [id,i] of [['menu',3],['fast',4]])add(id,p[i],horizontal?Math.min(mw,dx-.5):mw,horizontal?mh:Math.min(mh,dy-.5));
 return {screen,rects,art:{left,top,w,h,y0,low}};
}
export function placeMapped(root,box){
 const px=(key,val)=>root.style.setProperty('--map-'+key,val+'px');
 for(const [key,val] of Object.entries(box.art))px(key,val);
 for(const [id,rect] of Object.entries(box.rects))rect.forEach((v,i)=>px(id+'-'+['x','y','w','h'][i],v));
}
export const known={"c3c3abf090494ead802c6cf4": "blastoise", "9d38334f14d8492aeb149087": "charizard", "e0307fda05a8eb8628d7cf1f": "garchomp", "de42c65087c4e103b41cf89d": "greninja", "61ab6b3073bdbf1b7202e25f": "lucario", "6661d371eed97394027d1845": "lugia", "d9371e43af6920dcac1b6548": "mewtwo", "a74fc63fec12469e4c4a1a88": "pikachu", "8d4329cfe0607d00f2d38260": "rayquaza", "7a8654680eb3d944c6ba3f59": "venusaur"};
