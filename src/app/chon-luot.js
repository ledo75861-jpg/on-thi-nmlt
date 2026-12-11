// Chọn câu cho một lượt luyện tập (hàm thuần, có test trong tests/core.test.mjs).
import { xao } from './ui.js';

/** Chọn câu cho một lượt. Hàm thuần, tách riêng để dễ kiểm. */
export function chonLuot(ds, trangThai, n, minMoiLoai = 2) {
  const nhom = { sai: [], moi: [], chua: [], thuoc: [] };
  for (const c of ds) {
    const t = trangThai(c.id);
    if (!t) nhom.moi.push(c);
    else if (t.sai_gan) nhom.sai.push(c);
    else if (!t.thuoc) nhom.chua.push(c);
    else nhom.thuoc.push(c);
  }
  const cuNhat = (a, b) => (trangThai(a.id)?.lan_cuoi ?? 0) - (trangThai(b.id)?.lan_cuoi ?? 0);
  const thuTu = [...xao(nhom.sai), ...xao(nhom.moi), ...nhom.chua.sort(cuNhat), ...nhom.thuoc.sort(cuNhat)];
  const chon = thuTu.slice(0, n);
  // Mỗi lượt phải có cả trắc nghiệm lẫn điền kết quả (nếu chương có).
  for (const loai of ['trac-nghiem', 'dien']) {
    const can = Math.min(minMoiLoai, ds.filter((c) => c.loai === loai).length, n);
    let co = chon.filter((c) => c.loai === loai).length;
    for (const ung of thuTu.slice(n)) {
      if (co >= can) break;
      if (ung.loai !== loai) continue;
      // Thay câu cuối cùng thuộc loại kia, nhưng không thay câu sai ở lượt trước.
      for (let k = chon.length - 1; k >= 0; k--) {
        const c = chon[k];
        if (c.loai !== loai && !trangThai(c.id)?.sai_gan && chon.filter((x) => x.loai === c.loai).length > minMoiLoai) {
          chon[k] = ung;
          co++;
          break;
        }
      }
    }
  }
  return xao(chon);
}

