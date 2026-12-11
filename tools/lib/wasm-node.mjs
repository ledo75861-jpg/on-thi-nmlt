// Chạy C bằng clang WebAssembly trên Node, giống hệt cách trang web chạy, có giới hạn thời gian.
import { Worker } from 'node:worker_threads';
import { runClang } from '@yowasp/clang';
import { bienDichClang } from '../../src/core/clang.js';

const WORKER = `
import { parentPort } from 'node:worker_threads';
import { chayWasm } from ${JSON.stringify(new URL('../../src/core/chay-wasm.js', import.meta.url).href)};
parentPort.on('message', ({ id, wasm, opts }) => {
  try { parentPort.postMessage({ id, r: chayWasm(wasm, opts) }); }
  catch (e) { parentPort.postMessage({ id, r: { loiChay: String(e) } }); }
});
`;

export class WasmNode {
  constructor() {
    this.id = 0;
    this._moi();
  }
  _moi() {
    this.w = new Worker(new URL('data:text/javascript,' + encodeURIComponent(WORKER)));
    this.w.unref();
    this.cho = new Map();
    this.w.on('message', ({ id, r }) => {
      const c = this.cho.get(id);
      if (c) {
        this.cho.delete(id);
        c(r);
      }
    });
  }
  bienDich(nguon) {
    return bienDichClang(runClang, nguon);
  }
  chay(wasm, opts = {}, gioiHanMs = 3000) {
    const id = ++this.id;
    return new Promise((res) => {
      const t = setTimeout(() => {
        this.cho.delete(id);
        this.w.terminate();
        this._moi();
        res({ quaGio: true, stdout: '', tep: {} });
      }, gioiHanMs);
      this.cho.set(id, (r) => {
        clearTimeout(t);
        res(r);
      });
      this.w.postMessage({ id, wasm, opts });
    });
  }
  async bienDichVaChay(nguon, opts = {}, gioiHanMs = 3000) {
    const b = await this.bienDich(nguon);
    if (!b.ok) return { bienDichOk: false, loi: b.loi, dongLoi: b.dongLoi };
    return { bienDichOk: true, ...(await this.chay(b.wasm, opts, gioiHanMs)) };
  }
  dong() {
    this.w.terminate();
  }
}
