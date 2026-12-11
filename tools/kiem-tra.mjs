#!/usr/bin/env node
// Script kiểm tra dùng chung cho mọi thread nội dung. Chạy trên mỗi pull request (CI).
//
//   npm run kiem-tra                 kiểm toàn bộ content/
//   npm run kiem-tra -- --chuong c05 chỉ chạy code của chương c05 (định dạng vẫn kiểm tất cả)
//   npm run kiem-tra -- --noi-dung tests/fixtures/content   kiểm thư mục khác
//
// Kiểm:
//  1. Định dạng dữ liệu (docs/data-format.md).
//  2. Câu có code: chạy gcc (-O0 có sanitizer, -O2) và clang; ba lần chạy phải giống nhau và
//     giống đáp án. Khác nhau nghĩa là kết quả phụ thuộc trình biên dịch → báo lỗi.
//     Chạy thêm trình chạy của trang (clang WebAssembly, máy 32-bit): nếu khác gcc thì đề phải ghi "máy 64-bit".
//  3. Bài code: lời giải mẫu qua mọi testcase trên gcc, clang và trình chạy của trang.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { docNoiDung } from './lib/noi-dung.mjs';
import { bienDichVaChay, bienDich, cacCauHinhCoSan } from './lib/gcc.mjs';
import { WasmNode } from './lib/wasm-node.mjs';
import { CO_BIEN_DICH } from '../src/core/clang.js';
import { khopOutput, khopGiaTri, chuanHoaOutput } from '../src/core/so-sanh.js';

const args = process.argv.slice(2);
const lay = (ten) => {
  const i = args.indexOf(ten);
  return i >= 0 ? args[i + 1] : undefined;
};
const thuMuc = lay('--noi-dung') ?? 'content';
const chiChuong = lay('--chuong')?.split(',');

const { chuong, loi, viec } = docNoiDung(thuMuc, { chiChuong });
const cauHinh = cacCauHinhCoSan();
if (!cauHinh.includes('gcc -O0 sanitize')) {
  console.error('Không tìm thấy gcc. Cài gcc rồi chạy lại.');
  process.exit(2);
}
if (!cauHinh.includes('clang -O1 sanitize')) loi.canh('máy kiểm tra', 'không có clang trên máy nên bỏ qua bước so gcc với clang (CI vẫn chạy bước này)');

// Bộ nhớ đệm kết quả biên dịch của trình chạy trang, theo mã băm mã nguồn.
const DEM = '.cache/wasm';
mkdirSync(DEM, { recursive: true });
const web = new WasmNode();
async function bienDichWeb(nguon) {
  const k = createHash('sha1').update(JSON.stringify(CO_BIEN_DICH) + '\0' + nguon).digest('hex');
  const f = join(DEM, k + '.wasm');
  const fl = join(DEM, k + '.err');
  if (existsSync(f)) return { ok: true, wasm: readFileSync(f) };
  if (existsSync(fl)) return { ok: false, loi: readFileSync(fl, 'utf8') };
  const r = await web.bienDich(nguon);
  if (r.ok) writeFileSync(f, r.wasm);
  else writeFileSync(fl, r.loi);
  return r;
}
async function chayWeb(nguon, opts, gioiHanMs) {
  const b = await bienDichWeb(nguon);
  if (!b.ok) return { bienDichOk: false, loi: b.loi };
  return { bienDichOk: true, ...(await web.chay(b.wasm, opts, gioiHanMs)) };
}

const rutGon = (s, n = 600) => (s.length > n ? s.slice(0, n) + '…' : s);
const tomTatLoi = (s) => rutGon(String(s).split('\n').filter((d) => /error|lỗi|runtime error|ERROR/i.test(d)).slice(0, 4).join('\n') || String(s));
const hien = (s) => JSON.stringify(s);

let soCauCode = new Set();
let soBienThe = 0;
let soBai = new Set();
let soTest = 0;
let soCodeThe = 0;

for (const v of viec) {
  const tepRaTen = Object.keys(v.tepRa ?? {});
  const opts = { stdin: v.stdin ?? '', tepVao: v.tepVao ?? {}, tepRa: tepRaTen, gioiHanMs: (v.gioiHanMs ?? 2000) + 2000 };

  if (v.kieu === 'chi-bien-dich') {
    const b = bienDich(v.nguon);
    if (!b.ok) loi.them(v.noi, 'khung code không biên dịch được bằng gcc:\n' + tomTatLoi(b.loi));
    const w = await bienDichWeb(v.nguon);
    if (!w.ok) loi.them(v.noi, 'khung code không biên dịch được trên trang:\n' + tomTatLoi(w.loi));
    continue;
  }

  if (v.kieu === 'loi-bien-dich') {
    soCauCode.add(v.id);
    soBienThe++;
    for (const ch of cauHinh) {
      const b = bienDich(v.nguon, ch);
      if (b.ok) loi.them(v.noi, `câu "lỗi biên dịch" nhưng ${ch} biên dịch được`);
    }
    continue;
  }

  // Chạy trên các cấu hình gcc/clang.
  const kq = {};
  let hong = false;
  for (const ch of cauHinh) {
    const r = bienDichVaChay(v.nguon, ch, opts);
    kq[ch] = r;
    if (!r.bienDichOk) {
      loi.them(v.noi, `${ch} báo lỗi biên dịch:\n${tomTatLoi(r.loi)}`);
      hong = true;
      break;
    }
    if (r.quaGio) {
      loi.them(v.noi, `${ch}: chạy quá thời gian (vòng lặp vô hạn?)`);
      hong = true;
      break;
    }
    if (r.ma !== 0) {
      loi.them(v.noi, `${ch}: chương trình dừng với mã ${r.ma}. ${tomTatLoi(r.stderr)}`.trim());
      hong = true;
      break;
    }
  }
  if (hong) continue;
  const goc = kq['gcc -O0 sanitize'];
  for (const ch of cauHinh) {
    if (chuanHoaOutput(kq[ch].stdout) !== chuanHoaOutput(goc.stdout))
      loi.them(v.noi, `kết quả phụ thuộc trình biên dịch: gcc -O0 in ${hien(goc.stdout)}, ${ch} in ${hien(kq[ch].stdout)}. Loại câu này hoặc sửa code.`);
    for (const t of tepRaTen)
      if (chuanHoaOutput(kq[ch].tep[t] ?? '') !== chuanHoaOutput(goc.tep[t] ?? ''))
        loi.them(v.noi, `file ${t} khác nhau giữa gcc -O0 và ${ch}`);
  }

  if (v.kieu === 'test') {
    soBai.add(v.id);
    soTest++;
    if (!khopOutput(goc.stdout, v.mong)) loi.them(v.noi, `lời giải mẫu in ${hien(goc.stdout)} nhưng testcase ghi ${hien(v.mong)}`);
    for (const [t, nd] of Object.entries(v.tepRa ?? {}))
      if (!khopOutput(goc.tep[t] ?? '', nd)) loi.them(v.noi, `file ${t}: lời giải mẫu ghi ${hien(goc.tep[t])}, testcase ghi ${hien(nd)}`);
    // Testcase chấm trên trang nên trình chạy của trang phải cho đúng kết quả đó.
    const w = await chayWeb(v.nguon, opts, v.gioiHanMs ?? 2000);
    if (!w.bienDichOk) loi.them(v.noi, 'lời giải mẫu không biên dịch được trên trang:\n' + tomTatLoi(w.loi));
    else if (w.quaGio) loi.them(v.noi, `lời giải mẫu chạy quá ${v.gioiHanMs ?? 2000} ms trên trang`);
    else if (w.loiChay) loi.them(v.noi, 'lời giải mẫu lỗi khi chạy trên trang: ' + w.loiChay);
    else {
      if (!khopOutput(w.stdout, goc.stdout)) loi.them(v.noi, `trên trang lời giải in ${hien(w.stdout)}, gcc in ${hien(goc.stdout)}. Testcase không được dựa vào kích thước long/con trỏ hay dãy rand().`);
      for (const t of tepRaTen) if (!khopOutput(w.tep[t] ?? '', goc.tep[t] ?? '')) loi.them(v.noi, `file ${t} trên trang khác gcc`);
    }
    continue;
  }

  // Câu hỏi và code trong thẻ: đáp án là kết quả của gcc 64-bit.
  if (v.id) {
    soCauCode.add(v.id);
    soBienThe++;
  } else soCodeThe++;
  const dung = v.kieu === 'gia-tri' ? khopGiaTri(goc.stdout, v.mong) || (v.mongKhac ?? []).some((m) => khopGiaTri(goc.stdout, m)) : khopOutput(goc.stdout, v.mong);
  if (!dung) loi.them(v.noi, `đáp án ghi ${hien(v.mong)} nhưng gcc in ${hien(goc.stdout)}`);
  if (v.kieu === 'gia-tri' && /\n/.test(chuanHoaOutput(goc.stdout))) loi.canh(v.noi, 'đáp án câu điền có nhiều dòng; người làm khó gõ đúng');
  const w = await chayWeb(v.nguon, opts, 3000);
  const khacTrang = !w.bienDichOk || w.quaGio || w.loiChay || !khopOutput(w.stdout, goc.stdout);
  if (khacTrang) {
    const moTa = !w.bienDichOk ? 'không biên dịch được' : w.quaGio ? 'chạy quá giờ' : w.loiChay ? w.loiChay : `in ${hien(w.stdout)}`;
    if (v.chayThu) loi.them(v.noi, `code có nút chạy thử nhưng trên trang ${moTa}, gcc in ${hien(goc.stdout)}`);
    else if (!/64-bit/.test(v.de ?? '')) loi.them(v.noi, `trên máy 32-bit (trình chạy của trang) code ${moTa}, gcc 64-bit in ${hien(goc.stdout)}. Nếu câu hỏi về sizeof/long/con trỏ thì ghi giả định "máy 64-bit" trong đề; nếu phụ thuộc dãy rand() thì loại câu.`);
  }
}
web.dong();

for (const c of loi.canhBao) console.log('⚠ ' + c);
for (const e of loi.loi) console.log('✗ ' + e);
const tongThe = chuong.reduce((s, c) => s + c.the.length, 0);
const tongCau = chuong.reduce((s, c) => s + c.cauHoi.length, 0);
const tongBai = chuong.reduce((s, c) => s + c.baiCode.length, 0);
console.log(
  `\nĐã đọc ${chuong.length} chương: ${tongThe} thẻ, ${tongCau} câu hỏi, ${tongBai} bài code.` +
    `\nĐã chạy gcc/clang/trình chạy trang cho ${soCauCode.size} câu có code (${soBienThe} biến thể), ${soCodeThe} đoạn code trong thẻ, ${soBai.size} bài code (${soTest} testcase).` +
    `\n${loi.loi.length} lỗi, ${loi.canhBao.length} cảnh báo.`,
);
process.exit(loi.loi.length ? 1 : 0);
