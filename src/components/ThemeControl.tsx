import { useEffect, useId, useRef, useState } from "react";

type Theme = "system" | "light" | "dark";
const key = "ochre-theme";
const options: {value:Theme;label:string}[] = [
  {value:"system",label:"System"},
  {value:"light",label:"Light"},
  {value:"dark",label:"Dark"},
];
function ThemeIcon({theme}:{theme:Theme}) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {theme==="light" ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/></> :
     theme==="dark" ? <path d="M20.7 14.2A9 9 0 0 1 9.8 3.3 9 9 0 1 0 20.7 14.2Z"/> :
     <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>}
  </svg>;
}
export default function ThemeControl({onOpen}:{onOpen?:()=>void}) {
  const id=useId();
  const [choice, setChoice] = useState<Theme>(() => {
    try { const value = localStorage.getItem(key); if (value === "light" || value === "dark") return value; } catch {}
    return "system";
  });
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const items=useRef<(HTMLButtonElement|null)[]>([]);
  const label=options.find(o=>o.value===choice)!.label;
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = choice === "system" ? (media.matches ? "dark" : "light") : choice;
      document.documentElement.dataset.theme = theme;
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute("content", theme === "dark" ? "#0D0D0B" : "#FAF8F2");
    };
    apply(); media.addEventListener("change", apply);
    try { localStorage.setItem(key, choice); } catch {}
    return () => media.removeEventListener("change", apply);
  }, [choice]);
  useEffect(()=>{
    if(!open)return;
    items.current[options.findIndex(o=>o.value===choice)]?.focus();
    const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false)};
    document.addEventListener("pointerdown",outside);
    return()=>document.removeEventListener("pointerdown",outside);
  },[open,choice]);
  function dismiss(){setOpen(false);trigger.current?.focus();}
  function show(){onOpen?.();setOpen(true);}
  function choose(value:Theme){
    // Commit the preference before returning to the caller (including an immediate reload).
    try { localStorage.setItem(key,value); } catch {}
    setChoice(value);dismiss();
  }
  return <div ref={root} className="theme-control" onBlur={e=>{if(e.relatedTarget instanceof Node && !root.current?.contains(e.relatedTarget))setOpen(false);}}>
    <button type="button" ref={trigger} className="theme-trigger" aria-label={`Color theme: ${label}`} title={`Color theme: ${label}`} aria-haspopup="menu" aria-expanded={open} aria-controls={id}
      onClick={()=>open?dismiss():show()}
      onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();show();}}}>
      <ThemeIcon theme={choice}/>
    </button>
    {open&&<div id={id} className="theme-menu" role="menu" aria-label="Color theme" onKeyDown={e=>{
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();dismiss();return;}
      const i=items.current.findIndex(node=>node===document.activeElement);
      let next=-1;if(e.key==="ArrowDown"||e.key==="ArrowRight")next=(i+1)%options.length;else if(e.key==="ArrowUp"||e.key==="ArrowLeft")next=(i+options.length-1)%options.length;else if(e.key==="Home")next=0;else if(e.key==="End")next=options.length-1;
      if(next>=0){e.preventDefault();items.current[next]?.focus();}
    }}>
      {options.map(({value,label},i)=><button key={value} type="button" role="menuitemradio" aria-checked={choice===value} ref={node=>{items.current[i]=node}} onClick={()=>choose(value)}><ThemeIcon theme={value}/><span>{label}</span>{choice===value&&<span aria-hidden="true" className="theme-check">✓</span>}</button>)}
    </div>}
  </div>;
}
