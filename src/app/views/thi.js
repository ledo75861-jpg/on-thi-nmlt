// Thi thử theo khung đề cũ (HK182): 16 trắc nghiệm, 5 điền kết quả, 3 tự luận, 90 phút.
// Giống thi trên giấy: không gợi ý code, không báo lỗi lúc gõ, không chạy thử; nộp bài mới chấm.
import { h, xoaVa, xao } from '../ui.js';
import { md, mdDong } from '../md.js';
import { khoiCode } from '../tomau.js';
import { layThiThu } from '../du-lieu.js';
import { ghiThi, layTienDo } from '../tien-do.js';
import { chamDien, deCau } from '../cau-hoi.js';
import { khoiNap, chamBai, veLoiBienDich, veKetQuaTest } from '../cham-code.js';
import { napTrinhBienDich } from '../trinh-chay.js';

const KHOA_DANG_LAM = 'nmlt-thi-dang-lam';
const CHU = 'ABCD';

export async function dsThi(main, { index }) {
  const thi = await layThiThu();
  const daLam = layTienDo().thi;
  const dangLam = JSON.parse(localStorage.getItem(KHOA_DANG_LAM) || 'null');
  const tt = thi.cau_hinh;
  main.append(
    h(
      'div.doc',
      h('h1', 'Thi thử'),
      h(
        'p',
        `Mỗi đề gồm ${tt.trac_nghiem.diem_moi_cau * 16} điểm trắc nghiệm (16 câu × ${tt.trac_nghiem.diem_moi_cau}), ${tt.dien.so_cau * tt.dien.diem_moi_cau} điểm điền kết quả (${tt.dien.so_cau} câu × ${tt.dien.diem_moi_cau}) và ${tt.tu_luan.diem.reduce((a, b) => a + b, 0)} điểm tự luận (${tt.tu_luan.diem.join(' + ')}), làm trong ${tt.thoi_gian_phut} phút.`,
      ),
      h('p.phu', tt.ghi_chu),
      h(
        'ul',
        h('li', 'Như thi trên giấy: ô viết code không tự gợi ý, không báo lỗi lúc gõ và không có nút chạy thử.'),
        h('li', 'Bấm nộp (hoặc hết giờ) thì trang mới chạy testcase và chấm điểm. Câu tự luận được điểm theo tỷ lệ testcase qua.'),
        h('li', 'Sau khi nộp, trang hiện đáp án và lời giải mẫu để bạn tự so hướng làm.'),
        h('li', 'Câu trong đề thi thử không xuất hiện ở phần luyện tập, và các đề không trùng câu nhau.'),
      ),
      dangLam ? h('p.thong-bao.canh', `Bạn đang làm dở đề ${dangLam.so}. `, h('a', { href: `#/thi/${dangLam.so}` }, 'Làm tiếp')) : null,
      thi.de.length ? null : h('p.thong-bao', 'Chưa đủ câu để ghép đề thi thử. Đề sẽ có khi các chương soạn xong phần câu để riêng.'),
    ),
    h(
      'div.luoi',
      thi.de.map((d) => {
        const ls = daLam.filter((x) => x.de === d.so);
        const tot = ls.length ? Math.max(...ls.map((x) => x.diem)) : null;
        return h('a.o', { href: `#/thi/${d.so}` }, h('div.o-so', `${d.tn.length} TN · ${d.dien.length} điền · ${d.tu_luan.length} tự luận`), h('div.o-ten', `Đề ${d.so}`), h('div.o-dem', tot == null ? 'Chưa làm' : `Đã làm ${ls.length} lần · cao nhất ${tot.toFixed(2)} điểm`));
      }),
    ),
  );
}

function dinhDangGio(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export async function lamThi(main, ctx, so) {
  const thi = await layThiThu();
  const de = thi.de.find((d) => d.so === so);
  if (!de) throw new Error('Không có đề này.');
  const tt = thi.cau_hinh;
  const timCau = (id) => thi.cau.find((c) => c.id === id);
  const timBai = (id) => thi.bai.find((b) => b.id === id);

  // Trạng thái bài làm lưu lại để tải lại trang không mất bài.
  let bl = JSON.parse(localStorage.getItem(KHOA_DANG_LAM) || 'null');
  if (!bl || bl.so !== so) {
    if (bl && !confirm(`Bạn đang làm dở đề ${bl.so}. Bỏ bài đó để làm đề ${so}?`)) {
      location.hash = `#/thi/${bl.so}`;
      return;
    }
    const chonBt = (id) => Math.floor(Math.random() * timCau(id).bt.length);
    bl = {
      so,
      batDau: Date.now(),
      bt: Object.fromEntries([...de.tn, ...de.dien].map((id) => [id, chonBt(id)])),
      thuTuPa: Object.fromEntries(de.tn.map((id) => [id, xao([0, 1, 2, 3])])),
      tl: {},
      code: Object.fromEntries(de.tu_luan.map((id) => [id, timBai(id).khung])),
    };
  }
  const luu = () => localStorage.setItem(KHOA_DANG_LAM, JSON.stringify(bl));
  luu();
  const hetGio = bl.batDau + tt.thoi_gian_phut * 60000;

  const dongHo = h('span.dong-ho', { role: 'timer', 'aria-label': 'Thời gian còn lại' });
  const nutNop = h('button.nut.nut-chinh', { type: 'button', onclick: () => nop(false) }, 'Nộp bài');
  const nutNopDuoi = h('button.nut.nut-chinh.nut-to', { type: 'button', onclick: () => nop(false) }, 'Nộp bài');
  const trinhSoan = {};
  let daNop = false;

  // Tải sẵn trình biên dịch ở nền để lúc nộp chấm nhanh; không dùng trong lúc làm bài.
  napTrinhBienDich().catch(() => {});

  const phuongAn = (c, bt) => {
    const goc = [bt.dap_an, ...bt.sai.map((s) => s.chon)];
    return bl.thuTuPa[c.id].map((k) => ({ chon: goc[k], dung: k === 0, vi_sao: k === 0 ? null : bt.sai[k - 1].vi_sao }));
  };

  let stt = 0;
  const phanTN = de.tn.map((id) => {
    const c = timCau(id);
    const bt = c.bt[bl.bt[id]];
    const ds = phuongAn(c, bt);
    const so = ++stt;
    const nut = ds.map((p, i) =>
      h(
        'button.pa',
        {
          type: 'button',
          'aria-pressed': String(bl.tl[id] === i),
          onclick: () => {
            if (daNop) return;
            bl.tl[id] = i;
            luu();
            nut.forEach((b, j) => {
              b.setAttribute('aria-pressed', String(j === i));
              b.style.borderColor = j === i ? 'var(--ink)' : '';
              b.querySelector('.dau-kq').textContent = j === i ? '●' : '';
            });
          },
          style: bl.tl[id] === i ? { borderColor: 'var(--ink)' } : {},
        },
        h('span.phim', CHU[i]),
        h('span.nd', { html: mdDong(p.chon) }),
        h('span.dau-kq', { 'aria-hidden': 'true' }, bl.tl[id] === i ? '●' : ''),
      ),
    );
    return h('div.cau-thi', { id: 'cau-' + so }, h('div.cau-thi-so', `Câu ${so}`), deCau(bt), h('div.phuong-an', nut));
  });
  const phanDien = de.dien.map((id) => {
    const c = timCau(id);
    const bt = c.bt[bl.bt[id]];
    const so = ++stt;
    const input = h('input', {
      type: 'text',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-label': `Trả lời câu ${so}`,
      value: bl.tl[id] ?? '',
      oninput: (e) => {
        bl.tl[id] = e.target.value;
        luu();
      },
    });
    return h('div.cau-thi', { id: 'cau-' + so }, h('div.cau-thi-so', `Câu ${so}`), deCau(bt), h('div.o-dien', input));
  });
  const phanTL = de.tu_luan.map((id, k) => {
    const b = timBai(id);
    const so = ++stt;
    const o = h('div.trinh-soan');
    trinhSoan[id] = o;
    return h(
      'div.cau-thi',
      { id: 'cau-' + so },
      h('div.cau-thi-so', `Câu ${so} (${tt.tu_luan.diem[k]} điểm)`),
      h('div', { html: md(b.de) }),
      b.loai === 'ham' ? h('details.khuon-chi-doc', h('summary', 'Chương trình dùng để chấm (có sẵn hàm main)'), khoiCode(b.chuong_trinh.replace('{{BAI_LAM}}', '/* ... code của bạn ... */')).el) : null,
      o,
    );
  });

  const vungKq = h('div');
  const than = h(
    'div.doc',
    { style: { maxWidth: '820px' } },
    h('div.hang-nut', { style: { justifyContent: 'space-between', position: 'sticky', top: '108px', zIndex: 5, background: 'var(--bg)', padding: '8px 0' } }, h('strong', `Đề thi thử ${so}`), dongHo, nutNop),
    vungKq,
    h('div.muc-thi', h('h2', { style: { margin: 0 } }, 'I. Trắc nghiệm'), h('span.phu', `${de.tn.length} câu × ${tt.trac_nghiem.diem_moi_cau} điểm`)),
    phanTN,
    h('div.muc-thi', h('h2', { style: { margin: 0 } }, 'II. Điền kết quả'), h('span.phu', `${de.dien.length} câu × ${tt.dien.diem_moi_cau} điểm`)),
    phanDien,
    h('div.muc-thi', h('h2', { style: { margin: 0 } }, 'III. Tự luận'), h('span.phu', 'Chấm theo tỷ lệ testcase qua')),
    phanTL,
    h('div.day-hanh-dong', nutNopDuoi),
  );
  main.append(than);

  // Ô soạn ở chế độ thi: tắt tự gợi ý và tự đóng ngoặc, không báo lỗi lúc gõ.
  try {
    const { taoTrinhSoan } = await import('../editor.js');
    for (const id of de.tu_luan)
      trinhSoan[id] = taoTrinhSoan(trinhSoan[id], {
        noiDung: bl.code[id],
        cheDoThi: true,
        onDoi: (s) => {
          bl.code[id] = s;
          luu();
        },
      });
  } catch {
    for (const id of de.tu_luan) {
      const ta = h('textarea.du-phong', { spellcheck: 'false', oninput: (e) => ((bl.code[id] = e.target.value), luu()) }, bl.code[id]);
      trinhSoan[id].append(ta);
      trinhSoan[id] = { lay: () => ta.value };
    }
  }

  const demGio = setInterval(() => {
    const con = hetGio - Date.now();
    dongHo.textContent = dinhDangGio(con);
    dongHo.classList.toggle('gap', con < 5 * 60000);
    if (con <= 0 && !daNop) nop(true);
  }, 1000);
  dongHo.textContent = dinhDangGio(hetGio - Date.now());

  async function nop(tuDong) {
    if (daNop) return;
    if (!tuDong) {
      const chuaLam = [...de.tn, ...de.dien].filter((id) => bl.tl[id] == null || bl.tl[id] === '').length;
      if (!confirm(chuaLam ? `Còn ${chuaLam} câu chưa trả lời. Nộp bài?` : 'Nộp bài?')) return;
    }
    daNop = true;
    clearInterval(demGio);
    than.querySelectorAll('button.pa, input').forEach((x) => (x.disabled = true));
    nutNop.hidden = true;
    nutNopDuoi.hidden = true;
    dongHo.hidden = true;
    window.scrollTo(0, 0);
    xoaVa(vungKq, h('p.thong-bao', tuDong ? 'Hết giờ, đã tự nộp bài. ' : '', 'Đang chấm phần tự luận…'));
    const vungNap = h('div');
    vungKq.append(vungNap);

    let diemTN = 0;
    let diemDien = 0;
    const chiTiet = [];
    de.tn.forEach((id, i) => {
      const c = timCau(id);
      const bt = c.bt[bl.bt[id]];
      const ds = phuongAn(c, bt);
      const chon = bl.tl[id];
      const dung = chon != null && ds[chon]?.dung;
      if (dung) diemTN += tt.trac_nghiem.diem_moi_cau;
      chiTiet.push({ id, dung });
      const vung = phanTN[i];
      vung.querySelectorAll('button.pa').forEach((b, j) => {
        b.style.borderColor = '';
        const dau = b.querySelector('.dau-kq');
        if (ds[j].dung) {
          b.classList.add('dung');
          dau.textContent = '✓';
        } else if (j === chon) {
          b.classList.add('sai');
          dau.textContent = '✗';
        }
        if (!ds[j].dung) b.append(h('span.vi-sao', { html: mdDong('Sai vì: ' + ds[j].vi_sao) }));
      });
      vung.append(h('div.ket-qua', { class: dung ? 'dung' : 'sai' }, h('div.ket-qua-dau', dung ? '✓ Đúng' : chon == null ? '✗ Chưa trả lời' : '✗ Sai'), h('div', { html: md(bt.giai_thich) }), h('div.nguon', 'Nguồn: ' + c.nguon)));
    });
    de.dien.forEach((id, i) => {
      const c = timCau(id);
      const bt = c.bt[bl.bt[id]];
      const tl = bl.tl[id] ?? '';
      const dung = tl.trim() !== '' && chamDien(tl, bt);
      if (dung) diemDien += tt.dien.diem_moi_cau;
      chiTiet.push({ id, dung });
      phanDien[i].append(
        h('div.ket-qua', { class: dung ? 'dung' : 'sai' }, h('div.ket-qua-dau', dung ? '✓ Đúng' : '✗ Sai'), dung ? null : h('p', 'Đáp án: ', h('code', bt.dap_an)), h('div', { html: md(bt.giai_thich) }), h('div.nguon', 'Nguồn: ' + c.nguon)),
      );
    });

    let diemTL = 0;
    try {
      await khoiNap(vungNap);
    } catch {
      /* đã hiện lỗi trong vungNap */
    }
    for (const [k, id] of de.tu_luan.entries()) {
      const b = timBai(id);
      const code = trinhSoan[id].lay ? trinhSoan[id].lay() : bl.code[id];
      const diemCau = tt.tu_luan.diem[k];
      let diem = 0;
      let ketQua;
      try {
        const r = await chamBai(b, code);
        if (!r.bienDichOk) ketQua = veLoiBienDich(b, r);
        else {
          diem = (diemCau * r.ketQua.filter((x) => x.dung).length) / r.ketQua.length;
          ketQua = veKetQuaTest(b, r, { hienAn: true });
        }
      } catch (e) {
        ketQua = h('p.thong-bao.loi', 'Không chấm được: ' + e.message);
      }
      diemTL += diem;
      chiTiet.push({ id, diem });
      phanTL[k].append(h('div.khoi', { style: { marginTop: '12px' } }, h('p', h('strong', `Điểm: ${diem.toFixed(2)}/${diemCau}`)), ketQua), h('h3', 'Lời giải mẫu'), khoiCode(b.loi_giai).el, h('div', { html: md(b.giai_thich) }));
    }

    const tong = diemTN + diemDien + diemTL;
    ghiThi({ de: so, diem: tong, tn: diemTN, dien: diemDien, tu_luan: diemTL, chi_tiet: chiTiet, thoi_gian_ms: Date.now() - bl.batDau });
    localStorage.removeItem(KHOA_DANG_LAM);
    xoaVa(
      vungKq,
      h(
        'div.thong-bao',
        h('div.diem-lon', `${tong.toFixed(2)} / 10`),
        h('p', `Trắc nghiệm ${diemTN.toFixed(2)} · Điền kết quả ${diemDien.toFixed(2)} · Tự luận ${diemTL.toFixed(2)}`),
        h('p.phu.nho', tt.ghi_chu),
        h('div.hang-nut', h('a.nut', { href: '#/thi' }, 'Về danh sách đề'), h('a.nut', { href: '#/tien-do' }, 'Xem tiến độ')),
      ),
    );
  }

  return () => clearInterval(demGio);
}
