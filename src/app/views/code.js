// Phần Bài code: danh sách bài và trang làm bài (soạn code, chạy thử, nộp để chấm testcase).
import { h, xoaVa } from '../ui.js';
import { md, mdDong } from '../md.js';
import { khoiCode } from '../tomau.js';
import { layChuong } from '../du-lieu.js';
import { layBai, ghiBai } from '../tien-do.js';
import { moTheTrongHop } from '../hop-the.js';
import { khoiNap, chayThu, chamBai, veLoiBienDich, veKetQuaTest, doiDongLoi } from '../cham-code.js';

const DO_KHO = { 1: 'Cơ bản', 2: 'Vừa', 3: 'Khó' };

export async function dsBai(main, { maChuong }) {
  const ch = await layChuong(maChuong);
  main.append(
    h(
      'div.doc',
      h('h1', `Bài code: Chương ${ch.so}`),
      h('p.phu', 'Viết code trong khung có sẵn, chạy thử ngay trên trình duyệt, rồi nộp để chấm bằng testcase hiện và testcase ẩn. Phần này dùng tốt nhất trên máy tính.'),
      ch.bai.length ? null : h('p.thong-bao', 'Chương này chưa có bài code.'),
    ),
    h(
      'div.luoi',
      ch.bai.map((b) => {
        const tt = layBai(b.id);
        return h(
          'a.o',
          { href: `#/${maChuong}/code/${b.id}` },
          h('div.o-so', `Mục ${b.muc} · ${DO_KHO[b.do_kho] ?? ''}`),
          h('div.o-ten', { html: mdDong(b.tieu_de) }),
          h('div.o-dem', tt?.qua ? '✓ Đã qua hết testcase' : tt ? `Đã thử, qua ${tt.soDung ?? 0}/${b.test.length}` : `${b.test.length} testcase`),
        );
      }),
    ),
  );
}

export async function lamBai(main, { maChuong }, idBai) {
  const ch = await layChuong(maChuong);
  const bai = ch.bai.find((b) => b.id === idBai);
  if (!bai) throw new Error('Không tìm thấy bài này.');
  const daLuu = layBai(bai.id);
  const vungNap = h('div');
  const vungKq = h('div', { 'aria-live': 'polite' });
  const oSoan = h('div.trinh-soan');
  const stdin = h('textarea.o-nhap', { rows: 3, 'aria-label': 'Dữ liệu nhập khi chạy thử', placeholder: 'Dữ liệu nhập khi chạy thử (nếu chương trình dùng scanf)' }, bai.test.find((t) => !t.an)?.vao ?? '');
  let tsoan = null;
  let luuHen = null;
  const layCode = () => (tsoan ? tsoan.lay() : oSoan.querySelector('textarea')?.value ?? bai.khung);

  // Gợi ý từng bước, rồi mới cho xem lời giải.
  let soGoiY = 0;
  const vungGoiY = h('div');
  const nutGoiY = h('button.nut', { type: 'button', onclick: () => moGoiY() }, 'Gợi ý 1');
  const vungLoiGiai = h('div');
  // Nút lời giải luôn hiện để người học biết là có, nhưng chỉ bấm được sau khi đã mở hết gợi ý.
  const nutLoiGiai = h('button.nut', { type: 'button', disabled: bai.goi_y.length > 0, onclick: () => moLoiGiai() }, 'Xem lời giải mẫu');
  const ghiChuLoiGiai = h('p.phu.nho', { hidden: !bai.goi_y.length }, `Mở hết ${bai.goi_y.length} gợi ý thì xem được lời giải mẫu.`);
  function moGoiY() {
    if (soGoiY >= bai.goi_y.length) return;
    vungGoiY.append(h('div.thong-bao', h('strong', `Gợi ý ${soGoiY + 1}. `), h('span', { html: md(bai.goi_y[soGoiY]).replace(/^<p>|<\/p>\s*$/g, '') })));
    soGoiY++;
    if (soGoiY < bai.goi_y.length) nutGoiY.textContent = `Gợi ý ${soGoiY + 1}`;
    else {
      nutGoiY.hidden = true;
      nutLoiGiai.disabled = false;
      ghiChuLoiGiai.hidden = true;
    }
  }
  if (!bai.goi_y.length) nutGoiY.hidden = true;
  function moLoiGiai() {
    nutLoiGiai.hidden = true;
    ghiChuLoiGiai.hidden = true;
    xoaVa(vungLoiGiai, h('h3', 'Lời giải mẫu'), khoiCode(bai.loi_giai).el, h('div', { html: md(bai.giai_thich) }));
  }

  const nutChay = h('button.nut', { type: 'button', onclick: () => chayThuNgay() }, '▶ Chạy thử');
  const nutNop = h('button.nut.nut-chinh', { type: 'button', onclick: () => nop() }, 'Nộp bài (chạy hết testcase)');
  const datBan = (ban) => {
    nutChay.disabled = ban;
    nutNop.disabled = ban;
  };

  async function sanSang() {
    datBan(true);
    try {
      await khoiNap(vungNap);
    } finally {
      datBan(false);
    }
  }

  async function chayThuNgay() {
    await sanSang();
    datBan(true);
    xoaVa(vungKq, h('p.phu', 'Đang biên dịch và chạy…'));
    try {
      const tepVao = bai.test.find((t) => !t.an && t.tep_vao)?.tep_vao;
      const r = await chayThu(bai, layCode(), stdin.value, tepVao);
      if (!r.bienDichOk) {
        xoaVa(vungKq, veLoiBienDich(bai, r));
        tsoan?.toLoi(doiDongLoi(bai, r.loi, r.dongLoi).dong);
        return;
      }
      xoaVa(
        vungKq,
        h('div.output-nhan', 'Kết quả chạy thử'),
        h('pre.output', r.quaGio ? `Chạy quá ${bai.gioi_han_ms} ms nên đã dừng (vòng lặp vô hạn?).` : (r.stdout || '(không in gì)') + (r.loiChay ? '\n' + r.loiChay : '')),
        Object.entries(r.tep ?? {}).map(([f, nd]) => [h('div.output-nhan', `File ${f}`), h('pre.output', nd ?? '(chưa tạo file)')]),
      );
    } finally {
      datBan(false);
    }
  }

  async function nop() {
    await sanSang();
    datBan(true);
    xoaVa(vungKq, h('p.phu', 'Đang chấm…'));
    try {
      const code = layCode();
      const r = await chamBai(bai, code);
      if (!r.bienDichOk) {
        xoaVa(vungKq, veLoiBienDich(bai, r));
        tsoan?.toLoi(doiDongLoi(bai, r.loi, r.dongLoi).dong);
        ghiBai(bai.id, { code, soDung: 0 });
        return;
      }
      const soDung = r.ketQua.filter((k) => k.dung).length;
      const qua = soDung === r.ketQua.length;
      ghiBai(bai.id, { code, soDung, qua: qua || !!daLuu?.qua });
      xoaVa(
        vungKq,
        veKetQuaTest(bai, r),
        qua ? h('p', 'Bạn có thể so với lời giải mẫu để xem cách làm khác.') : h('p', 'Chưa qua hết. Xem testcase sai ở trên, mở gợi ý hoặc ', h('button.nut.nut-nhat', { type: 'button', onclick: () => moTheTrongHop(bai.the) }, 'xem lại thẻ'), '.'),
      );
      if (qua && !vungLoiGiai.childElementCount) {
        nutGoiY.hidden = true;
        nutLoiGiai.disabled = false;
        ghiChuLoiGiai.hidden = true;
      }
    } finally {
      datBan(false);
    }
  }

  // "Làm lại từ đầu" xóa code đang viết, nên đặt xa nút Nộp và hỏi lại trước khi xóa.
  const vungLamLai = h('div.lam-lai');
  function veLamLai() {
    xoaVa(
      vungLamLai,
      h('button.nut.nut-nhat.nho', { type: 'button', onclick: hoiLamLai }, 'Làm lại từ đầu…'),
    );
  }
  function hoiLamLai() {
    const nutXoa = h(
      'button.nut.nut-nguy',
      {
        type: 'button',
        onclick: () => {
          tsoan ? tsoan.dat(bai.khung) : (oSoan.querySelector('textarea').value = bai.khung);
          ghiBai(bai.id, { code: bai.khung });
          veLamLai();
        },
      },
      'Xóa và làm lại',
    );
    xoaVa(
      vungLamLai,
      h('div.thong-bao.canh', h('p', { style: { margin: '0 0 10px' } }, 'Xóa toàn bộ code bạn đang viết và quay về khung ban đầu? Không hoàn tác được.'), h('div.hang-nut', nutXoa, h('button.nut', { type: 'button', onclick: veLamLai }, 'Thôi, giữ code'))),
    );
    nutXoa.focus();
  }
  veLamLai();

  const testHien = bai.test.filter((t) => !t.an);
  main.append(
    h(
      'div.bai-luoi',
      h(
        'div.bai-trai',
        h('a.phu.nho', { href: `#/${maChuong}/code` }, '← Danh sách bài'),
        h('h1', { html: mdDong(bai.tieu_de) }),
        h('div.hang-nut', h('span.chip', `Mục ${bai.muc}`), h('span.chip', DO_KHO[bai.do_kho] ?? ''), h('span.chip', bai.loai === 'ham' ? 'Viết hàm' : 'Viết chương trình')),
        h('div', { style: { marginTop: '12px' }, html: md(bai.de) }),
        h('h3', 'Ví dụ'),
        testHien.map((t, i) =>
          h(
            'div.khoi',
            h('div.output-nhan', `Ví dụ ${i + 1}`),
            t.vao ? h('pre.output', 'Nhập:\n' + t.vao) : null,
            t.tep_vao ? h('pre.output', Object.entries(t.tep_vao).map(([f, nd]) => `File ${f}:\n${nd || '(trống)'}`).join('\n')) : null,
            h('pre.output', 'In ra:\n' + (t.ra || '(không in gì)')),
            t.tep_ra ? h('pre.output', Object.entries(t.tep_ra).map(([f, nd]) => `File ${f} sau khi chạy:\n${nd || '(trống)'}`).join('\n')) : null,
          ),
        ),
        h('p.phu.nho', `Ngoài ra còn ${bai.test.length - testHien.length} testcase ẩn, có các trường hợp biên.`),
        h('p.nguon', 'Nguồn: ' + bai.nguon + ' · Mã bài: ' + bai.id),
      ),
      h(
        'div.bai-phai',
        h('p.thong-bao.canh.chi-may-tinh', 'Phần viết code dùng tốt nhất trên máy tính có bàn phím.'),
        vungNap,
        oSoan,
        bai.loai === 'ham' ? h('details.khuon-chi-doc', h('summary', 'Xem chương trình dùng để chấm (có sẵn hàm main)'), khoiCode(bai.chuong_trinh.replace('{{BAI_LAM}}', '/* ... code của bạn ... */')).el) : null,
        h('div.khoi', { style: { marginTop: '12px' } }, h('div.output-nhan', 'Dữ liệu nhập khi chạy thử'), stdin),
        h('div.hang-nut', nutChay, nutNop),
        vungLamLai,
        h('div', { style: { marginTop: '16px' } }, vungKq),
        // Gợi ý đặt ngay dưới nút chạy để luôn thấy trong màn hình đầu, không phải cuộn cột đề.
        h('h3', 'Gợi ý và lời giải'),
        h('div.hang-nut', nutGoiY, nutLoiGiai, h('button.nut.nut-nhat', { type: 'button', onclick: () => moTheTrongHop(bai.the) }, 'Xem lại thẻ')),
        ghiChuLoiGiai,
        vungGoiY,
        vungLoiGiai,
      ),
    ),
  );

  // Ô soạn code: tải CodeMirror khi vào trang này; nếu lỗi thì dùng ô nhập thường.
  const noiDung = daLuu?.code ?? bai.khung;
  try {
    const { taoTrinhSoan } = await import('../editor.js');
    tsoan = taoTrinhSoan(oSoan, {
      noiDung,
      onDoi: (s) => {
        clearTimeout(luuHen);
        luuHen = setTimeout(() => ghiBai(bai.id, { code: s }), 600);
      },
    });
  } catch (e) {
    console.warn(e);
    oSoan.append(h('textarea.du-phong', { spellcheck: 'false', 'aria-label': 'Ô soạn code' }, noiDung));
  }
  // Tải sẵn trình biên dịch ở nền khi người dùng đã vào phần code.
  sanSang().catch(() => {});

  const phim = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) nop();
      else chayThuNgay();
    }
  };
  document.addEventListener('keydown', phim);
  return () => {
    document.removeEventListener('keydown', phim);
    clearTimeout(luuHen);
    if (tsoan) ghiBai(bai.id, { code: tsoan.lay() });
  };
}
