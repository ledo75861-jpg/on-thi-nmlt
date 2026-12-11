// Trang Tiến độ: tỷ lệ đúng theo chương, kết quả thi thử, xuất/nhập file tiến độ.
import { h } from '../ui.js';
import { thongKeChuong, layTienDo, xuatFile, nhapFile, xoaHet } from '../tien-do.js';

export async function trangTienDo(main, { index }) {
  const td = layTienDo();
  const thongBao = h('div', { 'aria-live': 'polite' });
  const chonFile = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    class: 'an-di',
    id: 'nhap-tien-do',
    onchange: async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        await nhapFile(f, { gop: true });
        location.reload();
      } catch (err) {
        thongBao.replaceChildren(h('p.thong-bao.loi', err.message));
      }
    },
  });
  main.append(
    h(
      'div.doc',
      h('h1', 'Tiến độ'),
      h('p.phu', 'Tiến độ chỉ lưu trong trình duyệt này. Xuất file để chuyển sang máy khác hoặc giữ lại khi xóa dữ liệu trình duyệt.'),
      h(
        'table.bang',
        h('thead', h('tr', h('th', 'Chương'), h('th', 'Thẻ đã xem'), h('th', 'Tỷ lệ đúng'), h('th', 'Câu đã thuộc'), h('th', 'Bài code qua'))),
        h(
          'tbody',
          index.chuong.map((c) => {
            const tk = thongKeChuong(c.ma);
            return h(
              'tr',
              h('td', h('a', { href: `#/${c.ma}/hoc` }, `${c.so}. ${c.ten}`)),
              h('td', `${tk.theXem}/${c.so_the}`),
              h('td', tk.tiLe == null ? 'chưa làm' : `${Math.round(tk.tiLe * 100)}% (${tk.dung}/${tk.lam} lần)`),
              h('td', `${tk.thuoc}/${c.so_cau}`),
              h('td', `${tk.baiQua}/${c.so_bai}`),
            );
          }),
        ),
      ),
      h('h2', 'Thi thử'),
      td.thi.length
        ? h(
            'table.bang',
            h('thead', h('tr', h('th', 'Ngày'), h('th', 'Đề'), h('th', 'Điểm'), h('th', 'TN · Điền · Tự luận'))),
            h(
              'tbody',
              [...td.thi].reverse().map((t) =>
                h('tr', h('td', new Date(t.ngay).toLocaleString('vi-VN')), h('td', t.de), h('td', h('strong', t.diem.toFixed(2))), h('td', `${t.tn.toFixed(2)} · ${t.dien.toFixed(2)} · ${t.tu_luan.toFixed(2)}`)),
              ),
            ),
          )
        : h('p.phu', 'Chưa làm đề thi thử nào.'),
      h('h2', 'Chuyển tiến độ'),
      h(
        'div.hang-nut',
        h('button.nut', { type: 'button', onclick: xuatFile }, 'Xuất file tiến độ'),
        h('label.nut', { for: 'nhap-tien-do', tabindex: 0, onkeydown: (e) => (e.key === 'Enter' || e.key === ' ') && chonFile.click() }, 'Nhập file tiến độ'),
        chonFile,
        h(
          'button.nut.nut-nhat',
          {
            type: 'button',
            onclick: () => {
              if (confirm('Xóa toàn bộ tiến độ trên trình duyệt này? Không hoàn tác được.')) {
                xoaHet();
                location.reload();
              }
            },
          },
          'Xóa tiến độ',
        ),
      ),
      h('p.phu.nho', 'Nhập file sẽ gộp với tiến độ đang có: mỗi câu giữ kết quả làm gần nhất.'),
      thongBao,
    ),
  );
}
