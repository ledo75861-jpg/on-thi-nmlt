// Thay biến trong mẫu: {{ten}} -> giá trị của biến thể.
// {{CODE}} và {{BAI_LAM}} là chỗ cắm code, không phải biến của biến thể.
const DAC_BIET = new Set(['CODE', 'BAI_LAM']);

export function thayMau(chuoi, bien) {
  if (chuoi == null) return chuoi;
  return String(chuoi).replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g, (m, ten) => {
    if (DAC_BIET.has(ten)) return m;
    if (bien && Object.prototype.hasOwnProperty.call(bien, ten)) return String(bien[ten]);
    throw new Error(`thiếu giá trị cho {{${ten}}}`);
  });
}

export function timBien(chuoi) {
  const s = new Set();
  String(chuoi ?? '').replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g, (m, ten) => {
    if (!DAC_BIET.has(ten)) s.add(ten);
    return m;
  });
  return s;
}
