// Tiến độ học lưu trong trình duyệt (localStorage) của từng người.
// Khóa theo mã câu cố định, nên cập nhật nội dung không làm lệch tiến độ.
const KHOA = 'nmlt-tien-do-v1';
const PHIEN_BAN = 1;

function moi() {
  return { phien_ban: PHIEN_BAN, cau: {}, the: {}, vi_tri: {}, bai: {}, thi: [], luot: 0 };
}

let td = doc();

function doc() {
  try {
    const raw = localStorage.getItem(KHOA);
    if (!raw) return moi();
    const d = JSON.parse(raw);
    return { ...moi(), ...d };
  } catch {
    return moi();
  }
}

function luu() {
  try {
    localStorage.setItem(KHOA, JSON.stringify(td));
  } catch {
    /* bộ nhớ đầy hoặc chế độ riêng tư: bỏ qua */
  }
}

export function layTienDo() {
  return td;
}

/* ---------- câu hỏi ---------- */
export function trangThaiCau(id) {
  return td.cau[id] ?? null;
}

/**
 * Ghi kết quả một câu trong lượt luyện tập.
 * Đúng 2 lần liên tiếp (theo cấu hình) thì coi là đã thuộc; sai thì hết thuộc và quay lại ở lượt sau.
 */
export function ghiCau(id, dung, { bienThe, canDeThuoc = 2 } = {}) {
  const c = (td.cau[id] ??= { lam: 0, dung: 0, chuoi: 0, thuoc: false, sai_gan: false, lan_cuoi: 0, bt: null });
  c.lam++;
  if (dung) {
    c.dung++;
    c.chuoi++;
    if (c.chuoi >= canDeThuoc) c.thuoc = true;
    c.sai_gan = false;
  } else {
    c.chuoi = 0;
    c.thuoc = false;
    c.sai_gan = true;
  }
  c.lan_cuoi = Date.now();
  if (bienThe != null) c.bt = bienThe;
  luu();
  return c;
}

export function batDauLuot() {
  td.luot++;
  luu();
  return td.luot;
}

/* ---------- thẻ ---------- */
export function daXemThe(id) {
  td.the[id] = true;
  luu();
}
export function viTriHoc(ma) {
  return td.vi_tri[ma] ?? 0;
}
export function ghiViTriHoc(ma, i) {
  td.vi_tri[ma] = i;
  luu();
}

/* ---------- bài code ---------- */
export function layBai(id) {
  return td.bai[id] ?? null;
}
export function ghiBai(id, du) {
  td.bai[id] = { ...(td.bai[id] ?? {}), ...du, lan_cuoi: Date.now() };
  luu();
}

/* ---------- thi thử ---------- */
export function ghiThi(kq) {
  td.thi.push({ ...kq, ngay: Date.now() });
  luu();
}

/* ---------- thống kê ---------- */
export function thongKeChuong(ma) {
  let lam = 0;
  let dung = 0;
  let soCau = 0;
  let thuoc = 0;
  for (const [id, c] of Object.entries(td.cau)) {
    if (!id.startsWith(ma + '-')) continue;
    soCau++;
    lam += c.lam;
    dung += c.dung;
    if (c.thuoc) thuoc++;
  }
  const theXem = Object.keys(td.the).filter((id) => id.startsWith(ma + '-')).length;
  const baiQua = Object.entries(td.bai).filter(([id, b]) => id.startsWith(ma + '-') && b.qua).length;
  return { lam, dung, soCau, thuoc, tiLe: lam ? dung / lam : null, theXem, baiQua };
}

/* ---------- xuất / nhập ---------- */
export function xuatFile() {
  const blob = new Blob([JSON.stringify({ ...td, xuat_luc: new Date().toISOString() }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tien-do-nmlt-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Nhập file tiến độ. gop = true: giữ kết quả tốt hơn của mỗi câu; false: thay toàn bộ. */
export async function nhapFile(file, { gop = true } = {}) {
  const d = JSON.parse(await file.text());
  if (!d || typeof d !== 'object' || !d.cau || d.phien_ban !== PHIEN_BAN) throw new Error('File không phải file tiến độ của trang này.');
  if (!gop) td = { ...moi(), ...d };
  else {
    for (const [id, c] of Object.entries(d.cau)) {
      const cu = td.cau[id];
      if (!cu || (c.lan_cuoi ?? 0) > (cu.lan_cuoi ?? 0)) td.cau[id] = c;
    }
    Object.assign(td.the, d.the);
    for (const [id, b] of Object.entries(d.bai ?? {})) {
      const cu = td.bai[id];
      if (!cu || (b.lan_cuoi ?? 0) > (cu.lan_cuoi ?? 0)) td.bai[id] = b;
    }
    td.thi = [...td.thi, ...(d.thi ?? []).filter((t) => !td.thi.some((x) => x.ngay === t.ngay))];
    td.vi_tri = { ...d.vi_tri, ...td.vi_tri };
  }
  luu();
}

export function xoaHet() {
  td = moi();
  luu();
}
