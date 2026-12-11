// Tải dữ liệu đã build (dist/data/*.json).
const boNho = new Map();

async function tai(duongDan) {
  if (!boNho.has(duongDan)) {
    boNho.set(
      duongDan,
      fetch(duongDan).then((r) => {
        if (!r.ok) throw new Error(`Không tải được ${duongDan} (${r.status})`);
        return r.json();
      }),
    );
  }
  try {
    return await boNho.get(duongDan);
  } catch (e) {
    boNho.delete(duongDan);
    throw e;
  }
}

export const layIndex = () => tai('data/index.json');
export const layChuong = (ma) => tai(`data/${ma}.json`);
export const layThiThu = () => tai('data/thi-thu.json');

/** Tìm thẻ theo mã ở mọi chương (dùng cho nút "Xem lại thẻ"). */
export async function timThe(id) {
  const ma = id.slice(0, 3);
  const ch = await layChuong(ma);
  return ch.the.find((t) => t.id === id) ?? null;
}
