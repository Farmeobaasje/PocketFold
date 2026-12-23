// CSS pixel bounds in the lower half, measured from the end of the hinge.
export function controls(width,bottom,size,inset=0,left=0,right=0){
 const factor=({S:.85,M:1,L:1.15})[size]||1;
 const edge=Math.max(width*.05,Math.max(left,right)+5);
 const half=width/2,side=Math.max(54,half-edge-38);
 const usable=Math.max(72,bottom-inset);
 const d=Math.floor(Math.min(side,usable*.48,176,Math.min(width*.32,usable*.46,170)*factor));
 const ab=Math.min(Math.floor((side-7)/2),Math.max(44,Math.round(d*.46)));
 const step=Math.min(46,Math.floor(usable*.26));
 const startH=Math.min(44,Math.max(22,Math.floor(usable*.17)),Math.floor(usable*.22));
 return {edge,d,ab,step,center:Math.round(usable*.45),startH,
  startY:Math.round(usable*.97)-startH,ay:Math.max(26+Math.ceil(ab/2),Math.round(usable*.45)),by:Math.round(usable*.59),
  dy:Math.round(usable*.5),startW:Math.min(90,Math.floor(width*.19))};
}
