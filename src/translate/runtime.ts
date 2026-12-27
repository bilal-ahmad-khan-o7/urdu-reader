import * as ort from 'onnxruntime-web/wasm';

/** Points ONNX Runtime at our bundled files; by default it would look for them online. */
export function setupRuntime(base: string): void {
  ort.env.wasm.wasmPaths = { mjs: `${base}ort-wasm-simd-threaded.mjs`, wasm: `${base}ort-wasm-simd-threaded.wasm` };
  // Several threads need an isolated page, which the manifest switches on. Leave some cores for the user.
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.max(1, Math.min(4, Math.floor(navigator.hardwareConcurrency / 2))) : 1;
}
export { ort };
