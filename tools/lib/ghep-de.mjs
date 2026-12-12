// Ghép đề thi thử từ các câu để riêng (nhom: thi-thu). Hàm thuần, kết quả cố định với cùng dữ liệu.
//
// Luật ghép:
// - Chỉ lấy câu của chương có trong_pham_vi_thi khác false (người gọi lọc trước).
// - Các đề không trùng câu nào.
// - Trong một đề không có hai câu lấy từ cùng một câu đề cũ/quiz (ví dụ cùng "Đề HK242, câu 15"),
//   vì hai câu đó thường cùng một bẫy.
// - Trắc nghiệm: đúng số câu mỗi chương theo cấu hình, trong chương rải đều các mục.
// - Điền kết quả: mỗi đề rải đều các chương có câu.
// - Tự luận: mỗi đề một câu khó nhất đặt cuối (câu nhiều điểm nhất), các câu còn lại khác chương nếu được.
import { createHash } from 'node:crypto';

const bam = (s) => createHash('sha1').update(s).digest('hex');

/** Khóa nguồn của một câu: "HK242-15", "Quiz 5-4"... Câu soạn mới không có khóa. */
export function khoaNguon(nguon) {
  if (!nguon || nguon.loai === 'moi' || !nguon.chi_tiet) return [];
  const s = String(nguon.chi_tiet);
  const ky = s.match(/HK\s?\d{3}|Quiz\s?\d+/i);
  if (!ky) return [];
  const goc = ky[0].replace(/\s/g, '').toUpperCase();
  return [...s.matchAll(/câu\s+(\d+)/gi)].map((m) => `${goc}-${m[1]}`);
}

/**
 * @param {object} kho { tn: {c04: [muc]}, dien: [muc], tuLuan: [muc] }; mỗi muc { id, chuong, khoa: [], do_kho }
 * @param {object} tt cấu hình thi_thu trong config/site.yaml
 * @returns {{ de: Array<{so, tn, dien, tu_luan}>, gioiHan: string[], canhBao: string[] }}
 */
export function ghepDe(kho, tt) {
  const quota = tt.trac_nghiem.theo_chuong;
  const soDien = tt.dien.so_cau;
  const soTL = tt.tu_luan.diem.length;
  const tongTN = Object.values(quota).reduce((a, b) => a + b, 0);

  // Số đề tối đa và phần nào giới hạn số đề.
  const sucChua = [];
  for (const [ma, n] of Object.entries(quota)) sucChua.push([`trắc nghiệm ${ma}`, Math.floor((kho.tn[ma]?.length ?? 0) / n), kho.tn[ma]?.length ?? 0, n]);
  sucChua.push(['điền kết quả', Math.floor(kho.dien.length / soDien), kho.dien.length, soDien]);
  sucChua.push(['tự luận', Math.floor(kho.tuLuan.length / soTL), kho.tuLuan.length, soTL]);
  const soDe = Math.min(...sucChua.map((x) => x[1]));
  const gioiHan = sucChua
    .filter((x) => x[1] === soDe)
    .map(([ten, , co, moiDe]) => `${ten}: có ${co} câu, đề thứ ${soDe + 1} cần thêm ${(soDe + 1) * moiDe - co}`);
  if (soDe <= 0) return { de: [], gioiHan, canhBao: [] };

  const canhBao = [];
  const xepBam = (ds) => [...ds].sort((a, b) => bam(a.id).localeCompare(bam(b.id)));
  const de = Array.from({ length: soDe }, () => ({ tn: [], dien: [], tuLuan: [], khoa: new Set() }));
  const xungDot = (e, m) => m.khoa.some((k) => de[e].khoa.has(k));
  const dat = (e, m, phan) => {
    de[e][phan].push(m);
    for (const k of m.khoa) de[e].khoa.add(k);
  };
  // Lấy câu đầu tiên trong ds hợp với đề e (ưu tiên theo hàm diem nhỏ hơn), xóa khỏi ds.
  const lay = (ds, e, diem = () => 0) => {
    let tot = -1;
    let diemTot = Infinity;
    for (let i = 0; i < ds.length; i++) {
      const d = (xungDot(e, ds[i]) ? 1000 : 0) + diem(ds[i]);
      if (d < diemTot) [tot, diemTot] = [i, d];
    }
    if (diemTot >= 1000) canhBao.push(`Đề ${e + 1}: ${ds[tot].id} trùng nguồn với một câu khác trong đề`);
    return ds.splice(tot, 1)[0];
  };

  // 1. Tự luận (ít câu nhất nên ghép trước). Câu khó nhất của mỗi đề: lấy soDe câu khó nhất.
  const tl = xepBam(kho.tuLuan).sort((a, b) => b.do_kho - a.do_kho);
  for (let e = 0; e < soDe; e++) dat(e, lay(tl, e), 'tuLuan');
  // Các câu còn lại: chia kiểu rắn (đề nhận câu khó cuối cùng ở vòng trước được chọn trước ở vòng sau).
  for (let r = 1; r < soTL; r++) {
    const thuTu = [...Array(soDe).keys()];
    if (r % 2 === 1) thuTu.reverse();
    for (const e of thuTu) dat(e, lay(tl, e, (m) => 10 * de[e].tuLuan.filter((x) => x.chuong === m.chuong).length), 'tuLuan');
  }

  // 2. Điền kết quả: mỗi vòng, mỗi đề lấy một câu ở chương mà đề đó đang có ít câu nhất,
  //    ưu tiên chương còn nhiều câu.
  const dienTheoChuong = {};
  for (const m of xepBam(kho.dien)) (dienTheoChuong[m.chuong] ??= []).push(m);
  const tatCaDien = () => Object.values(dienTheoChuong).flat();
  for (let r = 0; r < soDien; r++) {
    const thuTu = [...Array(soDe).keys()];
    if (r % 2 === 1) thuTu.reverse();
    for (const e of thuTu) {
      const ds = tatCaDien();
      const m = lay(ds, e, (x) => 10 * de[e].dien.filter((y) => y.chuong === x.chuong).length - dienTheoChuong[x.chuong].length / 100);
      dienTheoChuong[m.chuong].splice(dienTheoChuong[m.chuong].indexOf(m), 1);
      dat(e, m, 'dien');
    }
  }

  // 3. Trắc nghiệm: đúng số câu mỗi chương.
  for (const [ma, n] of Object.entries(quota)) {
    const ds = xepBam(kho.tn[ma] ?? []);
    // Trong một chương, ưu tiên câu thuộc mục (vd 6.5 đệ quy) mà đề đó chưa có, để đề phủ nhiều mục.
    const cungMuc = (e, m) => de[e].tn.filter((x) => x.muc === m.muc).length;
    for (let r = 0; r < n; r++) for (let e = 0; e < soDe; e++) dat(e, lay(ds, e, (m) => cungMuc(e, m)), 'tn');
  }

  const ra = de.map((d, e) => {
    // Tự luận: dễ trước, khó sau (câu cuối nhiều điểm nhất).
    const tlXep = [...d.tuLuan].sort((a, b) => a.do_kho - b.do_kho || a.id.localeCompare(b.id));
    // Điền: theo thứ tự chương như đề thật (kiến thức cơ bản trước).
    const dienXep = [...d.dien].sort((a, b) => a.chuong.localeCompare(b.chuong) || a.id.localeCompare(b.id));
    if (d.tn.length !== tongTN) canhBao.push(`Đề ${e + 1}: có ${d.tn.length}/${tongTN} câu trắc nghiệm`);
    return { so: e + 1, tn: d.tn.map((m) => m.id), dien: dienXep.map((m) => m.id), tu_luan: tlXep.map((m) => m.id) };
  });
  return { de: ra, gioiHan, canhBao };
}
