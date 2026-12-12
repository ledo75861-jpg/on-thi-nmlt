// Tạo hai bản của mỗi hình SVG: bản sáng và bản tối.
// Lý do: hình hiện bằng thẻ <img>, nên bên trong hình không biết trang đang ở chế độ nào
// (currentColor luôn ra màu đen, @media prefers-color-scheme theo máy chứ không theo nút đổi giao diện).
// Build xuất cả hai bản; trang hiện bản khớp với nút đổi giao diện (xem .hinh-sang/.hinh-toi trong app.css).
//
// Hình được viết theo một trong ba kiểu:
//  1. Dùng currentColor cho nét và chữ: bản sáng tô chữ đen, bản tối tô chữ sáng.
//  2. Có khối @media (prefers-color-scheme: dark) {...} trong <style>: bản sáng bỏ khối đó,
//     bản tối áp dụng khối đó luôn (không phụ thuộc máy).
//  3. Màu viết cứng (fill="#..."): bản tối đổi màu theo bảng BANG_TOI dưới đây.
//     Màu nào chưa có trong bảng thì script kiểm tra báo lỗi.

export const MAU_CHU_SANG = '#0f0f0f';
export const MAU_CHU_TOI = '#f5f5f5';

// Màu cứng ở bản sáng -> màu ở bản tối. Nền sáng thành nền tối, chữ tối thành chữ sáng,
// ô tô màu nhạt thành cùng tông nhưng tối để chữ sáng vẫn đọc rõ.
export const BANG_TOI = {
  '#ffffff': '#1c1c1a', // nền hình
  '#1e293b': '#ececea', // nét và chữ chính
  '#1d4ed8': '#7db4ff', // mũi tên, chữ nhấn màu xanh
  '#dbeafe': '#1c2f4d', // ô xanh nhạt
  '#fde68a': '#4a3b12', // ô vàng
  '#e9d5ff': '#3b2a4d', // ô tím nhạt
  '#bbf7d0': '#173d26', // ô xanh lá nhạt
  '#e2e8f0': '#2a2f36', // ô xám nhạt
};

const RE_MEDIA_TOI = /@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{/g;
const RE_MAU_CUNG = /\b(fill|stroke|stop-color|color)\s*=\s*"(#[0-9a-fA-F]{3,8})"/g;

// Tìm các khối @media dark, trả về [{ dau, cuoi, trong }] (dau..cuoi là cả khối, trong là phần giữa hai ngoặc).
function timKhoiMediaToi(svg) {
  const kq = [];
  for (const m of svg.matchAll(RE_MEDIA_TOI)) {
    const moNgoac = m.index + m[0].length - 1;
    let sau = 0;
    let i = moNgoac;
    for (; i < svg.length; i++) {
      if (svg[i] === '{') sau++;
      else if (svg[i] === '}' && --sau === 0) break;
    }
    if (sau !== 0) throw new Error('khối @media (prefers-color-scheme: dark) thiếu dấu }');
    kq.push({ dau: m.index, cuoi: i + 1, trong: svg.slice(moNgoac + 1, i) });
  }
  return kq;
}

function thayKhoi(svg, khoi, lay) {
  let out = '';
  let tu = 0;
  for (const k of khoi) {
    out += svg.slice(tu, k.dau) + lay(k);
    tu = k.cuoi;
  }
  return out + svg.slice(tu);
}

// Đặt màu chữ (cho currentColor) trên thẻ <svg> gốc.
function datMauChu(svg, mau) {
  return svg.replace(/<svg\b([^>]*)>/, (all, attrs) => {
    if (/\sstyle\s*=\s*"/.test(attrs)) return `<svg${attrs.replace(/\sstyle\s*=\s*"/, (s) => `${s}color:${mau};`)}>`;
    return `<svg${attrs} style="color:${mau}">`;
  });
}

// Các màu cứng chưa có bản tối (chỉ xét hình kiểu 3, tức không có khối @media dark).
export function mauChuaCoBanToi(svg) {
  if (timKhoiMediaToi(svg).length) return [];
  const thieu = new Set();
  for (const m of svg.matchAll(RE_MAU_CUNG)) {
    const mau = m[2].toLowerCase();
    if (!(chuanHoa(mau) in BANG_TOI)) thieu.add(m[2]);
  }
  return [...thieu];
}

function chuanHoa(mau) {
  const m = mau.toLowerCase();
  return /^#[0-9a-f]{3}$/.test(m) ? '#' + [...m.slice(1)].map((c) => c + c).join('') : m;
}

export function banSang(svg) {
  const khoi = timKhoiMediaToi(svg);
  return datMauChu(thayKhoi(svg, khoi, () => ''), MAU_CHU_SANG);
}

export function banToi(svg) {
  const khoi = timKhoiMediaToi(svg);
  let out;
  if (khoi.length) {
    // Quy tắc trong khối @media đứng sau quy tắc thường nên vẫn thắng khi bỏ vỏ @media.
    out = thayKhoi(svg, khoi, (k) => k.trong);
  } else {
    out = svg.replace(RE_MAU_CUNG, (all, thuocTinh, mau) => {
      const moi = BANG_TOI[chuanHoa(mau)];
      return moi ? `${thuocTinh}="${moi}"` : all;
    });
  }
  return datMauChu(out, MAU_CHU_TOI);
}

// Lỗi XML hay gặp làm trình duyệt không vẽ được hình (hình trống): dấu & hoặc < chưa viết thành &amp; &lt;.
export function loiXml(svg) {
  const loi = [];
  const bo = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  if (/&(?!(#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);)/.test(bo)) loi.push('có dấu & chưa viết thành &amp;');
  if (/<(?![a-zA-Z/?!])/.test(bo)) loi.push('có dấu < chưa viết thành &lt;');
  if (!/^\s*(<\?xml[^>]*\?>\s*)?<svg\b/.test(bo)) loi.push('file không bắt đầu bằng thẻ <svg>');
  return loi;
}

// Tên file bản tối: hinh/for.svg -> hinh/for.toi.svg
export const tenBanToi = (duongDan) => duongDan.replace(/\.svg$/i, '.toi.svg');
