// Phần Học: đi qua từng thẻ của chương theo thứ tự, bấm "Đã hiểu, tiếp" để sang thẻ sau.
import { h, thanhTienDo, dangGo } from '../ui.js';
import { layChuong } from '../du-lieu.js';
import { veThe } from '../the.js';
import { daXemThe, ghiViTriHoc, viTriHoc } from '../tien-do.js';

export async function hoc(main, { maChuong }, viTri) {
  const ch = await layChuong(maChuong);
  if (!ch.the.length) {
    main.append(h('div.doc', h('h1', `Chương ${ch.so}. ${ch.ten}`), h('p.thong-bao', 'Chương này chưa có thẻ học.')));
    return;
  }
  let i = Number.isInteger(viTri) ? viTri : viTriHoc(maChuong);
  i = Math.max(0, Math.min(ch.the.length, i));
  const het = i >= ch.the.length;
  if (!het) {
    daXemThe(ch.the[i].id);
    ghiViTriHoc(maChuong, i);
  }
  const di = (j) => (location.hash = `#/${maChuong}/hoc/${j}`);

  const chonMuc = h(
    'select',
    {
      'aria-label': 'Nhảy tới mục',
      class: 'nut',
      style: { minHeight: '40px', fontWeight: 500, fontSize: '14px', maxWidth: '100%' },
      onchange: (e) => di(Number(e.target.value)),
    },
    Object.entries(ch.muc).map(([so, ten]) => {
      const dau = ch.the.findIndex((t) => t.muc === so);
      return dau >= 0 ? h('option', { value: dau, selected: !het && ch.the[i].muc === so }, `${so}. ${ten}`) : null;
    }),
  );

  const nutTiep = het
    ? h('a.nut.nut-chinh.nut-to', { href: `#/${maChuong}/luyen` }, 'Luyện tập chương này')
    : h('button.nut.nut-chinh.nut-to', { type: 'button', onclick: () => di(i + 1) }, i === ch.the.length - 1 ? 'Đã hiểu, xong chương' : 'Đã hiểu, tiếp', h('kbd.an-tren-dt', { 'aria-hidden': 'true', style: { marginLeft: '4px' } }, 'Enter'));
  const nutLui = h('button.nut.nut-to', { type: 'button', disabled: i === 0, onclick: () => di(i - 1), 'aria-label': 'Thẻ trước' }, '←');

  main.append(
    h(
      'div.doc',
      h('div.hang-nut', { style: { justifyContent: 'space-between' } }, h('span.phu.nho', `Chương ${ch.so}. ${ch.ten}`), chonMuc),
      thanhTienDo(Math.min(i + 1, ch.the.length), ch.the.length, het ? 'Xong chương' : `Thẻ ${i + 1}/${ch.the.length}`),
      het
        ? h('div', h('h2', 'Bạn đã đi hết các thẻ của chương'), h('p', 'Làm một lượt luyện tập để kiểm tra lại. Câu nào sai sẽ có nút mở lại đúng thẻ cần xem.'))
        : veThe(ch.the[i], { tenMuc: ch.muc[ch.the[i].muc] }),
      h('div.day-hanh-dong', nutLui, nutTiep),
    ),
  );

  const phim = (e) => {
    if (dangGo(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Enter' && !het) {
      if (document.activeElement?.tagName === 'BUTTON' && document.activeElement !== nutTiep) return;
      e.preventDefault();
      di(i + 1);
    } else if (e.key === 'ArrowLeft' && i > 0) di(i - 1);
    else if (e.key === 'ArrowRight' && !het) di(i + 1);
  };
  document.addEventListener('keydown', phim);
  return () => document.removeEventListener('keydown', phim);
}
