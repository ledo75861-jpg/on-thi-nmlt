// Trình chạy C trên trang: biên dịch trong một worker, chạy trong worker khác có giới hạn thời gian.
import { khopOutput } from '../core/so-sanh.js';

let wBienDich = null;
let wChay = null;
let soId = 0;
const cho = new Map();
const ngheTienDo = new Set();
let daNap = false;

function taoWorkerBienDich() {
  wBienDich = new Worker(new URL('./worker-bien-dich.js', location.href), { type: 'module' });
  wBienDich.onmessage = ({ data }) => {
    if (data.tienDo) {
      for (const f of ngheTienDo) f(data.tienDo);
      return;
    }
    const c = cho.get(data.id);
    if (c) {
      cho.delete(data.id);
      c(data.r);
    }
  };
}
function taoWorkerChay() {
  wChay = new Worker(new URL('./worker-chay.js', location.href), { type: 'module' });
}

function guiBienDich(msg) {
  if (!wBienDich) taoWorkerBienDich();
  const id = ++soId;
  return new Promise((res) => {
    cho.set(id, res);
    wBienDich.postMessage({ id, ...msg });
  });
}

export function daNapTrinhBienDich() {
  return daNap;
}

/** Tải trình biên dịch (lần đầu khoảng 25 MB, sau đó lấy từ bộ nhớ đệm). onTienDo({da, tong}). */
export async function napTrinhBienDich(onTienDo) {
  if (onTienDo) ngheTienDo.add(onTienDo);
  try {
    const r = await guiBienDich({ viec: 'nap' });
    if (!r.ok) throw new Error(r.loi || 'Không tải được trình biên dịch');
    daNap = true;
    return r;
  } finally {
    if (onTienDo) ngheTienDo.delete(onTienDo);
  }
}

export function bienDich(nguon) {
  return guiBienDich({ viec: 'bienDich', nguon });
}

/** Chạy wasm với stdin/file; quá gioiHanMs thì ngắt. */
export function chay(wasm, opts = {}, gioiHanMs = 2000) {
  if (!wChay) taoWorkerChay();
  const id = ++soId;
  return new Promise((res) => {
    const w = wChay;
    const t = setTimeout(() => {
      w.terminate();
      wChay = null;
      res({ quaGio: true, stdout: '', tep: {} });
    }, gioiHanMs);
    w.onmessage = ({ data }) => {
      if (data.id !== id) return;
      clearTimeout(t);
      res(data.r);
    };
    // Sao chép wasm (không chuyển quyền sở hữu) để còn chạy nhiều testcase.
    w.postMessage({ id, wasm, opts });
  });
}

/**
 * Chấm một chương trình với danh sách testcase.
 * Trả về { bienDichOk, loi, dongLoi, ketQua: [{ dung, thuc, quaGio, loiChay, tepThuc }] }.
 */
export async function chamTest(nguon, tests, gioiHanMs = 2000) {
  const b = await bienDich(nguon);
  if (!b.ok) return { bienDichOk: false, loi: b.loi, dongLoi: b.dongLoi ?? [] };
  const ketQua = [];
  for (const t of tests) {
    const tepRa = Object.keys(t.tep_ra ?? {});
    const r = await chay(b.wasm, { stdin: t.vao ?? '', tepVao: t.tep_vao ?? {}, tepRa }, gioiHanMs);
    let dung = !r.quaGio && !r.loiChay && khopOutput(r.stdout, t.ra);
    for (const ten of tepRa) if (!khopOutput(r.tep?.[ten] ?? '', t.tep_ra[ten])) dung = false;
    ketQua.push({ dung, thuc: r.stdout, quaGio: !!r.quaGio, loiChay: r.loiChay, tepThuc: r.tep ?? {} });
  }
  return { bienDichOk: true, ketQua, canhBao: b.canhBao };
}
