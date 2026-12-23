import { useCallback, useEffect, useRef, useState } from "react";

interface RunResult {
  runId: number;
  ok: boolean;
  output: string;
  stderr?: string;
  exit_code?: number;
  phase?: "parse" | "typecheck" | "execute";
  outcome?: "ok" | "parse_error" | "type_error" | "runtime_error" | "exit";
  error: string | null;
  ms: number;
}

export function useOchreRun() {
  const active = useRef<Worker | null>(null);
  const timeout = useRef<number | null>(null);
  const counter = useRef(0);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [notice, setNotice] = useState("");

  const dispose = useCallback(() => {
    if (timeout.current !== null) {
      window.clearTimeout(timeout.current);
      timeout.current = null;
    }
    active.current?.terminate();
    active.current = null;
  }, []);
  useEffect(() => dispose, [dispose]);

  const clear = useCallback((message = "") => {
    dispose();
    setRunning(false);
    setResult(null);
    setNotice(message);
  }, [dispose]);

  const run = useCallback((source: string) => {
    clear();
    setRunning(true);
    const failure = "The browser runtime could not finish. Try running again.";
    try {
      const worker = new Worker(new URL("./run.worker.ts", import.meta.url), { type: "module" });
      active.current = worker;
      timeout.current = window.setTimeout(() => {
        if (active.current === worker) clear("Execution timed out after 15 seconds. Edit the code or run again.");
      }, 15000);
      worker.onmessage = ({ data }) => {
        if (active.current !== worker) return;
        if (!data) return clear(failure);
        dispose();
        setResult({ ...data, runId: ++counter.current });
        setRunning(false);
      };
      worker.onerror = () => {
        if (active.current === worker) clear(failure);
      };
      worker.postMessage(source);
    } catch {
      clear(failure);
    }
  }, [clear, dispose]);

  return { run, result, running, notice, clear, stop: () => clear("Stopped. Edit the code or run again.") };
}
