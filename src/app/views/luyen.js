// Phần Luyện tập: mỗi lượt N câu (mặc định 10), trộn trắc nghiệm và điền kết quả.
// Câu sai ở lượt trước quay lại trước tiên; đúng 2 lần liên tiếp thì coi là đã thuộc.
import { h, thanhTienDo, dangGo, xoaVa } from '../ui.js';
import { chonLuot } from '../chon-luot.js';
import { layChuong } from '../du-lieu.js';
import { trangThaiCau, ghiCau, batDauLuot } from '../tien-do.js';
import { CHU, deCau, phuongAnTracNghiem, oDien, hopKetQua } from '../cau-hoi.js';
import { moTheTrongHop, nutBaoLoi } from '../hop-the.js';

function chonBienThe(c) {
  const cu = trangThaiCau(c.id)?.bt;
  const ung = c.bt.map((_, i) => i).filter((i) => c.bt.length === 1 || i !== cu);
  return ung[Math.floor(Math.random() * ung.length)];
}

export async function luyen(main, { index, maChuong }) {
  const ch = await layChuong(maChuong);
  const cauHinh = index.luyen_tap;
  if (!ch.cau.length) {
    main.append(h('div.doc', h('h1', 'Luyện tập'), h('p.thong-bao', 'Chương này chưa có câu luyện tập.')));
    return;
  }
  const vung = h('div.doc');
  main.append(vung);
  let phim = null;
  const datPhim = (f) => {
    if (phim) document.removeEventListener('keydown', phim);
    phim = f;
    if (f) document.addEventListener('keydown', f);
  };

  function batDau() {
    batDauLuot();
    const luot = chonLuot(ch.cau, trangThaiCau, cauHinh.so_cau_moi_luot).map((c) => ({ c, bt: chonBienThe(c) }));
    const kq = [];
    let i = 0;

    function veCau() {
      const { c, bt: iBt } = luot[i];
      const bt = c.bt[iBt];
      let daTraLoi = false;
      const vungKq = h('div');
      const nutTiep = h('button.nut.nut-chinh.nut-to', { type: 'button', hidden: true, onclick: () => tiep() }, i === luot.length - 1 ? 'Xem kết quả lượt' : 'Câu tiếp', h('kbd.an-tren-dt', { 'aria-hidden': 'true', style: { marginLeft: '4px' } }, 'Enter'));
      const xong = (dung, traLoi) => {
        daTraLoi = true;
        const t = ghiCau(c.id, dung, { bienThe: iBt, canDeThuoc: cauHinh.dung_lien_tiep_de_thuoc });
        kq.push({ c, dung });
        xoaVa(
          vungKq,
          hopKetQua(dung, bt, { traLoi, loai: c.loai }),
          h(
            'div.hang-nut',
            !dung ? h('button.nut', { type: 'button', onclick: () => moTheTrongHop(c.the) }, 'Xem lại thẻ') : null,
            dung && t.thuoc ? h('span.chip', '✓ Đã thuộc câu này') : null,
            nutBaoLoi(index.bao_loi, c.id),
          ),
          // Nguồn và mã câu chỉ hiện sau khi trả lời: tên mã hay ghi chú nguồn có thể lộ bẫy.
          h('div.nguon', 'Nguồn: ' + c.nguon + ' · Mã câu: ' + c.id),
        );
        nutTiep.hidden = false;
        nutTiep.focus({ preventScroll: true });
      };
      const tl = c.loai === 'trac-nghiem' ? phuongAnTracNghiem(bt, (dung, p) => xong(dung, p.chon)) : oDien(bt, xong);
      xoaVa(
        vung,
        h('div.hang-nut', { style: { justifyContent: 'space-between' } }, h('span.phu.nho', `Chương ${ch.so} · Luyện tập`), h('span.chip', c.loai === 'trac-nghiem' ? 'Trắc nghiệm' : 'Điền kết quả')),
        thanhTienDo(i, luot.length, `Câu ${i + 1}/${luot.length}`),
        deCau(bt),
        tl.el,
        c.loai === 'trac-nghiem' ? h('p.phu.nho.an-tren-dt', 'Phím tắt: ', h('kbd', 'A'), '–', h('kbd', CHU[tl.soPhuongAn - 1]), ' (hoặc ', h('kbd', '1'), '–', h('kbd', String(tl.soPhuongAn)), ') để chọn, ', h('kbd', 'Enter'), ' để sang câu.') : null,
        vungKq,
        h('div.day-hanh-dong', nutTiep),
      );
      if (c.loai === 'dien') tl.input.focus({ preventScroll: true });
      datPhim((e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const viTri = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : CHU.indexOf(e.key.toUpperCase());
        if (!daTraLoi && c.loai === 'trac-nghiem' && e.key.length === 1 && viTri >= 0 && !dangGo(e)) {
          e.preventDefault();
          tl.chon(viTri);
        } else if (daTraLoi && e.key === 'Enter' && !document.querySelector('dialog[open]')) {
          if (document.activeElement?.tagName === 'A' || (document.activeElement?.tagName === 'BUTTON' && document.activeElement !== nutTiep)) return;
          e.preventDefault();
          tiep();
        }
      });
    }

    function tiep() {
      i++;
      window.scrollTo(0, 0);
      if (i < luot.length) veCau();
      else ketThuc();
    }

    function ketThuc() {
      datPhim(null);
      const soDung = kq.filter((x) => x.dung).length;
      const sai = kq.filter((x) => !x.dung);
      const nutMoi = h('button.nut.nut-chinh.nut-to', { type: 'button', onclick: batDau }, 'Lượt mới', h('kbd.an-tren-dt', { 'aria-hidden': 'true', style: { marginLeft: '4px' } }, 'Enter'));
      xoaVa(
        vung,
        h('h1', `Đúng ${soDung}/${kq.length} câu`),
        sai.length ? h('p', `${sai.length} câu sai sẽ quay lại ở lượt sau. Bấm vào câu để xem lại thẻ liên quan.`) : h('p', 'Không sai câu nào.'),
        sai.length
          ? h(
              'ul',
              sai.map(({ c }) => h('li', h('button.nut.nut-nhat', { type: 'button', style: { minHeight: '44px', textAlign: 'left' }, onclick: () => moTheTrongHop(c.the) }, `✗ ${c.id}: xem lại thẻ`))),
            )
          : null,
        h('div.day-hanh-dong', h('a.nut.nut-to', { href: `#/${maChuong}/hoc` }, 'Về thẻ học'), nutMoi),
      );
      nutMoi.focus({ preventScroll: true });
      datPhim((e) => {
        if (e.key === 'Enter' && !dangGo(e) && !document.querySelector('dialog[open]') && document.activeElement === nutMoi) return;
        if (e.key === 'Enter' && !dangGo(e) && !document.querySelector('dialog[open]') && document.activeElement?.tagName !== 'BUTTON') {
          e.preventDefault();
          batDau();
        }
      });
    }
    veCau();
  }

  batDau();
  return () => datPhim(null);
}
