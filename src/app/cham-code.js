// Phần dùng chung của bài code: nạp trình biên dịch, ghép bài làm, hiện lỗi biên dịch và kết quả testcase.
import { h, xoaVa } from './ui.js';
import { napTrinhBienDich, daNapTrinhBienDich, chamTest, bienDich, chay } from './trinh-chay.js';

export function ghepBaiLam(bai, baiLam) {
  return bai.loai === 'ham' ? bai.chuong_trinh.replace('{{BAI_LAM}}', baiLam) : baiLam;
}
export function soDongTruoc(bai) {
  return bai.loai === 'ham' ? bai.chuong_trinh.split('{{BAI_LAM}}')[0].split('\n').length - 1 : 0;
}

/** Đổi số dòng trong thông báo lỗi từ chương trình ghép sang dòng trong ô soạn của người làm. */
export function doiDongLoi(bai, loi, dongLoi) {
  const lech = soDongTruoc(bai);
  const text = String(loi)
    .replace(/bai\.c:(\d+):(\d+)?:?/g, (m, d, c) => {
      const n = Number(d) - lech;
      return n >= 1 ? `dòng ${n}${c ? ', cột ' + c : ''}:` : `(phần chương trình có sẵn, dòng ${d}):`;
    })
    // Dòng trích code của clang: "    5 |   int x = ;"
    .replace(/^(\s*)(\d+)( \|)/gm, (m, sp, d, r) => sp + String(Math.max(1, Number(d) - lech)).padStart(d.length) + r)
    .replace(/\d+ (warning|error)s? generated\.\s*$/, '');
  return { text, dong: (dongLoi ?? []).map((d) => d - lech).filter((d) => d >= 1) };
}

/** Khối nạp trình biên dịch có thanh tiến độ. Trả về Promise khi đã sẵn sàng. */
export function khoiNap(vung) {
  if (daNapTrinhBienDich()) return Promise.resolve();
  const thanh = h('span', { style: { width: '0%' } });
  const nhan = h('span', '0%');
  const khoi = h(
    'div.nap-trinh-bien-dich',
    { role: 'status' },
    h('strong', 'Đang tải trình biên dịch C'),
    h('p.phu.nho', { style: { margin: '4px 0 8px' } }, 'Chỉ tải lần đầu (khoảng 27 MB), những lần sau trình duyệt dùng lại bản đã lưu.'),
    h('div.tien-do', { style: { margin: 0 } }, h('div.thanh', thanh), nhan),
  );
  xoaVa(vung, khoi);
  return napTrinhBienDich(({ da, tong }) => {
    const pt = tong ? Math.round((da / tong) * 100) : 0;
    thanh.style.width = pt + '%';
    nhan.textContent = `${pt}%`;
  }).then(
    () => khoi.remove(),
    (e) => {
      xoaVa(vung, h('div.thong-bao.loi', 'Không tải được trình biên dịch: ', e.message, '. Kiểm tra mạng rồi tải lại trang.'));
      throw e;
    },
  );
}

export function veLoiBienDich(bai, r) {
  const { text } = doiDongLoi(bai, r.loi, r.dongLoi);
  return h('div', h('div.ket-qua-dau', { style: { color: 'var(--bad)' } }, '✗ Lỗi biên dịch'), h('pre.loi-bien-dich', text.trim()));
}

/** Chạy thử với dữ liệu nhập tự gõ. */
export async function chayThu(bai, baiLam, stdin, tepVao) {
  const b = await bienDich(ghepBaiLam(bai, baiLam));
  if (!b.ok) return { bienDichOk: false, loi: b.loi, dongLoi: b.dongLoi };
  const r = await chay(b.wasm, { stdin, tepVao: tepVao ?? {}, tepRa: Object.keys(bai.test.find((t) => t.tep_ra)?.tep_ra ?? {}) }, bai.gioi_han_ms ?? 2000);
  return { bienDichOk: true, ...r };
}

export function chamBai(bai, baiLam) {
  return chamTest(ghepBaiLam(bai, baiLam), bai.test, bai.gioi_han_ms ?? 2000);
}

const hienChuoi = (s) => (s === '' ? '(trống)' : s);

/** Danh sách kết quả testcase. Test ẩn chỉ hiện đúng/sai và loại trường hợp biên. */
export function veKetQuaTest(bai, r, { hienAn = false } = {}) {
  const soDung = r.ketQua.filter((k) => k.dung).length;
  let soAn = 0;
  let soHien = 0;
  return h(
    'div',
    h('div.ket-qua-dau', { style: { color: soDung === r.ketQua.length ? 'var(--ok)' : 'var(--bad)' } }, soDung === r.ketQua.length ? '✓' : '✗', ` Qua ${soDung}/${r.ketQua.length} testcase`),
    h(
      'div.ket-qua-test',
      bai.test.map((t, i) => {
        const k = r.ketQua[i];
        const ten = t.an ? `Test ẩn ${++soAn}${t.bien ? ' (' + t.bien + ')' : ''}` : `Test ${++soHien}`;
        const chiTiet = !t.an || hienAn;
        return h(
          'div.test',
          { class: k.dung ? 'dung' : 'sai' },
          h('div.test-dau', h('span', { 'aria-hidden': 'true' }, k.dung ? '✓' : '✗'), ten, k.dung ? '' : k.quaGio ? ': quá thời gian (vòng lặp vô hạn?)' : k.loiChay ? ': lỗi khi chạy' : ': sai kết quả'),
          k.loiChay ? h('p.nho', { style: { margin: '6px 0 0' } }, k.loiChay) : null,
          chiTiet && !k.dung
            ? [
                t.vao ? h('pre', 'Nhập: ' + t.vao) : null,
                t.tep_vao ? h('pre', Object.entries(t.tep_vao).map(([f, nd]) => `File ${f}: ${hienChuoi(nd)}`).join('\n')) : null,
                h('pre', 'Cần in: ' + hienChuoi(t.ra)),
                h('pre', 'Bạn in:  ' + hienChuoi(k.thuc ?? '')),
                t.tep_ra ? h('pre', Object.entries(t.tep_ra).map(([f, nd]) => `File ${f} cần: ${hienChuoi(nd)}\nFile ${f} của bạn: ${hienChuoi(k.tepThuc?.[f] ?? '(không có)')}`).join('\n')) : null,
              ]
            : null,
        );
      }),
    ),
  );
}
