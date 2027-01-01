// Calls into Oalith's Rust code, compiled to WebAssembly (wasm/oalith-parser):
// text goes in, JSON comes out.
export interface OalithWasm {
  memory: WebAssembly.Memory;
  alloc(len: number): number;
  free(ptr: number, len: number): void;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export async function load<T extends OalithWasm>(url: string): Promise<T> {
  const response = await fetch(url);
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {});
  return instance.exports as unknown as T;
}

export function call<R>(wasm: OalithWasm, text: string, run: (ptr: number, len: number) => number): R {
  const bytes = encoder.encode(text);
  const ptr = wasm.alloc(bytes.length);
  new Uint8Array(wasm.memory.buffer, ptr, bytes.length).set(bytes);
  const result = run(ptr, bytes.length);
  wasm.free(ptr, bytes.length);
  const size = new DataView(wasm.memory.buffer).getUint32(result, true);
  const json = decoder.decode(new Uint8Array(wasm.memory.buffer, result + 4, size));
  wasm.free(result, size + 4);
  return JSON.parse(json);
}

/** Starts a demo shortly before it scrolls into view. */
export function whenNear(el: Element, start: () => Promise<void>) {
  new IntersectionObserver((entries, watcher) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watcher.disconnect();
    start().catch(() => { /* the worked example in the HTML stays */ });
  }, { rootMargin: '600px 0px' }).observe(el);
}
