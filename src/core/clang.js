// Biên dịch C sang WebAssembly bằng clang (bản YoWASP chạy trong WebAssembly).
// Dùng chung cho Web Worker trên trang và script kiểm tra trên Node.
// runClang được truyền vào từ ngoài vì trang và Node nạp gói theo hai cách khác nhau.

// Cờ biên dịch: chuẩn C11 như gcc của script kiểm tra; ngăn xếp 8 MB để đệ quy sâu chạy được như trên máy.
export const CO_BIEN_DICH = ['-std=c11', '-O1', '-Wall', '-fsanitize=signed-integer-overflow,integer-divide-by-zero,bounds,shift', '-fsanitize-trap=all', '-Wl,-z,stack-size=8388608', '-Wl,--initial-memory=33554432'];

const dec = new TextDecoder();

// Biên dịch kèm file này để stdout không dùng bộ đệm: nếu chương trình dừng giữa chừng
// thì những gì đã printf vẫn hiện ra, giống khi chạy trong cửa sổ dòng lệnh.
const KHOI_DONG = `#include <stdio.h>
__attribute__((constructor)) static void nmlt_khoi_dong(void) { setvbuf(stdout, NULL, _IONBF, 0); }
`;

export async function bienDichClang(runClang, nguon, { canhBaoLoi = true } = {}) {
  let loi = '';
  const ghiLoi = (b) => {
    if (b) loi += dec.decode(b, { stream: true });
  };
  let out;
  try {
    out = await runClang(['clang', ...CO_BIEN_DICH, '-o', 'a.wasm', 'bai.c', 'nmlt_khoi_dong.c', '-lm'], { 'bai.c': nguon, 'nmlt_khoi_dong.c': KHOI_DONG }, { stderr: ghiLoi, stdout: ghiLoi });
  } catch (e) {
    if (e && 'code' in e) return { ok: false, loi: loi || 'Lỗi biên dịch', dongLoi: timDongLoi(loi) };
    return { ok: false, loi: 'Trình biên dịch gặp sự cố: ' + (e?.message ?? e), dongLoi: [] };
  }
  const wasm = out['a.wasm'];
  if (!wasm) return { ok: false, loi: loi || 'Lỗi biên dịch', dongLoi: timDongLoi(loi) };
  return { ok: true, wasm, canhBao: loi, dongCanhBao: canhBaoLoi ? timDongLoi(loi) : [] };
}

/** Lấy số dòng từ thông báo của clang, ví dụ "bai.c:5:3: error: ...". Chỉ lấy dòng có error. */
export function timDongLoi(thongBao, loai = 'error') {
  const s = new Set();
  const re = new RegExp(`bai\\.c:(\\d+):\\d+: (?:fatal )?${loai}`, 'g');
  for (const m of String(thongBao).matchAll(re)) s.add(Number(m[1]));
  return [...s].sort((a, b) => a - b);
}
