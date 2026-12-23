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

export function highlightOchre(code: string): ReactNode[] {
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
  if (code.endsWith("\n")) {
    nodes.push("\n");
  }

  return nodes;
}

export function OchreCode({ code }: { code: string }) {
  return (
    <pre className="feature-code-box" tabIndex={0} aria-label="Code example">
      <code>{highlightOchre(code)}</code>
    </pre>
  );
}
