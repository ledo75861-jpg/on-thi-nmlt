// Vẽ một thẻ học (dùng ở phần Học và hộp "Xem lại thẻ").
import { h } from './ui.js';
import { md } from './md.js';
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

function nutChayThu(code, stdin) {
  const vung = h('div');
  const nut = h(
    'button.nut',
    {
      type: 'button',
      onclick: async () => {
        nut.disabled = true;
        try {
          if (!daNapTrinhBienDich()) {
            const tt = h('p.phu.nho', 'Đang tải trình biên dịch (lần đầu khoảng 27 MB)…');
            vung.replaceChildren(tt);
            await napTrinhBienDich(({ da, tong }) => (tt.textContent = `Đang tải trình biên dịch: ${Math.round((da / tong) * 100)}%`));
          }
          vung.replaceChildren(h('p.phu.nho', 'Đang biên dịch…'));
          const b = await bienDich(code);
          if (!b.ok) return vung.replaceChildren(h('pre.loi-bien-dich', b.loi));
          const r = await chay(b.wasm, { stdin: stdin ?? '' }, 3000);
          vung.replaceChildren(
            h('div.output-nhan', 'Kết quả chạy trên trình duyệt'),
            h('pre.output', r.quaGio ? 'Chạy quá 3 giây nên đã dừng.' : r.loiChay ? r.stdout + '\n' + r.loiChay : r.stdout || '(không in gì)'),
          );
        } catch (e) {
          vung.replaceChildren(h('p.thong-bao.loi', e.message));
        } finally {
          nut.disabled = false;
        }
      },
    },
    '▶ Chạy thử',
  );
  return h('div.khoi', nut, vung);
}

function khoiCodeDayDu(k) {
  const kc = khoiCode(k.code);
  return [
    k.tieu_de ? h('div.output-nhan', k.tieu_de) : null,
    kc.el,
    Array.isArray(k.dong) && k.dong.length ? giaiThichDong(kc, k.dong) : null,
    k.stdin ? [h('div.output-nhan', 'Dữ liệu nhập'), h('pre.output', k.stdin)] : null,
    k.output != null ? [h('div.output-nhan', 'Kết quả (đã chạy bằng gcc)'), h('pre.output', k.output === '' ? '(không in gì)' : k.output)] : null,
    k.chay_thu ? nutChayThu(k.code, k.stdin) : null,
  ];
}

export function veThe(t, { tenMuc } = {}) {
  return h(
    'article.the',
    h('div.the-nhan', h('b', TEN_LOAI[t.loai] ?? t.loai), h('span', `Mục ${t.muc}${tenMuc ? '. ' + tenMuc : ''}`)),
    h('h2', { style: { marginTop: '8px' } }, t.tieu_de),
    t.khoi.map((k) => {
      if (k.bay !== undefined)
        return h(
          'div.bay',
          h('div.bay-tieu-de', h('span', { 'aria-hidden': 'true' }, '⚠'), h('span', k.bay)),
          k.code != null ? khoiCodeDayDu(k) : null,
          h('div', { html: md(k.giai_thich) }),
          k.nguon ? h('div.nguon', 'Nguồn: ' + k.nguon) : null,
        );
      if (k.hinh !== undefined) return h('figure', h('img', { src: k.hinh, alt: k.chu_thich, loading: 'lazy' }), h('figcaption', k.chu_thich));
      if (k.code !== undefined) return h('div.khoi', khoiCodeDayDu(k));
      return khoiMd(k.md);
    }),
  );
}
