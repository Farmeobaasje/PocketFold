  // A single captured contact can change direction without lifting.
  const arrows=$("arrows");
  const directions=[...arrows.querySelectorAll("[data-b]")];
  const domState=()=>{for(const key of directions)key.classList.toggle("active",[...held.values()].some(v=>v.dirs?.includes(key.dataset.b)))};
  function move(e,el,box){
    const id=e.pointerId,prev=held.get(id);
    if(!box)box=prev.box;
    if(!box.width||!box.height)return;
    const dx=(e.clientX-box.left)*2/box.width-1,dy=(e.clientY-box.top)*2/box.height-1;
    const distance=Math.hypot(dx,dy);
    if(el===arrows){
      const dirs=[];
      if(distance>.15){
        if(Math.abs(dx)>.45*Math.abs(dy))dirs.push(dx<0?"left":"right");
        if(Math.abs(dy)>.45*Math.abs(dx))dirs.push(dy<0?"up":"down");
      }
      if(prev&&prev.dirs.join()==dirs.join())return;
      held.set(id,{dirs,box,el});update();domState();
    }else{
      const gain=distance<=.045?0:Math.min(1,(distance-.045)/.62)/distance;
      const x=Math.round(dx*gain*127)/127,y=Math.round(dy*gain*127)/127;
      if(prev&&prev.x===x&&prev.y===y)return;
      held.set(id,{i:Number(el.dataset.stick)*2,x,y,el,box});update();
      el.firstElementChild.style.transform="translate("+x*32+"%,"+y*32+"%)";
    }
  }
  for(const el of [arrows,...document.querySelectorAll("[data-b],.stick")]){
    if(el!==arrows&&arrows.contains(el))continue;
    const motion=el===arrows||!el.dataset.b;
    el.onpointerdown=e=>{
      e.preventDefault();
      if(el!==arrows&&motion&&el.classList.contains("active"))return;
      el.setPointerCapture(e.pointerId);
      if(motion)move(e,el,el.getBoundingClientRect());
      else{held.set(e.pointerId,{b:el.dataset.b,el});update()}
      el.classList.add("active");
      if(e.pointerType==="touch")pfPulse(kind);
    };
    if(motion){
      const onMove=e=>{if(held.get(e.pointerId)?.el===el)move(e,el)};
      el.addEventListener("pointermove",onMove);
      if("onpointerrawupdate" in window)el.addEventListener("pointerrawupdate",onMove);
    }
    el.onpointerup=el.onlostpointercapture=el.onpointercancel=e=>{
      if(held.get(e.pointerId)?.el!==el)return;
      held.delete(e.pointerId);update();
      if(el===arrows)domState();
      if(![...held.values()].some(v=>v.el===el)){
        el.classList.remove("active");
        if(motion&&el!==arrows)el.firstElementChild.style.transform="";
      }
    };
  }
