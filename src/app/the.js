// Vẽ một thẻ học (dùng ở phần Học và hộp "Xem lại thẻ").
import { h } from './ui.js';
import { md, mdDong } from './md.js';
import { khoiCode } from './tomau.js';
import { napTrinhBienDich, chay, bienDich, daNapTrinhBienDich } from './trinh-chay.js';

export const TEN_LOAI = { 'khai-niem': 'Khái niệm', 'code-mau': 'Code mẫu', bay: 'Bẫy hay gặp', 'mo-rong': 'Mở rộng', 'tom-tat': 'Tóm tắt' };

function khoiMd(s) {
  return h('div.khoi', { html: md(s) });
}

function giaiThichDong(khoi, ds) {
  let i = 0;
  const nd = h('div');
  const so = h('span');
  const truoc = h('button.nut', { type: 'button', 'aria-label': 'Dòng trước' }, '←');
  const sau = h('button.nut', { type: 'button', 'aria-label': 'Dòng sau' }, '→');
  const ve = () => {
    const d = ds[i];
    const [a, b] = String(d.dong).split('-').map(Number);
    khoi.toSang(a, b ?? a);
    so.textContent = `Dòng ${d.dong} · ${i + 1}/${ds.length}`;
    nd.innerHTML = md(d.y);
    truoc.disabled = i === 0;
    sau.disabled = i === ds.length - 1;
  };
  truoc.onclick = () => {
    i = Math.max(0, i - 1);
    ve();
  };
  sau.onclick = () => {
    i = Math.min(ds.length - 1, i + 1);
    ve();
  };
  ve();
  return h('div.giai-dong', { 'aria-live': 'polite' }, h('div.giai-dong-dau', so, h('div.giai-dong-nut', truoc, sau)), nd);
}

// Ô sửa code ngay trong thẻ: người học đổi số rồi chạy để xem kết quả thay đổi thế nào.
function suaVaChay(code, stdin) {
  const vung = h('div.sua-chay');
  const nutMo = h(
    'button.nut',
    { type: 'button', onclick: () => moRa() },
    '✎ Sửa code và chạy thử',
  );
  const ghiChu = daNapTrinhBienDich() ? null : h('p.phu.nho', 'Lần đầu chạy, trang tải trình biên dịch C khoảng 27 MB; những lần sau không phải tải lại.');
  vung.append(h('div.hang-nut', nutMo), ghiChu ?? '');

  async function moRa() {
    nutMo.disabled = true;
    const oSoan = h('div.o-soan.o-soan-the');
    const oNhap = stdin != null ? h('textarea.o-nhap', { rows: 2, spellcheck: 'false', 'aria-label': 'Dữ liệu nhập' }, stdin) : null;
    const ketQua = h('div', { 'aria-live': 'polite' });
    let ts;
    const nutChay = h('button.nut.nut-chinh', { type: 'button', onclick: () => chayCode() }, '▶ Chạy');
    const nutGoc = h('button.nut.nut-nhat', { type: 'button', onclick: () => { ts?.dat(code); ts?.toLoi([]); ketQua.replaceChildren(); } }, 'Về code gốc');
    vung.replaceChildren(
      h('div.output-nhan', 'Code để sửa (đổi số rồi bấm Chạy)'),
      oSoan,
      ...(oNhap ? [h('div.output-nhan', 'Dữ liệu nhập'), oNhap] : []),
      h('div.hang-nut', nutChay, nutGoc),
      ghiChu ?? '',
      ketQua,
    );
    try {
      const { taoTrinhSoan } = await import('./editor.js');
      ts = taoTrinhSoan(oSoan, { noiDung: code });
    } catch (e) {
      const ta = h('textarea.du-phong', { spellcheck: 'false', 'aria-label': 'Ô soạn code' }, code);
      oSoan.append(ta);
      ts = { lay: () => ta.value, dat: (v) => (ta.value = v), toLoi() {} };
    }

    async function chayCode() {
      nutChay.disabled = true;
      try {
        if (!daNapTrinhBienDich()) {
          const tt = h('p.phu.nho', 'Đang tải trình biên dịch (khoảng 27 MB, chỉ lần đầu)…');
          ketQua.replaceChildren(tt);
          await napTrinhBienDich(({ da, tong }) => (tt.textContent = `Đang tải trình biên dịch: ${Math.round((da / tong) * 100)}%`));
        }
        ghiChu?.remove();
        ketQua.replaceChildren(h('p.phu.nho', 'Đang biên dịch…'));
        ts.toLoi([]);
        const b = await bienDich(ts.lay());
        if (!b.ok) {
          ts.toLoi(b.dongLoi ?? []);
          return ketQua.replaceChildren(
            h('div.output-nhan', b.dongLoi?.length ? `Lỗi biên dịch ở dòng ${b.dongLoi.join(', ')}` : 'Lỗi biên dịch'),
            h('pre.loi-bien-dich', b.loi),
          );
        }
        const r = await chay(b.wasm, { stdin: oNhap ? oNhap.value : '' }, 3000);
        ketQua.replaceChildren(
          h('div.output-nhan', 'Kết quả chạy trên trình duyệt'),
          h('pre.output', r.quaGio ? 'Chạy quá 3 giây nên đã dừng.' : r.loiChay ? r.stdout + '\n' + r.loiChay : r.stdout || '(không in gì)'),
        );
      } catch (e) {
        ketQua.replaceChildren(h('p.thong-bao.loi', e.message));
      } finally {
        nutChay.disabled = false;
      }
    }
  }
  return vung;
}

function khoiCodeDayDu(k) {
  const kc = khoiCode(k.code);
  return [
    k.tieu_de ? h('div.output-nhan', { html: mdDong(k.tieu_de) }) : null,
    kc.el,
    Array.isArray(k.dong) && k.dong.length ? giaiThichDong(kc, k.dong) : null,
    k.stdin ? [h('div.output-nhan', 'Dữ liệu nhập'), h('pre.output', k.stdin)] : null,
    k.output != null ? [h('div.output-nhan', 'Kết quả (đã chạy bằng gcc)'), h('pre.output', k.output === '' ? '(không in gì)' : k.output)] : null,
    k.chay_thu ? suaVaChay(k.code, k.stdin) : null,
  ];
}

export function veThe(t, { tenMuc } = {}) {
  return h(
    'article.the',
    h('div.the-nhan', h('b', TEN_LOAI[t.loai] ?? t.loai), h('span', `Mục ${t.muc}${tenMuc ? '. ' + tenMuc : ''}`)),
    h('h2', { style: { marginTop: '8px' }, html: mdDong(t.tieu_de) }),
    t.khoi.map((k) => {
      if (k.bay !== undefined)
        return h(
          'div.bay',
          h('div.bay-tieu-de', h('span', { 'aria-hidden': 'true' }, '⚠'), h('span', { html: mdDong(k.bay) })),
          k.code != null ? khoiCodeDayDu(k) : null,
          h('div', { html: md(k.giai_thich) }),
          k.nguon ? h('div.nguon', 'Nguồn: ' + k.nguon) : null,
        );
      if (k.hinh !== undefined)
        return h(
          'figure',
          // Hai bản hình (sáng/tối); CSS chỉ hiện bản khớp với giao diện đang chọn.
          k.hinh_toi
            ? [
                h('img.hinh-sang', { src: k.hinh, alt: k.chu_thich, loading: 'lazy' }),
                h('img.hinh-toi', { src: k.hinh_toi, alt: k.chu_thich, loading: 'lazy' }),
              ]
            : h('img', { src: k.hinh, alt: k.chu_thich, loading: 'lazy' }),
          h('figcaption', k.chu_thich),
        );
      if (k.code !== undefined) return h('div.khoi', khoiCodeDayDu(k));
      return khoiMd(k.md);
    }),
  );
}
