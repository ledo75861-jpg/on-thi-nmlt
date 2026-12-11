// So kết quả của trình chạy trên trang (clang → WebAssembly) với gcc trên bộ chương trình mẫu.
// Dùng: node tools/so-sanh-wasm.mjs   (thoát mã 1 nếu có chỗ khác)
import { readdirSync, readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { WasmNode } from './lib/wasm-node.mjs';
import { chay } from './lib/gcc.mjs';

const thuMuc = 'tests/so-sanh-wasm';
const xcc = new WasmNode();
let khac = 0;
for (const f of readdirSync(thuMuc).filter((f) => f.endsWith('.c')).sort()) {
  const ten = basename(f, '.c');
  const nguon = readFileSync(join(thuMuc, f), 'utf8');
  const stdin = existsSync(join(thuMuc, ten + '.in')) ? readFileSync(join(thuMuc, ten + '.in'), 'utf8') : '';
  const tepVao = {};
  for (const g of readdirSync(thuMuc)) {
    if (g.startsWith(ten + '.') && g !== f && !g.endsWith('.in')) tepVao[g.slice(ten.length + 1)] = readFileSync(join(thuMuc, g), 'utf8');
  }
  const tepRa = ['output.txt'];
  const d = mkdtempSync(join(tmpdir(), 'ss-'));
  const exe = join(d, 'a.out');
  const b = spawnSync('gcc', ['-std=c11', '-O0', '-o', exe, join(thuMuc, f), '-lm'], { encoding: 'utf8' });
  if (b.status !== 0) { console.log(`✗ ${ten}: gcc không biên dịch được\n${b.stderr}`); khac++; continue; }
  const g = chay(exe, { stdin, tepVao, tepRa });
  const w = await xcc.bienDichVaChay(nguon, { stdin, tepVao, tepRa }, 10000);
  if (!w.bienDichOk) { console.log(`✗ ${ten}: trình chạy web không biên dịch được\n${w.loi}`); khac++; continue; }
  if (w.quaGio || w.loiChay) { console.log(`✗ ${ten}: trình chạy web lỗi khi chạy: ${w.loiChay || 'quá giờ'}`); khac++; continue; }
  const gl = g.stdout.split('\n'), wl = w.stdout.split('\n');
  const dongKhac = [];
  for (let i = 0; i < Math.max(gl.length, wl.length); i++) if (gl[i] !== wl[i]) dongKhac.push(i);
  const tepKhac = tepRa.filter((t) => (g.tep[t] ?? null) !== (w.tep[t] ?? null));
  if (dongKhac.length || tepKhac.length || g.ma !== w.ma) {
    khac++;
    console.log(`✗ ${ten}: KHÁC gcc (mã thoát gcc=${g.ma}, web=${w.ma})`);
    for (const i of dongKhac) console.log(`   dòng ${i + 1}\n     gcc: ${JSON.stringify(gl[i])}\n     web: ${JSON.stringify(wl[i])}`);
    for (const t of tepKhac) console.log(`   file ${t}\n     gcc: ${JSON.stringify(g.tep[t])}\n     web: ${JSON.stringify(w.tep[t])}`);
  } else console.log(`✓ ${ten}`);
}
xcc.dong();
console.log(khac ? `\n${khac} chương trình cho kết quả khác gcc.` : '\nTất cả giống gcc.');
process.exit(khac ? 1 : 0);
