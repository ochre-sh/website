import { useState, useEffect } from "react";
import ControlIcon from "./components/ControlIcon";
import type { ReactNode } from "react";

const KEYWORDS = new Set([
  "fn",
  "let",
  "var",
  "struct",
  "enum",
  "impl",
  "import",
  "match",
  "if",
  "else",
  "while",
  "for",
  "in",
  "return",
  "break",
  "continue",
  "spawn",
  "true",
  "false",
  "self",
]);

const BUILTIN_TYPES = new Set([
  "Int",
  "Float",
  "Bool",
  "Str",
  "Void",
  "List",
  "Map",
  "Task",
  "Channel",
  "Some",
  "None",
  "Ok",
  "Err",
]);

const TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|'(?:[^']*)'|"(?:\\.|[^"\\])*"|\b\d+(?:_\d+)*(?:\.\d+(?:_\d+)*)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|=>|->|\?\?|\.\.|==|!=|<=|>=|&&|\|\||[+\-*/%=<>!?])/g;

export function highlightOchre(code: string, padLastLine=true): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  TOKEN_RE.lastIndex = 0;
  while ((match = TOKEN_RE.exec(code)) !== null) {
    const start = match.index;
    const text = match[0];

    if (start > lastIndex) {
      nodes.push(code.slice(lastIndex, start));
    }

    let cls = "";
    if (
      text.startsWith("//") ||
      text.startsWith("/*") ||
      (text.startsWith("#") && !code.slice(start, start + 2).startsWith("#{"))
    ) {
      cls = "tok-comment";
    } else if (text.startsWith('"') || text.startsWith("'")) {
      cls = "tok-string";
    } else if (/^\d/.test(text)) {
      cls = "tok-number";
    } else if (/^[A-Za-z_]/.test(text)) {
      if (KEYWORDS.has(text)) {
        cls = "tok-kw";
      } else if (BUILTIN_TYPES.has(text) || /^[A-Z]/.test(text)) {
        cls = "tok-type";
      } else if (code[TOKEN_RE.lastIndex] === "(") {
        cls = "tok-fn";
      } else {
        cls = "tok-ident";
      }
    } else {
      cls = "tok-op";
    }

    nodes.push(
      <span key={key++} className={cls}>
        {text}
      </span>
    );
    lastIndex = TOKEN_RE.lastIndex;
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex));
  }

  // Ensure trailing newline renders with height in <pre>
  if (code.endsWith("\n") && padLastLine) {
    nodes.push("\n");
  }

  return nodes;
}

function highlightShell(code:string){
  return code.split(/(\s+)/).map((part,index)=>{
    if(!part.trim())return part;
    const style = /^(ochre|cd|time)$/.test(part) ? "tok-kw"
      : part.startsWith("-") ? "tok-type"
      : part.includes("/") || part.endsWith(".och") ? "tok-string" : "tok-fn";
    return <span className={style} key={index}>{part}</span>;
  });
}

export function Snippet({code, plain=false, className="", focus, error=false}: {focus?:string; error?:boolean; code:string; plain?:boolean; className?:string}) {
  const [message,setMessage] = useState("");
  useEffect(()=>{
    if (!message) return;
    const timer=setTimeout(()=>setMessage(""),2000);
    return ()=>clearTimeout(timer);
  },[message]);
  async function copy() {
    try { await navigator.clipboard.writeText(code); setMessage("Copied"); }
    catch { setMessage("Select the code to copy"); }
  }
  const start=focus ? code.indexOf(focus) : -1;
  const content=focus && start>=0 ? <>
    {highlightOchre(code.slice(0,start),false)}<mark key={focus} data-error={error}>{focus}</mark>{highlightOchre(code.slice(start+focus.length))}
  </> : highlightOchre(code);
  return <div className="snippet">
    <pre className={className} tabIndex={0} aria-label="Code example"><code>{plain?highlightShell(code):content}</code></pre>
    <button type="button" aria-label="Copy code" title="Copy code" onClick={copy}><ControlIcon name={message==="Copied"?"check":"copy"}/></button>
    <span role="status">{message}</span>
  </div>;
}

export function OchreCode({code}: {code:string}) {
  return <Snippet className="feature-code-box" plain={/^ochre\s/.test(code)} code={code}/>;
}
