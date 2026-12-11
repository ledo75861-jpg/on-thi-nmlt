// Web Worker biên dịch C bằng clang WebAssembly. Chỉ tạo khi người dùng vào phần code.
import { bienDichClang } from '../core/clang.js';

// Gói clang lấy fetch lúc được nạp, nên phải thay fetch trước khi import:
// llvm.core.wasm và llvm-resources.tar được tải bản .gz rồi giải nén ngay trong trình duyệt.
const fetchGoc = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, self.location.href);
  const m = url.pathname.match(/\/vendor\/clang\/(llvm\.core\.wasm|llvm-resources\.tar)$/);
  if (!m) return fetchGoc(input, init);
  const r = await fetchGoc(url.href + '.gz', init);
  if (!r.ok) throw new Error(`Không tải được ${m[1]} (${r.status})`);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip')), {
    headers: { 'content-type': m[1].endsWith('.wasm') ? 'application/wasm' : 'application/x-tar' },
  });
};

let runClangPromise = null;
function layRunClang() {
  // Đường dẫn tính lúc chạy để esbuild không gộp gói clang vào file này.
  const url = new URL('./vendor/clang/bundle.js', self.location.href).href;
  runClangPromise ??= import(/* @vite-ignore */ url).then(async (m) => {
    // runClang không chuyển fetchProgress cho lần tải đầu, nên tải trước bằng runLLVM(null) để có tiến độ.
    await m.runLLVM(null, {}, { fetchProgress: ({ totalLength, doneLength }) => self.postMessage({ tienDo: { da: doneLength, tong: totalLength } }) });
    return m.runClang;
  });
  return runClangPromise;
}

self.onmessage = async ({ data }) => {
  const { id, viec, nguon } = data;
  try {
    const runClang = await layRunClang();
    if (viec === 'nap') {
      const r = await bienDichClang(runClang, 'int main(void){return 0;}');
      self.postMessage({ id, r: { ok: r.ok, loi: r.loi } });
      return;
    }
    const r = await bienDichClang(runClang, nguon);
    if (r.ok) self.postMessage({ id, r }, [r.wasm.buffer]);
    else self.postMessage({ id, r });
  } catch (e) {
    runClangPromise = null;
    self.postMessage({ id, r: { ok: false, loi: 'Không tải được trình biên dịch: ' + (e?.message ?? e), dongLoi: [], loiTai: true } });
  }
};
