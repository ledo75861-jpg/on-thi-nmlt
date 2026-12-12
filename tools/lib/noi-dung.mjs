// Đọc nội dung các chương trong content/, kiểm tra định dạng, và mở rộng biến thể.
// Dùng chung cho build (tạo dữ liệu cho trang) và script kiểm tra.
// Mô tả định dạng: docs/data-format.md
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as yaml from 'js-yaml';
import { thayMau, timBien } from '../../src/core/mau.js';
import { mauChuaCoBanToi, loiXml } from './hinh.mjs';

export const RE_MA_CHUONG = /^c0[1-9]$/;
export const RE_ID = /^c0[1-9]-[a-z0-9]+(-[a-z0-9]+)*$/;
const LOAI_THE = ['khai-niem', 'code-mau', 'bay', 'mo-rong', 'tom-tat'];
const LOAI_NGUON = ['de-cu', 'quiz', 'moi'];
const NHOM = ['luyen-tap', 'thi-thu'];
// Phương án phụ thuộc vị trí hoặc phương án khác: sai nghĩa khi xáo thứ tự.
const CAM_PHUONG_AN = [
  /\bcả\s+[A-D]\b/i,
  /\b[A-D]\s*(và|,|hoặc)\s*[A-D]\b/,
  /tất cả (các )?(đáp án|phương án|câu|ý)/i,
  /(đáp án|phương án|câu|ý) (trên|dưới|nào)\b/i,
  /^(cả )?(hai|ba|bốn) (đáp án|phương án|câu|ý)/i,
  /\bđáp án [A-D]\b/i,
];

export class LoiNoiDung {
  constructor() {
    this.loi = [];
    this.canhBao = [];
  }
  them(noi, thongBao) {
    this.loi.push(`${noi}: ${thongBao}`);
  }
  canh(noi, thongBao) {
    this.canhBao.push(`${noi}: ${thongBao}`);
  }
}

function docYaml(file, loi) {
  try {
    return yaml.load(readFileSync(file, 'utf8'), { filename: file });
  } catch (e) {
    loi.them(file, 'YAML sai cú pháp: ' + e.message.split('\n')[0]);
    return undefined;
  }
}

const laChuoi = (x) => typeof x === 'string' && x.trim() !== '';
const laSoNguyen = (x) => Number.isInteger(x);

function kiemTruong(obj, batBuoc, tuyChon, noi, loi) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    loi.them(noi, 'phải là một đối tượng (các cặp khóa: giá trị)');
    return false;
  }
  for (const k of batBuoc) if (obj[k] === undefined || obj[k] === null || obj[k] === '') loi.them(noi, `thiếu trường bắt buộc "${k}"`);
  const hop = new Set([...batBuoc, ...tuyChon]);
  for (const k of Object.keys(obj)) if (!hop.has(k)) loi.them(noi, `trường lạ "${k}" (kiểm tra chính tả; các trường hợp lệ: ${[...hop].join(', ')})`);
  return true;
}

function kiemNguon(nguon, noi, loi) {
  if (!nguon || typeof nguon !== 'object') return loi.them(noi, 'thiếu "nguon" ({ loai: de-cu | quiz | moi, chi_tiet: ... })');
  kiemTruong(nguon, ['loai'], ['chi_tiet'], noi + ' > nguon', loi);
  if (!LOAI_NGUON.includes(nguon.loai)) loi.them(noi, `nguon.loai phải là một trong: ${LOAI_NGUON.join(', ')}`);
  if ((nguon.loai === 'de-cu' || nguon.loai === 'quiz') && !laChuoi(nguon.chi_tiet))
    loi.them(noi, 'câu lấy từ đề cũ/quiz phải ghi nguon.chi_tiet (vd "Đề HK182, câu 19, mã đề 1821")');
}

/** Ghép chương trình cần chạy từ code hiển thị và khuôn kiem_tra.chuong_trinh (nếu có). */
export function ghepChuongTrinh(code, chuongTrinh) {
  if (chuongTrinh) {
    if (code != null && !chuongTrinh.includes('{{CODE}}')) throw new Error('kiem_tra.chuong_trinh phải chứa {{CODE}} để cắm code vào');
    return chuongTrinh.replace('{{CODE}}', code ?? '');
  }
  return code;
}

function coMain(code) {
  return /\bmain\s*\(/.test(code ?? '');
}

/* ------------------------------------------------------------------ */
/* Thẻ học                                                            */
/* ------------------------------------------------------------------ */

function kiemKhoiCode(k, noi, loi, viec, the) {
  // viec: danh sách chương trình cần chạy để kiểm.
  if (k.dong !== undefined) {
    if (!Array.isArray(k.dong)) loi.them(noi, '"dong" phải là danh sách { dong: số dòng hoặc "a-b", y: giải thích }');
    else {
      const soDong = String(k.code ?? '').replace(/\n$/, '').split('\n').length;
      for (const [i, d] of k.dong.entries()) {
        kiemTruong(d, ['dong', 'y'], [], `${noi} > dong[${i}]`, loi);
        const m = String(d?.dong ?? '').match(/^(\d+)(?:-(\d+))?$/);
        if (!m) loi.them(noi, `dong[${i}].dong phải là số dòng hoặc khoảng "a-b"`);
        else if (Number(m[2] ?? m[1]) > soDong || Number(m[1]) < 1) loi.them(noi, `dong[${i}] trỏ tới dòng ${d.dong}, nhưng code chỉ có ${soDong} dòng`);
      }
    }
  }
  // Code trong thẻ phải hiện đủ chương trình đã chạy (kể cả printf), để người học thấy số nào là của biến nào.
  // Vì vậy thẻ không dùng khuôn kiem_tra.chuong_trinh; khuôn đó chỉ dành cho câu hỏi.
  if (k.kiem_tra !== undefined) loi.them(noi, 'code trong thẻ không dùng kiem_tra.chuong_trinh: hãy viết đủ chương trình (có main và printf) để người học thấy kết quả đến từ đâu');
  const chayDuoc = coMain(k.code);
  if (k.output !== undefined && !chayDuoc) loi.them(noi, 'có "output" thì code phải là chương trình đầy đủ có main và dòng printf in ra kết quả đó');
  if (coMain(k.code) && k.output === undefined) loi.them(noi, 'code có hàm main thì phải ghi "output" (kết quả chạy gcc) để kiểm');
  if (k.chay_thu && !coMain(k.code)) loi.them(noi, '"chay_thu: true" cần code là chương trình đầy đủ có main');
  if (k.output !== undefined && chayDuoc) {
    try {
      const de = (the.khoi ?? []).map((x) => x?.md ?? x?.giai_thich ?? '').join('\n');
      viec.push({ noi, de, chayThu: !!k.chay_thu, nguon: k.code, stdin: k.stdin ?? '', mong: String(k.output), kieu: 'output' });
    } catch (e) {
      loi.them(noi, e.message);
    }
  }
}

// Ước số dòng thẻ chiếm khi hiện: chữ 70 ký tự một dòng, code một dòng một dòng, hình khoảng 12 dòng.
// Một màn hình laptop (1440×900) chứa khoảng 30 dòng như vậy.
const DAI_THE_NEN = 32;
const DAI_THE_TOI_DA = 45;
export function uocDoDaiThe(t) {
  const dongChu = (s) => String(s ?? '').trim().split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 70)), 0);
  const dongCode = (k) => String(k.code).trimEnd().split('\n').length + (k.output != null ? 2 + String(k.output).split('\n').length : 0) + (k.dong ? 3 : 0) + 1;
  let n = 3;
  for (const k of t.khoi ?? []) {
    if (!k) continue;
    if (k.bay !== undefined) n += 2 + dongChu(k.giai_thich) + (k.code != null ? dongCode(k) : 0);
    else if (k.hinh !== undefined) n += 12;
    else if (k.code !== undefined) n += dongCode(k);
    else if (k.md !== undefined) n += dongChu(k.md) + 1;
  }
  return n;
}

function kiemThe(t, noi, ch, loi, viec) {
  if (!kiemTruong(t, ['id', 'muc', 'tieu_de', 'loai', 'khoi'], [], noi, loi)) return;
  if (!LOAI_THE.includes(t.loai)) loi.them(noi, `loai phải là một trong: ${LOAI_THE.join(', ')}`);
  if (!Array.isArray(t.khoi) || !t.khoi.length) return loi.them(noi, '"khoi" phải là danh sách khối nội dung, không rỗng');
  // Mỗi thẻ một ý, dài khoảng một màn hình laptop; mỗi bẫy một thẻ.
  const soBay = t.khoi.filter((k) => k?.bay !== undefined).length;
  if (soBay > 1) loi.them(noi, `thẻ có ${soBay} bẫy; mỗi thẻ chỉ một bẫy, tách thành ${soBay} thẻ`);
  const dai = uocDoDaiThe(t);
  if (dai > DAI_THE_TOI_DA) loi.them(noi, `thẻ quá dài (ước khoảng ${dai} dòng, tối đa ${DAI_THE_TOI_DA}, khoảng một màn hình laptop); tách thành nhiều thẻ, mỗi thẻ một ý`);
  else if (dai > DAI_THE_NEN) loi.canh(noi, `thẻ hơi dài (ước khoảng ${dai} dòng, nên dưới ${DAI_THE_NEN}); cân nhắc tách thẻ`);
  t.khoi.forEach((k, i) => {
    const nk = `${noi} > khoi[${i}]`;
    // Loại khối: bay > hinh > code > md (khối bay có thể có code bên trong).
    const loai = ['bay', 'hinh', 'code', 'md'].filter((x) => k && k[x] !== undefined).slice(0, 1);
    if (loai.length !== 1) return loi.them(nk, 'mỗi khối phải có một trong các khóa: md, code, hinh, bay');
    if (loai[0] === 'md') {
      kiemTruong(k, ['md'], [], nk, loi);
      if (/```/.test(k.md)) loi.them(nk, 'không viết code trong khối md; dùng khối code riêng để code được tô màu và kiểm bằng gcc');
    } else if (loai[0] === 'code') {
      kiemTruong(k, ['code'], ['dong', 'stdin', 'output', 'chay_thu', 'tieu_de'], nk, loi);
      kiemKhoiCode(k, nk, loi, viec, t);
    } else if (loai[0] === 'hinh') {
      kiemTruong(k, ['hinh', 'chu_thich'], [], nk, loi);
      if (laChuoi(k.hinh) && !existsSync(join(ch.dir, k.hinh))) loi.them(nk, `không thấy file hình ${k.hinh} trong thư mục chương`);
      else if (laChuoi(k.hinh) && /\.svg$/i.test(k.hinh)) {
        // Hình phải đọc rõ ở cả nền sáng và nền tối (xem tools/lib/hinh.mjs).
        try {
          const svg = readFileSync(join(ch.dir, k.hinh), 'utf8');
          for (const e of loiXml(svg)) loi.them(nk, `hình ${k.hinh} ${e} (trình duyệt sẽ không vẽ được hình)`);
          const thieu = mauChuaCoBanToi(svg);
          if (thieu.length)
            loi.them(nk, `hình ${k.hinh} có màu viết cứng chưa có bản tối: ${thieu.join(', ')}. Dùng currentColor, thêm khối @media (prefers-color-scheme: dark), hoặc thêm màu vào BANG_TOI trong tools/lib/hinh.mjs`);
        } catch (e) {
          loi.them(nk, `hình ${k.hinh}: ${e.message}`);
        }
      }
      if (laChuoi(k.chu_thich) && !/^Hình\s+\d+(\.\d+)*/.test(k.chu_thich)) loi.them(nk, 'chu_thich phải bắt đầu bằng "Hình <số>" giống cách đoạn chữ gọi tên hình');
      const truoc = t.khoi[i - 1];
      const so = String(k.chu_thich ?? '').match(/^Hình\s+(\d+(?:\.\d+)*)/)?.[1];
      if (so && !(truoc?.md && truoc.md.includes('Hình ' + so)))
        loi.them(nk, `hình phải đặt ngay sau đoạn md nhắc tới "Hình ${so}"`);
    } else {
      kiemTruong(k, ['bay', 'giai_thich'], ['code', 'output', 'stdin', 'nguon', 'dong', 'chay_thu'], nk, loi);
      if (k.code !== undefined) kiemKhoiCode(k, nk, loi, viec, t);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Câu hỏi                                                            */
/* ------------------------------------------------------------------ */

const TRUONG_CAU = {
  batBuoc: ['id', 'loai', 'the', 'muc', 'nguon', 'de', 'dap_an', 'giai_thich'],
  tuyChon: ['nhom', 'code', 'stdin', 'sai', 'dap_an_khac', 'kiem_tra', 'bien_the', 'khong_doi_so', 'do_kho'],
};

/** Mở rộng một câu thành danh sách biến thể đã thay số. */
export function moRongCau(c) {
  const ds = Array.isArray(c.bien_the) && c.bien_the.length ? c.bien_the : [{}];
  return ds.map((b) => {
    const t = (s) => (s == null ? s : thayMau(s, b));
    return {
      de: t(c.de),
      code: t(c.code),
      stdin: t(c.stdin),
      dap_an: t(String(c.dap_an)),
      dap_an_khac: (c.dap_an_khac ?? []).map((x) => t(String(x))),
      sai: (c.sai ?? []).map((s) => ({ chon: t(String(s.chon)), vi_sao: t(s.vi_sao) })),
      giai_thich: t(c.giai_thich),
      kiem_tra: c.kiem_tra
        ? { kieu: c.kiem_tra.kieu ?? 'output', chuong_trinh: t(c.kiem_tra.chuong_trinh), ket_qua: t(c.kiem_tra.ket_qua) }
        : c.code != null
          ? { kieu: 'output' }
          : null,
    };
  });
}

function kiemCau(c, noi, loi, viec) {
  if (!kiemTruong(c, TRUONG_CAU.batBuoc, TRUONG_CAU.tuyChon, noi, loi)) return;
  if (!['trac-nghiem', 'dien'].includes(c.loai)) loi.them(noi, 'loai phải là trac-nghiem hoặc dien');
  if (c.nhom !== undefined && !NHOM.includes(c.nhom)) loi.them(noi, `nhom phải là ${NHOM.join(' hoặc ')}`);
  if (c.do_kho !== undefined && ![1, 2, 3].includes(c.do_kho)) loi.them(noi, 'do_kho phải là 1, 2 hoặc 3');
  kiemNguon(c.nguon, noi, loi);
  if (/```/.test(c.de ?? '')) loi.them(noi, 'không đặt code trong "de"; đưa code vào trường "code" để được kiểm bằng gcc');
  if (c.loai === 'trac-nghiem') {
    if (!Array.isArray(c.sai) || c.sai.length !== 3) loi.them(noi, 'câu trắc nghiệm cần đúng 3 phương án sai trong "sai" (cộng đáp án là 4 phương án)');
    else c.sai.forEach((s, i) => kiemTruong(s, ['chon', 'vi_sao'], [], `${noi} > sai[${i}]`, loi));
    if (c.dap_an_khac) loi.them(noi, 'dap_an_khac chỉ dùng cho câu điền');
  } else if (c.sai) loi.them(noi, 'câu điền không có "sai"');
  if (c.bien_the !== undefined) {
    if (!Array.isArray(c.bien_the) || !c.bien_the.length) loi.them(noi, 'bien_the phải là danh sách không rỗng');
    else c.bien_the.forEach((b, i) => (!b || typeof b !== 'object' || Array.isArray(b)) && loi.them(noi, `bien_the[${i}] phải là các cặp tên: giá trị`));
  }
  if (c.code != null && !(Array.isArray(c.bien_the) && c.bien_the.length >= 3) && !laChuoi(c.khong_doi_so))
    loi.them(noi, 'câu có code cần ít nhất 3 biến thể trong bien_the, hoặc ghi lý do không đổi số được trong khong_doi_so');
  // Biến dùng trong mẫu phải có ở mọi biến thể; biến khai báo phải được dùng.
  const dung = new Set();
  const chuoiMau = [c.de, c.code, c.stdin, c.dap_an, c.giai_thich, c.kiem_tra?.chuong_trinh, c.kiem_tra?.ket_qua, ...(c.dap_an_khac ?? []), ...(c.sai ?? []).flatMap((s) => [s?.chon, s?.vi_sao])];
  for (const s of chuoiMau) for (const v of timBien(s)) dung.add(v);
  (c.bien_the ?? []).forEach((b, i) => {
    for (const v of dung) if (!(v in (b ?? {}))) loi.them(noi, `bien_the[${i}] thiếu giá trị cho {{${v}}}`);
  });
  if (c.kiem_tra !== undefined) {
    kiemTruong(c.kiem_tra, [], ['kieu', 'chuong_trinh', 'ket_qua'], noi + ' > kiem_tra', loi);
    const kieu = c.kiem_tra?.kieu ?? 'output';
    if (!['output', 'chuong-trinh', 'loi-bien-dich'].includes(kieu)) loi.them(noi, 'kiem_tra.kieu phải là output, chuong-trinh hoặc loi-bien-dich');
    if (kieu === 'chuong-trinh' && (!laChuoi(c.kiem_tra.chuong_trinh) || c.kiem_tra.ket_qua == null))
      loi.them(noi, 'kiem_tra.kieu chuong-trinh cần chuong_trinh và ket_qua');
  }
  let bts;
  try {
    bts = moRongCau(c);
  } catch (e) {
    return loi.them(noi, e.message);
  }
  bts.forEach((b, i) => {
    const nb = bts.length > 1 ? `${noi} [biến thể ${i + 1}]` : noi;
    if (c.loai === 'trac-nghiem') {
      const tatCa = [b.dap_an, ...b.sai.map((s) => s.chon)];
      const chuan = tatCa.map((x) => x.trim().replace(/\s+/g, ' '));
      if (new Set(chuan).size !== chuan.length) loi.them(nb, 'có hai phương án trùng nhau: ' + JSON.stringify(tatCa));
      for (const p of tatCa) if (CAM_PHUONG_AN.some((re) => re.test(p))) loi.them(nb, `phương án "${p}" phụ thuộc phương án khác hoặc thứ tự; không dùng được khi xáo trộn`);
      const dai = tatCa.map((x) => x.length);
      if (Math.max(...dai) > 15 && Math.max(...dai) > 2.5 * Math.min(...dai)) loi.canh(nb, 'độ dài các phương án chênh nhiều; người làm dễ đoán đáp án theo độ dài');
      const daiNhat = tatCa.indexOf(tatCa.reduce((a, x) => (x.length > a.length ? x : a)));
      if (daiNhat === 0 && dai.filter((x) => x === dai[0]).length === 1 && dai[0] > 20) loi.canh(nb, 'đáp án đúng là phương án dài nhất');
    }
    const kt = b.kiem_tra;
    if (!kt) return;
    try {
      if (kt.kieu === 'output') {
        if (b.code == null && !kt.chuong_trinh) return loi.them(nb, 'kiem_tra.kieu output cần có code');
        const nguon = ghepChuongTrinh(b.code, kt.chuong_trinh);
        if (!coMain(nguon)) return loi.them(nb, 'code không có main; thêm kiem_tra.chuong_trinh chứa {{CODE}} hoặc dùng kieu chuong-trinh');
        viec.push({ noi: nb, id: c.id, bienThe: i, de: b.de, nguon, stdin: b.stdin ?? '', mong: b.dap_an, kieu: c.loai === 'dien' ? 'gia-tri' : 'output', mongKhac: b.dap_an_khac });
      } else if (kt.kieu === 'chuong-trinh') {
        viec.push({ noi: nb, id: c.id, bienThe: i, de: b.de, nguon: ghepChuongTrinh(b.code, kt.chuong_trinh), stdin: b.stdin ?? '', mong: String(kt.ket_qua), kieu: 'output' });
      } else {
        viec.push({ noi: nb, id: c.id, bienThe: i, nguon: ghepChuongTrinh(b.code, kt.chuong_trinh), kieu: 'loi-bien-dich' });
      }
    } catch (e) {
      loi.them(nb, e.message);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Bài code                                                           */
/* ------------------------------------------------------------------ */

const TRUONG_BAI = {
  batBuoc: ['id', 'loai', 'tieu_de', 'muc', 'the', 'nguon', 'de', 'khung', 'goi_y', 'loi_giai', 'giai_thich', 'test'],
  tuyChon: ['nhom', 'chuong_trinh', 'do_kho', 'gioi_han_ms'],
};

export function ghepBaiLam(bai, baiLam) {
  if (bai.loai === 'ham') return bai.chuong_trinh.replace('{{BAI_LAM}}', baiLam);
  return baiLam;
}

/** Tách khuôn chương trình của bài dạng hàm thành phần trước và sau chỗ làm bài (để báo đúng số dòng lỗi). */
export function soDongTruocBaiLam(bai) {
  if (bai.loai !== 'ham') return 0;
  return bai.chuong_trinh.split('{{BAI_LAM}}')[0].split('\n').length - 1;
}

function kiemBai(b, noi, loi, viec) {
  if (!kiemTruong(b, TRUONG_BAI.batBuoc, TRUONG_BAI.tuyChon, noi, loi)) return;
  if (!['ham', 'chuong-trinh'].includes(b.loai)) loi.them(noi, 'loai phải là ham hoặc chuong-trinh');
  if (b.nhom !== undefined && !NHOM.includes(b.nhom)) loi.them(noi, `nhom phải là ${NHOM.join(' hoặc ')}`);
  if (b.do_kho !== undefined && ![1, 2, 3].includes(b.do_kho)) loi.them(noi, 'do_kho phải là 1, 2 hoặc 3');
  kiemNguon(b.nguon, noi, loi);
  if (b.loai === 'ham') {
    if (!laChuoi(b.chuong_trinh) || !b.chuong_trinh.includes('{{BAI_LAM}}')) loi.them(noi, 'bài dạng ham cần "chuong_trinh" (gồm #include và main) có chỗ {{BAI_LAM}}');
  } else if (b.chuong_trinh !== undefined) loi.them(noi, 'bài dạng chuong-trinh không dùng "chuong_trinh"; người làm viết cả chương trình');
  if (!Array.isArray(b.goi_y) || !b.goi_y.length) loi.them(noi, 'goi_y phải là danh sách các bước gợi ý, ít nhất 1');
  if (!Array.isArray(b.test)) return loi.them(noi, 'test phải là danh sách');
  b.test.forEach((t, i) => kiemTruong(t, ['ra'], ['vao', 'an', 'bien', 'tep_vao', 'tep_ra', 'mo_ta'], `${noi} > test[${i}]`, loi));
  const hien = b.test.filter((t) => !t.an);
  const an = b.test.filter((t) => t.an);
  if (hien.length < 2) loi.them(noi, 'cần ít nhất 2 testcase hiện (an: false)');
  if (an.length < 3) loi.them(noi, 'cần ít nhất 3 testcase ẩn (an: true)');
  if (!an.some((t) => laChuoi(t.bien))) loi.them(noi, 'testcase ẩn phải có trường hợp biên, ghi rõ trong "bien" (vd "n = 0", "số âm", "chuỗi rỗng")');
  if (!laChuoi(b.khung) || !laChuoi(b.loi_giai) || (b.loai === 'ham' && !laChuoi(b.chuong_trinh))) return;
  const gioiHan = b.gioi_han_ms ?? 2000;
  viec.push({ noi: noi + ' > khung', id: b.id, nguon: ghepBaiLam(b, b.khung), kieu: 'chi-bien-dich' });
  b.test.forEach((t, i) => {
    viec.push({
      noi: `${noi} > test[${i}]${t.bien ? ` (${t.bien})` : ''}`,
      id: b.id,
      nguon: ghepBaiLam(b, b.loi_giai),
      stdin: t.vao ?? '',
      mong: String(t.ra),
      tepVao: t.tep_vao ?? {},
      tepRa: t.tep_ra ?? {},
      gioiHanMs: gioiHan,
      kieu: 'test',
    });
  });
}

/* ------------------------------------------------------------------ */
/* Đọc toàn bộ                                                         */
/* ------------------------------------------------------------------ */

const TRUONG_CHUONG = { batBuoc: ['ma', 'so', 'ten', 'muc'], tuyChon: ['trong_pham_vi_thi', 'gioi_thieu'] };

/**
 * Đọc mọi chương trong thuMucNoiDung (bỏ qua thư mục bắt đầu bằng "_" như _mau).
 * Trả về { chuong: [...], loi: LoiNoiDung, viec: [chương trình cần chạy để kiểm] }.
 */
export function docNoiDung(thuMucNoiDung, { chiChuong } = {}) {
  const loi = new LoiNoiDung();
  const viec = [];
  const dsChuong = [];
  const idDaCo = new Map();
  const theDaCo = new Set();
  const thamChieuThe = [];
  if (!existsSync(thuMucNoiDung)) return { chuong: [], loi, viec };
  const thuMuc = readdirSync(thuMucNoiDung)
    .filter((d) => !d.startsWith('_') && !d.startsWith('.') && statSync(join(thuMucNoiDung, d)).isDirectory())
    .sort();
  for (const d of thuMuc) {
    const dir = join(thuMucNoiDung, d);
    const rel = (f) => relative(process.cwd(), f);
    if (!RE_MA_CHUONG.test(d)) {
      loi.them(rel(dir), 'tên thư mục chương phải là c01 … c09');
      continue;
    }
    const fChuong = join(dir, 'chuong.yaml');
    if (!existsSync(fChuong)) {
      loi.them(rel(dir), 'thiếu chuong.yaml');
      continue;
    }
    const meta = docYaml(fChuong, loi);
    if (!meta) continue;
    kiemTruong(meta, TRUONG_CHUONG.batBuoc, TRUONG_CHUONG.tuyChon, rel(fChuong), loi);
    if (meta.ma !== d) loi.them(rel(fChuong), `ma phải trùng tên thư mục (${d})`);
    if (meta.so !== Number(d.slice(1))) loi.them(rel(fChuong), `so phải là ${Number(d.slice(1))}`);
    const muc = meta.muc && typeof meta.muc === 'object' ? meta.muc : {};
    const ch = { ...meta, dir, the: [], cauHoi: [], baiCode: [] };
    const chon = !chiChuong || chiChuong.includes(d);
    const viecCh = chon ? viec : [];
    const themId = (id, noi) => {
      if (!laChuoi(id)) return;
      if (!RE_ID.test(id)) loi.them(noi, `mã "${id}" sai dạng: chữ thường không dấu, số, gạch nối, bắt đầu bằng "${d}-"`);
      else if (!id.startsWith(d + '-')) loi.them(noi, `mã "${id}" phải bắt đầu bằng "${d}-"`);
      if (idDaCo.has(id)) loi.them(noi, `mã "${id}" bị trùng (đã dùng ở ${idDaCo.get(id)})`);
      idDaCo.set(id, noi);
    };
    const kiemMuc = (x, noi) => {
      if (x?.muc !== undefined && !(String(x.muc) in muc)) loi.them(noi, `muc "${x.muc}" không có trong chuong.yaml của chương`);
    };

    const fThe = join(dir, 'the.yaml');
    const dsThe = existsSync(fThe) ? (docYaml(fThe, loi) ?? []) : [];
    if (!Array.isArray(dsThe)) loi.them(rel(fThe), 'phải là danh sách thẻ');
    else
      dsThe.forEach((t, i) => {
        const noi = `${rel(fThe)} > ${t?.id ?? '#' + (i + 1)}`;
        themId(t?.id, noi);
        kiemMuc(t, noi);
        kiemThe(t, noi, ch, loi, viecCh);
        theDaCo.add(t?.id);
        ch.the.push(t);
      });

    const fCau = join(dir, 'cau-hoi.yaml');
    const dsCau = existsSync(fCau) ? (docYaml(fCau, loi) ?? []) : [];
    if (!Array.isArray(dsCau)) loi.them(rel(fCau), 'phải là danh sách câu hỏi');
    else
      dsCau.forEach((c, i) => {
        const noi = `${rel(fCau)} > ${c?.id ?? '#' + (i + 1)}`;
        themId(c?.id, noi);
        kiemMuc(c, noi);
        kiemCau(c, noi, loi, viecCh);
        if (c?.the) thamChieuThe.push([c.the, noi]);
        ch.cauHoi.push(c);
      });

    const dBai = join(dir, 'bai-code');
    if (existsSync(dBai)) {
      for (const f of readdirSync(dBai).filter((f) => /\.ya?ml$/.test(f)).sort()) {
        const fb = join(dBai, f);
        const b = docYaml(fb, loi);
        if (!b) continue;
        const noi = `${rel(fb)}`;
        if (b.id && f.replace(/\.ya?ml$/, '') !== b.id) loi.them(noi, `tên file phải trùng mã bài: ${b.id}.yaml`);
        themId(b.id, noi);
        kiemMuc(b, noi);
        kiemBai(b, noi, loi, viecCh);
        if (b.the) thamChieuThe.push([b.the, noi]);
        ch.baiCode.push(b);
      }
    }
    dsChuong.push(ch);
  }
  for (const [id, noi] of thamChieuThe) if (!theDaCo.has(id)) loi.them(noi, `thẻ "${id}" không tồn tại (trường "the")`);
  return { chuong: dsChuong, loi, viec };
}
