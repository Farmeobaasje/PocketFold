  // Preserve a fast press and its release across separate SDL reads.
  const native=navigator.getGamepads?.bind(navigator);
  const keys=['cross','circle','square','triangle','l','r','','','select','start','','','up','down','left','right'];
  const slots=keys.map(()=>({physical:false,queue:[],until:0}));
  function sample(){
    const now=performance.now();
    for(let i=0;i<slots.length;i++){
      const s=slots[i];
      if(!s.queue.length||now<s.until)continue;
      const next=s.queue.shift();
      pad.buttons[i]={pressed:next,touched:next,value:+next};
      s.until=now+(next?(i>=12?15:31):9);
      pad.timestamp=now;
    }
  }
  function readPads(){
    sample();
    let pads=[];
    try{pads=native?.()||[]}catch{}
    const first=pads[0];
    const current=first?{...pad,
      buttons:pad.buttons.map((b,i)=>first.buttons[i]?.pressed?first.buttons[i]:b),
      axes:pad.axes.map((a,i)=>a||first.axes[i]||0),
      timestamp:Math.max(pad.timestamp,first.timestamp||0)
    }:pad;
    return pads.length<=1?[current]:[current,...Array.prototype.slice.call(pads,1)];
  }
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:readPads});
  controls((buttons,axes)=>{
    if(axes[2]<-.48)buttons.add('left');
    if(axes[2]>.48)buttons.add('right');
    if(axes[3]<-.48)buttons.add('up');
    if(axes[3]>.48)buttons.add('down');
    pad.axes=[axes[0],axes[1],0,0];
    pad.timestamp=performance.now();
    keys.forEach((key,i)=>{
      const s=slots[i],pressed=buttons.has(key);
      if(s.physical===pressed)return;
      s.physical=pressed;
      if(s.queue.length>=4)s.queue.splice(0,2);
      s.queue.push(pressed);
    });
  });
  function clearPSP(){
    slots.forEach((s,i)=>{
      s.physical=false;s.queue.length=0;s.until=0;
      pad.buttons[i]={pressed:false,touched:false,value:0};
    });
    pad.axes=[0,0,0,0];pad.timestamp=performance.now();
  }
  addEventListener('blur',clearPSP);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearPSP()});
