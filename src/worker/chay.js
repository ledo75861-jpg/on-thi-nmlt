// Web Worker chạy chương trình đã biên dịch. Trang ngắt worker này khi quá giờ (vòng lặp vô hạn).
import { chayWasm } from '../core/chay-wasm.js';

self.onmessage = ({ data }) => {
  const { id, wasm, opts } = data;
  try {
    const mod = new WebAssembly.Module(wasm);
    self.postMessage({ id, r: chayWasm(mod, opts) });
  } catch (e) {
    self.postMessage({ id, r: { loiChay: String(e?.message ?? e), stdout: '', tep: {} } });
  }
};
