// Browser frame cadence, not emulated GBA fps.
export function governor(){
 let last=null,start=null,count=0,slow=0,calm=0;
 return function tick(now,ratio,limit,adaptive){
  if(last===null){start=last=now;return}
  const dt=now-last;last=now;
  if(dt>500||dt<=0){start=now;count=slow=calm=0;return}
  count++;if(dt>32)slow++;
  if(now-start<1200)return;
  const hz=Math.round(count*1000/(now-start)),stalled=slow;
  let next=ratio;
  if(adaptive){
   if(hz<42||slow>=4){next=Math.max(1.5,ratio-.5);calm=0}
   else if(hz>=55&&slow===0){if(++calm>=5){next=Math.min(limit,ratio+.5);calm=0}}
   else calm=0;
  }
  start=now;count=slow=0;
  return {hz,stalled,next};
 };
}
