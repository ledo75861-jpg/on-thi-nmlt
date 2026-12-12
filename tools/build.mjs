#!/usr/bin/env node
// Build trang tĩnh vào dist/.
//   node tools/build.mjs                      dùng content/
//   node tools/build.mjs --noi-dung <thư mục> dùng thư mục nội dung khác (vd dữ liệu thử)
//
// Danh sách chương được tạo tự động từ các thư mục trong content/ (không ai sửa tay).
import { mkdirSync, rmSync, writeFileSync, readFileSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';
import * as yaml from 'js-yaml';
import { docNoiDung, moRongCau } from './lib/noi-dung.mjs';
import { banSang, banToi, tenBanToi } from './lib/hinh.mjs';

// Chép thư mục hình; mỗi file SVG xuất hai bản (sáng và tối) để hình theo nút đổi giao diện.
function xuatHinh(tu, den) {
  mkdirSync(den, { recursive: true });
  for (const ten of readdirSync(tu, { withFileTypes: true })) {
    const a = join(tu, ten.name);
    const b = join(den, ten.name);
    if (ten.isDirectory()) xuatHinh(a, b);
    else if (/\.svg$/i.test(ten.name)) {
      const svg = readFileSync(a, 'utf8');
      writeFileSync(b, banSang(svg));
      writeFileSync(tenBanToi(b), banToi(svg));
    } else cpSync(a, b);
  }
}

const args = process.argv.slice(2);
const iNoiDung = args.indexOf('--noi-dung');
const thuMucNoiDung = iNoiDung >= 0 ? args[iNoiDung + 1] : 'content';
const DIST = 'dist';
const nhanh = args.includes('--khong-nen');

const { chuong, loi } = docNoiDung(thuMucNoiDung);
if (loi.loi.length) {
  for (const e of loi.loi) console.error('✗ ' + e);
  console.error(`\nNội dung có ${loi.loi.length} lỗi định dạng. Chạy "npm run kiem-tra" để xem chi tiết.`);
  // --xem-thu: chỉ để xem trước trên máy khi nội dung đang sửa dở; CI không dùng cờ này.
  if (!args.includes('--xem-thu')) process.exit(1);
  console.error('(--xem-thu: vẫn build để xem trước, KHÔNG dùng để đăng trang)');
}
const iCauHinh = args.indexOf('--cau-hinh');
const cauHinh = yaml.load(readFileSync(iCauHinh >= 0 ? args[iCauHinh + 1] : 'config/site.yaml', 'utf8'));

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'data'), { recursive: true });

const NHAN_NGUON = { 'de-cu': 'Đề cũ', quiz: 'Quiz', moi: 'Câu mới soạn theo đề cương' };
const moTaNguon = (n) => (n.loai === 'moi' ? n.chi_tiet || NHAN_NGUON.moi : `${NHAN_NGUON[n.loai]}: ${n.chi_tiet}`);
const bam = (s) => createHash('sha1').update(s).digest('hex');

function xuatCau(c) {
  return {
    id: c.id,
    loai: c.loai,
    the: c.the,
    muc: String(c.muc),
    nguon: moTaNguon(c.nguon),
    do_kho: c.do_kho ?? 1,
    bt: moRongCau(c).map((b) => ({
      de: b.de,
      code: b.code ?? null,
      stdin: b.stdin ?? null,
      dap_an: b.dap_an,
      dap_an_khac: b.dap_an_khac,
      sai: b.sai,
      giai_thich: b.giai_thich,
    })),
  };
}

function xuatBai(b) {
  return {
    id: b.id,
    loai: b.loai,
    tieu_de: b.tieu_de,
    muc: String(b.muc),
    the: b.the,
    nguon: moTaNguon(b.nguon),
    do_kho: b.do_kho ?? 1,
    de: b.de,
    khung: b.khung,
    chuong_trinh: b.chuong_trinh ?? null,
    goi_y: b.goi_y,
    loi_giai: b.loi_giai,
    giai_thich: b.giai_thich,
    gioi_han_ms: b.gioi_han_ms ?? 2000,
    test: b.test.map((t) => ({
      vao: t.vao ?? '',
      ra: String(t.ra),
      an: !!t.an,
      bien: t.bien ?? null,
      mo_ta: t.mo_ta ?? null,
      tep_vao: t.tep_vao ?? null,
      tep_ra: t.tep_ra ?? null,
    })),
  };
}

function xuatThe(t, ma) {
  return {
    ...t,
    muc: String(t.muc),
    khoi: t.khoi.map((k) =>
      k.hinh
        ? { ...k, hinh: `data/${ma}/${k.hinh}`, ...(/\.svg$/i.test(k.hinh) ? { hinh_toi: `data/${ma}/${tenBanToi(k.hinh)}` } : {}) }
        : k,
    ),
  };
}

const index = [];
const kho = { tn: {}, dien: [], tuLuan: [] };
for (const ch of chuong) {
  const luyen = (x) => (x.nhom ?? 'luyen-tap') === 'luyen-tap';
  const du = {
    ma: ch.ma,
    so: ch.so,
    ten: ch.ten,
    muc: Object.fromEntries(Object.entries(ch.muc).map(([k, v]) => [String(k), v])),
    gioi_thieu: ch.gioi_thieu ?? null,
    the: ch.the.map((t) => xuatThe(t, ch.ma)),
    cau: ch.cauHoi.filter(luyen).map(xuatCau),
    bai: ch.baiCode.filter(luyen).map(xuatBai),
  };
  writeFileSync(join(DIST, 'data', ch.ma + '.json'), JSON.stringify(du));
  if (existsSync(join(ch.dir, 'hinh'))) xuatHinh(join(ch.dir, 'hinh'), join(DIST, 'data', ch.ma, 'hinh'));
  index.push({
    ma: ch.ma,
    so: ch.so,
    ten: ch.ten,
    so_the: du.the.length,
    so_cau: du.cau.length,
    so_bai: du.bai.length,
    phien_ban: bam(JSON.stringify(du)).slice(0, 10),
  });
  // Kho câu để riêng cho thi thử: không đưa vào phần luyện tập.
  for (const c of ch.cauHoi.filter((x) => x.nhom === 'thi-thu')) {
    if (c.loai === 'trac-nghiem') (kho.tn[ch.ma] ??= []).push(xuatCau(c));
    else kho.dien.push(xuatCau(c));
  }
  for (const b of ch.baiCode.filter((x) => x.nhom === 'thi-thu')) kho.tuLuan.push(xuatBai(b));
}
index.sort((a, b) => a.so - b.so);

/* ---- Ghép đề thi thử: cố định lúc build, các đề không trùng câu nào ---- */
const tt = cauHinh.thi_thu;
const xep = (ds) => [...ds].sort((a, b) => bam(a.id).localeCompare(bam(b.id)));
const quota = tt.trac_nghiem.theo_chuong;
let soDe = Infinity;
for (const [ma, n] of Object.entries(quota)) soDe = Math.min(soDe, Math.floor((kho.tn[ma]?.length ?? 0) / n));
soDe = Math.min(soDe, Math.floor(kho.dien.length / tt.dien.so_cau), Math.floor(kho.tuLuan.length / tt.tu_luan.diem.length));
if (!Number.isFinite(soDe)) soDe = 0;
const deThi = [];
const tnXep = Object.fromEntries(Object.keys(quota).map((ma) => [ma, xep(kho.tn[ma] ?? [])]));
// Câu điền và tự luận chia lần lượt cho các đề (xếp theo chương trước) để mỗi đề có nhiều chương.
const dienXep = [...kho.dien].sort((a, b) => a.id.localeCompare(b.id));
const tuLuanXep = [...kho.tuLuan].sort((a, b) => a.do_kho - b.do_kho || a.id.localeCompare(b.id));
for (let k = 0; k < soDe; k++) {
  const tn = Object.entries(quota).flatMap(([ma, n]) => tnXep[ma].slice(k * n, k * n + n));
  const dien = dienXep.filter((_, i) => i % soDe === k).slice(0, tt.dien.so_cau);
  const tl = tuLuanXep.filter((_, i) => i % soDe === k).slice(0, tt.tu_luan.diem.length);
  deThi.push({ so: k + 1, tn: tn.map((c) => c.id), dien: dien.map((c) => c.id), tu_luan: tl.map((b) => b.id) });
}
const tatCaCauThi = Object.values(kho.tn).flat().concat(kho.dien);
writeFileSync(
  join(DIST, 'data', 'thi-thu.json'),
  JSON.stringify({ cau_hinh: tt, de: deThi, cau: tatCaCauThi, bai: kho.tuLuan }),
);
writeFileSync(
  join(DIST, 'data', 'index.json'),
  JSON.stringify({
    chuong: index,
    so_de_thi: deThi.length,
    luyen_tap: cauHinh.luyen_tap,
    bao_loi: cauHinh.bao_loi,
    thi_thu: { thoi_gian_phut: tt.thoi_gian_phut, ghi_chu: tt.ghi_chu },
  }),
);

/* ---- Trình biên dịch clang WebAssembly ---- */
const clangGoc = 'node_modules/@yowasp/clang/gen';
const clangPhienBan = JSON.parse(readFileSync('node_modules/@yowasp/clang/package.json', 'utf8')).version;
mkdirSync(join(DIST, 'vendor/clang'), { recursive: true });
// Hai file lớn được nén gzip sẵn (104 MB → khoảng 27 MB); worker tự giải nén bằng DecompressionStream,
// nên dung lượng tải không phụ thuộc máy chủ có nén hay không.
const NEN = new Set(['llvm.core.wasm', 'llvm-resources.tar']);
for (const f of readdirSync(clangGoc)) {
  if (NEN.has(f)) writeFileSync(join(DIST, 'vendor/clang', f + '.gz'), gzipSync(readFileSync(join(clangGoc, f)), { level: nhanh ? 1 : 9 }));
  else cpSync(join(clangGoc, f), join(DIST, 'vendor/clang', f));
}

/* ---- JS, CSS ---- */
const phienBan = bam(JSON.stringify(index) + clangPhienBan + Date.now()).slice(0, 10);
await esbuild.build({
  entryPoints: { app: 'src/app/main.js' },
  bundle: true,
  splitting: true,
  format: 'esm',
  outdir: DIST,
  minify: !nhanh,
  sourcemap: nhanh,
  target: ['es2022'],
  chunkNames: 'chunks/[name]-[hash]',
  define: { __PHIEN_BAN__: JSON.stringify(phienBan) },
  logLevel: 'warning',
});
await esbuild.build({
  entryPoints: { 'worker-bien-dich': 'src/worker/bien-dich.js', 'worker-chay': 'src/worker/chay.js' },
  bundle: true,
  format: 'esm',
  outdir: DIST,
  minify: !nhanh,
  target: ['es2022'],
  external: ['./vendor/*'],
  logLevel: 'warning',
});
await esbuild.build({
  entryPoints: { sw: 'src/sw.js' },
  bundle: true,
  format: 'iife',
  outdir: DIST,
  minify: !nhanh,
  define: { __PHIEN_BAN__: JSON.stringify(phienBan), __CLANG_PHIEN_BAN__: JSON.stringify(clangPhienBan) },
  logLevel: 'warning',
});
cpSync('site', DIST, { recursive: true });
writeFileSync(join(DIST, '.nojekyll'), '');

const tong = index.reduce((s, c) => ({ the: s.the + c.so_the, cau: s.cau + c.so_cau, bai: s.bai + c.so_bai }), { the: 0, cau: 0, bai: 0 });
console.log(
  `Build xong vào ${DIST}/: ${index.length} chương, ${tong.the} thẻ, ${tong.cau} câu luyện tập, ${tong.bai} bài code, ${deThi.length} đề thi thử.`,
);
