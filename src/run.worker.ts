import initWasm, { run_ochre } from "./wasm/ochre_wasm";

self.onmessage = async ({ data }: MessageEvent<string>) => {
  try {
    await initWasm();
    const start = performance.now();
    const result = JSON.parse(run_ochre(data));
    self.postMessage({ ...result, ms: performance.now() - start });
  } catch {
    self.postMessage(null);
  }
};
