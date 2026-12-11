import { h } from '../ui.js';
import { thongKeChuong, viTriHoc } from '../tien-do.js';

export async function trangChu(main, { index, maChuong }) {
  const dangHoc = index.chuong.find((c) => c.ma === maChuong);
  main.append(
    h(
      'div.doc',
      h('h1', 'Ôn thi cuối kỳ Nhập môn lập trình'),
      h(
        'p.phu',
        `Môn CO1003, ngôn ngữ C. Học từng thẻ theo thứ tự trong chương, luyện mỗi lượt ${index.luyen_tap.so_cau_moi_luot} câu, viết code và chạy ngay trên trình duyệt, rồi làm đề thi thử ${index.thi_thu.thoi_gian_phut} phút theo khung đề cũ.`,
      ),
      dangHoc
        ? h(
            'div.hang-nut',
            h('a.nut.nut-chinh.nut-to', { href: `#/${dangHoc.ma}/hoc/${viTriHoc(dangHoc.ma)}` }, `Học tiếp chương ${dangHoc.so}`),
            h('a.nut.nut-to', { href: `#/${dangHoc.ma}/luyen` }, 'Luyện 1 lượt'),
          )
        : h('div.thong-bao', 'Chưa có chương nào. Nội dung đang được soạn.'),
    ),
    ...(index.chuong.length ? [h('h2', 'Các chương')] : []),
    h(
      'div.luoi',
      index.chuong.map((c) => {
        const tk = thongKeChuong(c.ma);
        const daThuoc = c.so_cau ? tk.thuoc / c.so_cau : 0;
        return h(
          'a.o',
          { href: `#/${c.ma}/hoc` },
          h('div.o-so', `Chương ${c.so}`),
          h('div.o-ten', c.ten),
          h('div.o-dem', `${c.so_the} thẻ · ${c.so_cau} câu · ${c.so_bai} bài code`),
          h('div.tien-do', { style: { margin: '10px 0 0' } }, h('div.thanh', h('span', { style: { width: Math.round(daThuoc * 100) + '%' } })), h('span', `thuộc ${tk.thuoc}/${c.so_cau}`)),
        );
      }),
    ),
    h('h2', 'Thi thử'),
    h(
      'p',
      index.so_de_thi
        ? `${index.so_de_thi} đề, mỗi đề 16 câu trắc nghiệm, 5 câu điền kết quả và 3 câu tự luận. Câu trong đề thi thử không xuất hiện ở phần luyện tập. `
        : 'Đề thi thử sẽ có khi các chương soạn đủ câu để riêng cho thi thử. ',
      h('a', { href: '#/thi' }, 'Xem đề thi thử'),
    ),
  );
}
