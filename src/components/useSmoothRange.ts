import { useEffect, useRef, useState, type KeyboardEvent } from "react";

// Follow the pointer at full resolution. Ease onto a valid integer on release.
export function useSmoothRange(initial:number,min:number,max:number) {
  const [position,setPosition]=useState(initial);
  const current=useRef(initial);
  const frame=useRef(0);
  const target=useRef(initial);
  function cancel(){cancelAnimationFrame(frame.current)}
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  function move(n:number){
    cancel();
    current.current=target.current=n;
    setPosition(n);
  }
  function settle(n=Math.round(current.current)){
    cancel();
    const end=Math.min(max,Math.max(min,n));
    const from=current.current;
    if(from===end || window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      move(end);
      return;
    }
    target.current=end;
    const start=performance.now();
    function tick(now:number){
      const t=Math.max(0,Math.min(1,(now-start)/180));
      current.current=end+(from-end)*(1-t)**3;
      setPosition(current.current);
      if(t<1) frame.current=requestAnimationFrame(tick);
    }
    frame.current=requestAnimationFrame(tick);
  }
  function key(event:KeyboardEvent<HTMLInputElement>){
    const delta:Record<string,number>={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:3,PageDown:-3};
    if(!(event.key in delta) && !["Home","End"].includes(event.key))return;
    event.preventDefault();
    settle(event.key==="Home"?min:event.key==="End"?max:Math.round(target.current)+delta[event.key]);
  }
  return {position,current,move,settle,range:{
    min,max,step:"any",value:position,
    onPointerDown:cancel,onLostPointerCapture:()=>settle(),onPointerUp:()=>settle(),onPointerCancel:()=>settle(),
    onKeyDown:key,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>move(Number(e.target.value)),
  }};
}
