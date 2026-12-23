// Canvas coordinates in CSS pixels. A measured segment boundary takes priority
// over estimates. Manual calibration is shared by all artwork profiles.
export function hinge({width,height,seg,cssTop,cssBottom,origin=0,touch,manual}){
 const clamp=p=>Math.max(35,Math.min(65,p));
 const valid=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a>=height*.32&&b>=a&&b<=height*.68&&b-a<=height*.12;
 let a=seg.rows===2?seg.foldTop-origin:NaN,b=seg.rows===2?seg.foldBottom-origin:NaN;
 if(!valid(a,b)){a=cssTop-origin;b=cssBottom-origin}
 const detected=valid(a,b);
 const gap=detected?b-a:0;
 const fallback=50;
 const fixed=Number.isFinite(manual);
 const center=fixed?height*clamp(manual)/100:detected?(a+b)/2:height*fallback/100;
 const top=center-gap/2;
 return {g:{top,gap,bottom:height-top-gap},center,percent:Math.round(1000*center/height)/10,detected};
}
