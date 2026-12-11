// So sánh kết quả. Dùng chung cho trang web và script kiểm tra.

/** Chuẩn hóa output chương trình: bỏ \r, bỏ dấu cách/tab cuối mỗi dòng, bỏ các dòng trống ở cuối. */
export function chuanHoaOutput(s) {
  const dong = String(s ?? '').replace(/\r\n?/g, '\n').split('\n').map((d) => d.replace(/[ \t]+$/, ''));
  while (dong.length && dong[dong.length - 1] === '') dong.pop();
  return dong.join('\n');
}

/** So output của bài code với kết quả mong đợi (dễ dãi: khoảng trắng cuối dòng, dòng trống cuối). */
export function khopOutput(thuc, mong) {
  return chuanHoaOutput(thuc) === chuanHoaOutput(mong);
}

const SO = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

/** Tách câu trả lời thành các phần: số, chữ, dấu câu. Khoảng trắng chỉ để ngăn cách. */
function tachPhan(s) {
  const t = String(s ?? '').replace(/\r/g, '').trim();
  if (!t) return [];
  // Tách theo khoảng trắng; dấu phẩy, chấm phẩy đứng riêng thành một phần.
  return t
    .replace(/([,;])/g, ' $1 ')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * So câu trả lời điền kết quả theo giá trị:
 * - bỏ qua khoảng trắng thừa;
 * - số so theo giá trị (3.5 bằng 3.50, 07 bằng 7).
 */
export function khopGiaTri(traLoi, dapAn) {
  const a = tachPhan(traLoi);
  const b = tachPhan(dapAn);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (SO.test(a[i]) && SO.test(b[i])) {
      const x = Number(a[i]);
      const y = Number(b[i]);
      if (!(x === y || Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y)))) return false;
    } else if (a[i] !== b[i]) return false;
  }
  return true;
}
