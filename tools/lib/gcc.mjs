// Biên dịch và chạy C bằng gcc/clang trên máy (dùng cho script kiểm tra).
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';

// Cảnh báo bị coi là lỗi vì chúng báo hiệu kết quả phụ thuộc trình biên dịch
// (hành vi không xác định) hoặc code sai rõ ràng.
const LOI_NGHIEM = [
  '-Werror=sequence-point', // ++a + a-- : thứ tự tính không xác định
  '-Werror=uninitialized',
  '-Werror=maybe-uninitialized',
  '-Werror=format', // printf("%d", 1.5)
  '-Werror=return-type', // hàm int thiếu return
  '-Werror=div-by-zero',
  '-Werror=implicit-function-declaration',
  '-Werror=implicit-int',
  '-Werror=int-conversion',
  '-Werror=incompatible-pointer-types',
  '-Werror=array-bounds',
  '-Werror=shift-count-overflow',
  '-Werror=overflow',
];
const LOI_NGHIEM_CLANG = [
  '-Werror=unsequenced',
  '-Werror=uninitialized',
  '-Werror=sometimes-uninitialized',
  '-Werror=format',
  '-Werror=return-type',
  '-Werror=division-by-zero',
  '-Werror=implicit-function-declaration',
  '-Werror=int-conversion',
  '-Werror=incompatible-pointer-types',
  '-Werror=array-bounds',
  '-Werror=shift-count-overflow',
  '-Werror=integer-overflow',
];

export const CAU_HINH = {
  'gcc -O0 sanitize': {
    cc: 'gcc',
    flags: ['-std=c11', '-O0', '-Wall', '-Wextra', '-fsanitize=undefined,address', '-fno-sanitize-recover=all', ...LOI_NGHIEM],
    env: { ASAN_OPTIONS: 'detect_leaks=0', UBSAN_OPTIONS: 'halt_on_error=1:print_stacktrace=0' },
  },
  'gcc -O2': { cc: 'gcc', flags: ['-std=c11', '-O2', '-Wall', ...LOI_NGHIEM] },
  'clang -O1 sanitize': {
    cc: 'clang',
    // Chế độ bẫy: không cần thư viện runtime của sanitizer; lỗi UB làm chương trình dừng (mã khác 0).
    flags: ['-std=c11', '-O1', '-Wall', '-fsanitize=undefined', '-fsanitize-trap=undefined', ...LOI_NGHIEM_CLANG],
  },
};

const BO_NHO_DEM = join(tmpdir(), 'on-thi-nmlt-gcc-cache');
mkdirSync(BO_NHO_DEM, { recursive: true });

function coLenh(ten) {
  return spawnSync(ten, ['--version'], { encoding: 'utf8' }).status === 0;
}
const CO = { gcc: coLenh('gcc'), clang: coLenh('clang') };
export function cacCauHinhCoSan() {
  return Object.keys(CAU_HINH).filter((k) => CO[CAU_HINH[k].cc]);
}

/** Biên dịch một lần cho mỗi (cấu hình, mã nguồn); trả về { ok, exe, loi }. */
export function bienDich(nguon, tenCauHinh = 'gcc -O0 sanitize') {
  const ch = CAU_HINH[tenCauHinh];
  const khoa = createHash('sha1').update(JSON.stringify(ch) + '\0' + nguon).digest('hex');
  const exe = join(BO_NHO_DEM, khoa + '.out');
  const loiFile = join(BO_NHO_DEM, khoa + '.err');
  if (existsSync(exe)) return { ok: true, exe };
  if (existsSync(loiFile)) return { ok: false, loi: readFileSync(loiFile, 'utf8') };
  const dir = mkdtempSync(join(tmpdir(), 'nmlt-'));
  const src = join(dir, 'bai.c');
  writeFileSync(src, nguon);
  const r = spawnSync(ch.cc, [...ch.flags, '-o', exe, src, '-lm'], { encoding: 'utf8', timeout: 60000 });
  rmSync(dir, { recursive: true, force: true });
  if (r.status !== 0) {
    const loi = (r.stderr || r.error?.message || 'lỗi biên dịch').replaceAll(src, 'bai.c');
    writeFileSync(loiFile, loi);
    return { ok: false, loi };
  }
  return { ok: true, exe };
}

/**
 * Chạy chương trình đã biên dịch.
 * tepVao: { 'input.txt': '...' } đặt vào thư mục làm việc trước khi chạy.
 * tepRa: danh sách tên file cần đọc lại sau khi chạy.
 */
export function chay(exe, { stdin = '', tepVao = {}, tepRa = [], gioiHanMs = 3000, env = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'nmlt-run-'));
  for (const [ten, nd] of Object.entries(tepVao)) {
    mkdirSync(dirname(join(dir, ten)), { recursive: true });
    writeFileSync(join(dir, ten), nd);
  }
  const r = spawnSync(exe, [], {
    cwd: dir,
    input: stdin,
    encoding: 'utf8',
    timeout: gioiHanMs,
    maxBuffer: 1 << 22,
    env: { ...process.env, ...env },
  });
  const tep = {};
  for (const ten of tepRa) {
    const p = join(dir, ten);
    tep[ten] = existsSync(p) ? readFileSync(p, 'utf8') : null;
  }
  rmSync(dir, { recursive: true, force: true });
  const quaGio = r.error?.code === 'ETIMEDOUT' || r.signal === 'SIGTERM';
  return { stdout: r.stdout ?? '', stderr: r.stderr ?? '', ma: r.status, quaGio, tep };
}

/** Biên dịch + chạy với một cấu hình. */
export function bienDichVaChay(nguon, tenCauHinh, opts = {}) {
  const b = bienDich(nguon, tenCauHinh);
  if (!b.ok) return { bienDichOk: false, loi: b.loi };
  const env = CAU_HINH[tenCauHinh].env || {};
  return { bienDichOk: true, ...chay(b.exe, { ...opts, env }) };
}
