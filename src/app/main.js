// Điểm vào của trang: thanh trên (chọn chương, chọn phần), bộ định tuyến theo #hash.
import { h, xoaVa } from './ui.js';
import { layIndex } from './du-lieu.js';
import { trangChu } from './views/trang-chu.js';
import { hoc } from './views/hoc.js';
import { luyen } from './views/luyen.js';
import { dsBai, lamBai } from './views/code.js';
import { dsThi, lamThi } from './views/thi.js';
import { trangTienDo } from './views/tien-do.js';

/* global __PHIEN_BAN__ */
const main = document.getElementById('noi-dung');
const dau = document.getElementById('dau');
let donDep = null;
let index = null;

const PHAN = [
  ['hoc', 'Học'],
  ['luyen', 'Luyện tập'],
  ['code', 'Bài code'],
];

function chuongDangChon() {
  return localStorage.getItem('nmlt-chuong') || index?.chuong[0]?.ma || null;
}

function veDau(maChuong, phan) {
  const chon = h(
    'select',
    {
      'aria-label': 'Chọn chương',
      onchange: (e) => {
        localStorage.setItem('nmlt-chuong', e.target.value);
        const p = ['hoc', 'luyen', 'code'].includes(phan) ? phan : 'hoc';
        location.hash = `#/${e.target.value}/${p}`;
      },
    },
    index.chuong.map((c) => h('option', { value: c.ma, selected: c.ma === maChuong }, `Chương ${c.so}. ${c.ten}`)),
  );
  const nutGiaoDien = h(
    'button.nut-icon',
    {
      type: 'button',
      'aria-label': 'Đổi chế độ sáng/tối',
      title: 'Đổi chế độ sáng/tối',
      onclick: () => {
        const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = t;
        localStorage.setItem('nmlt-giao-dien', t);
        nutGiaoDien.textContent = t === 'dark' ? '☀' : '☾';
      },
    },
    document.documentElement.dataset.theme === 'dark' ? '☀' : '☾',
  );
  const tab = (href, nhan, dangO) => h('a', { href, 'aria-current': dangO ? 'page' : null }, nhan);
  xoaVa(
    dau,
    h(
      'div.dau-trong',
      h('a.logo', { href: '#/' }, h('span.logo-dau', { 'aria-hidden': 'true' }, '{C}'), h('span', 'Ôn thi NMLT')),
      index.chuong.length ? h('div.chon-chuong', chon) : null,
      h('div.dau-nut', nutGiaoDien),
    ),
    h(
      'nav.tab-chuong',
      { 'aria-label': 'Phần' },
      maChuong ? PHAN.map(([p, nhan]) => tab(`#/${maChuong}/${p}`, nhan, phan === p)) : null,
      tab('#/thi', 'Thi thử', phan === 'thi'),
      tab('#/tien-do', 'Tiến độ', phan === 'tien-do'),
    ),
  );
}

async function dinhTuyen() {
  if (donDep) {
    try {
      donDep();
    } catch {
      /* bỏ qua */
    }
    donDep = null;
  }
  const phan = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  let maChuong = null;
  let tenPhan = null;
  try {
    index ??= await layIndex();
    maChuong = chuongDangChon();
    if (phan[0] && /^c0[1-9]$/.test(phan[0])) {
      if (!index.chuong.some((c) => c.ma === phan[0])) throw new Error('Chương này chưa có nội dung.');
      maChuong = phan[0];
      localStorage.setItem('nmlt-chuong', maChuong);
      tenPhan = phan[1] ?? 'hoc';
    } else if (phan[0]) tenPhan = phan[0];
    if (maChuong && !index.chuong.some((c) => c.ma === maChuong)) maChuong = index.chuong[0]?.ma ?? null;
    veDau(maChuong, tenPhan);
    main.replaceChildren();
    window.scrollTo(0, 0);
    const ctx = { index, maChuong };
    if (!phan.length) donDep = await trangChu(main, ctx);
    else if (/^c0[1-9]$/.test(phan[0])) {
      if (tenPhan === 'hoc') donDep = await hoc(main, ctx, Number(phan[2] ?? NaN));
      else if (tenPhan === 'luyen') donDep = await luyen(main, ctx);
      else if (tenPhan === 'code' && phan[2]) donDep = await lamBai(main, ctx, phan[2]);
      else if (tenPhan === 'code') donDep = await dsBai(main, ctx);
      else throw new Error('Không có trang này.');
    } else if (phan[0] === 'thi' && phan[1]) donDep = await lamThi(main, ctx, Number(phan[1]));
    else if (phan[0] === 'thi') donDep = await dsThi(main, ctx);
    else if (phan[0] === 'tien-do') donDep = await trangTienDo(main, ctx);
    else throw new Error('Không có trang này.');
  } catch (e) {
    console.error(e);
    if (index) veDau(maChuong, tenPhan);
    xoaVa(main, h('div.doc', h('h1', 'Có lỗi'), h('p', e.message), h('p', h('a', { href: '#/' }, 'Về trang chủ'))));
  }
}

function veChan() {
  xoaVa(
    document.getElementById('chan'),
    h('p', 'Trang ôn thi Nhập môn lập trình (CO1003, ĐH Bách Khoa TP.HCM) do sinh viên tự làm, không phải tài liệu chính thức của trường. Đề cũ và quiz lấy từ nguồn công khai, có ghi nguồn ở từng câu.'),
    h('p', 'Tiến độ chỉ lưu trong trình duyệt này. Muốn chuyển sang máy khác thì vào ', h('a', { href: '#/tien-do' }, 'Tiến độ'), ' để xuất file. Phiên bản ', __PHIEN_BAN__, '.'),
  );
}

window.addEventListener('hashchange', dinhTuyen);
veChan();
dinhTuyen();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Không đăng ký được service worker', e));
}
