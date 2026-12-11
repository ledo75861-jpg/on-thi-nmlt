// Hộp thoại "Xem lại thẻ": mở thẻ học ngay trên trang đang làm, không mất bài đang làm.
import { h } from './ui.js';
import { timThe, layChuong } from './du-lieu.js';
import { veThe } from './the.js';

export async function moTheTrongHop(idThe) {
  const t = await timThe(idThe);
  if (!t) return;
  const ch = await layChuong(idThe.slice(0, 3));
  const dong = h('button.nut-icon', { type: 'button', 'aria-label': 'Đóng' }, '✕');
  const hop = h('dialog', { 'aria-label': 'Xem lại thẻ: ' + t.tieu_de.replaceAll('`', '') }, h('div.hop-dau', h('strong', 'Xem lại thẻ'), dong), h('div.hop-than', veThe(t, { tenMuc: ch.muc[t.muc] })));
  dong.onclick = () => hop.close();
  hop.addEventListener('close', () => hop.remove());
  hop.addEventListener('click', (e) => {
    if (e.target === hop) hop.close();
  });
  document.body.append(hop);
  hop.showModal();
}

export function nutBaoLoi(baoLoi, maCau) {
  if (!baoLoi?.form_url) return null;
  let url;
  try {
    url = new URL(baoLoi.form_url);
    if (baoLoi.truong_ma_cau) url.searchParams.set(baoLoi.truong_ma_cau, maCau);
  } catch {
    return null;
  }
  return h('a.nut.nut-nhat', { href: url.href, target: '_blank', rel: 'noopener', style: { fontSize: '14px', minHeight: '44px' } }, 'Báo lỗi câu này');
}
