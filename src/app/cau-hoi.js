// Vẽ một câu hỏi (trắc nghiệm hoặc điền kết quả) và chấm. Dùng cho luyện tập.
import { h, xao } from './ui.js';
import { md, mdDong } from './md.js';
import { khoiCode } from './tomau.js';
import { khopGiaTri } from '../core/so-sanh.js';

export function deCau(bt) {
  return [
    h('div.cau-de', { html: md(bt.de) }),
    bt.code ? khoiCode(bt.code).el : null,
    bt.stdin ? [h('div.output-nhan', 'Dữ liệu nhập từ bàn phím'), h('pre.output', bt.stdin)] : null,
  ];
}

// Nhãn phương án như đề thật. Dùng chữ thay vì số để không lẫn với đáp án là số (ví dụ "1 2").
export const CHU = ['A', 'B', 'C', 'D', 'E', 'F'];

export function chamDien(traLoi, bt) {
  return [bt.dap_an, ...(bt.dap_an_khac ?? [])].some((d) => khopGiaTri(traLoi, d));
}

/**
 * Phương án trắc nghiệm đã xáo. Trả về { el, chon(i) }.
 * onTraLoi(dung) được gọi một lần khi người dùng chọn.
 */
export function phuongAnTracNghiem(bt, onTraLoi) {
  const ds = xao([{ chon: bt.dap_an, dung: true }, ...bt.sai.map((s) => ({ ...s, dung: false }))]);
  let xong = false;
  const nut = ds.map((p, i) =>
    h(
      'button.pa',
      { type: 'button', 'aria-keyshortcuts': `${CHU[i]} ${i + 1}`, onclick: () => chon(i) },
      h('span.phim', { 'aria-hidden': 'true' }, CHU[i]),
      h('span.nd', { html: mdDong(p.chon) }),
      h('span.dau-kq', { 'aria-hidden': 'true' }),
    ),
  );
  function chon(i) {
    if (xong || !nut[i]) return;
    xong = true;
    ds.forEach((p, j) => {
      const b = nut[j];
      b.disabled = true;
      if (p.dung) {
        b.classList.add('dung');
        b.querySelector('.dau-kq').textContent = '✓';
        b.setAttribute('aria-label', 'Đáp án đúng: ' + p.chon);
      } else {
        if (j === i) {
          b.classList.add('sai');
          b.querySelector('.dau-kq').textContent = '✗';
          b.setAttribute('aria-label', 'Bạn chọn, sai: ' + p.chon);
        }
        b.append(h('span.vi-sao', { html: mdDong('Sai vì: ' + p.vi_sao) }));
      }
    });
    onTraLoi(ds[i].dung, ds[i]);
  }
  return { el: h('div.phuong-an', { role: 'group', 'aria-label': 'Các phương án' }, nut), chon, soPhuongAn: ds.length };
}

/** Ô điền kết quả. Trả về { el, nop() }. */
export function oDien(bt, onTraLoi) {
  const input = h('input', { type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Câu trả lời', placeholder: 'Gõ kết quả' });
  let xong = false;
  const nut = h('button.nut.nut-chinh', { type: 'button', onclick: () => nop() }, 'Kiểm tra');
  function nop() {
    if (xong) return;
    if (!input.value.trim()) {
      input.focus();
      return;
    }
    xong = true;
    input.readOnly = true;
    nut.disabled = true;
    onTraLoi(chamDien(input.value, bt), input.value);
  }
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      nop();
    }
  });
  return { el: h('div.o-dien', input, nut), nop, input };
}

export function hopKetQua(dung, bt, { traLoi, loai }) {
  return h(
    'div.ket-qua',
    { class: dung ? 'dung' : 'sai', role: 'status' },
    h('div.ket-qua-dau', h('span', { 'aria-hidden': 'true' }, dung ? '✓' : '✗'), dung ? 'Đúng' : 'Chưa đúng'),
    !dung && loai === 'dien' ? h('p', 'Bạn trả lời: ', h('code', traLoi), '. Đáp án: ', h('code', bt.dap_an)) : null,
    h('div', { html: md(bt.giai_thich) }),
  );
}
