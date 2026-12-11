// Chạy một chương trình WebAssembly (WASI) đã biên dịch, với stdin và file ảo.
// Hàm đồng bộ: trên trang phải gọi trong Web Worker để có thể ngắt khi quá giờ.
import { Wasi } from './wasi.js';

const enc = new TextEncoder();

export function chayWasm(wasm, { stdin = '', tepVao = {}, tepRa = [], gioiHanOutput = 1 << 20 } = {}) {
  const fs = new Map();
  for (const [ten, nd] of Object.entries(tepVao)) fs.set('/' + ten.replace(/^\/+/, ''), enc.encode(nd));
  const wasi = new Wasi({ args: ['a.out'], fs, stdin, gioiHanOutput });
  let ma = 0;
  let loiChay = null;
  try {
    const mod = wasm instanceof WebAssembly.Module ? wasm : new WebAssembly.Module(wasm);
    const inst = new WebAssembly.Instance(mod, wasi.imports());
    ma = wasi.chay(inst);
  } catch (e) {
    loiChay = moTaLoiChay(e);
  }
  const tep = {};
  for (const ten of tepRa) tep[ten] = wasi.docFile('/' + ten);
  return { stdout: wasi.layStdout(), stderr: wasi.layStderr(), ma, loiChay, tep };
}

export function moTaLoiChay(e) {
  const m = String(e?.message ?? e);
  if (/quá nhiều/.test(m)) return m;
  if (/out of bounds/i.test(m)) return 'Lỗi khi chạy: truy cập bộ nhớ ngoài vùng cho phép (thường do vượt chỉ số mảng hoặc con trỏ sai).';
  if (/divide by zero|division by zero|integer overflow/i.test(m)) return 'Lỗi khi chạy: chia cho 0.';
  if (/unreachable/i.test(m))
    return 'Lỗi khi chạy: chương trình dừng bất thường. Thường do tràn số nguyên có dấu (lưu ý: trên trang này long chỉ có 4 byte, cần số lớn thì dùng long long), chia cho 0, dùng chỉ số ngoài mảng, hoặc gọi abort/assert.';
  if (/call stack|stack overflow|too much recursion/i.test(m)) return 'Lỗi khi chạy: tràn ngăn xếp (thường do đệ quy không dừng).';
  return 'Lỗi khi chạy: ' + m;
}
