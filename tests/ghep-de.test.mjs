import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ghepDe, khoaNguon } from '../tools/lib/ghep-de.mjs';

const tt = {
  trac_nghiem: { theo_chuong: { c04: 2, c05: 2 } },
  dien: { so_cau: 2 },
  tu_luan: { diem: [1.25, 1.25, 1.5] },
};
const muc = (id, chuong, extra = {}) => ({ id, chuong, khoa: [], do_kho: 2, muc: chuong.slice(2) + '.1', ...extra });

test('khóa nguồn lấy kỳ thi và số câu, câu mới không có khóa', () => {
  assert.deepEqual(khoaNguon({ loai: 'de-cu', chi_tiet: 'Đề HK242, câu 15 (đổi mảng)' }), ['HK242-15']);
  assert.deepEqual(khoaNguon({ loai: 'de-cu', chi_tiet: 'Dạng đề HK182, câu 17 và câu 23' }), ['HK182-17', 'HK182-23']);
  assert.deepEqual(khoaNguon({ loai: 'quiz', chi_tiet: 'Quiz 5, câu 4' }), ['QUIZ5-4']);
  assert.deepEqual(khoaNguon({ loai: 'moi' }), []);
});

test('ghép đề: không trùng câu, đúng số câu mỗi chương, không trùng nguồn trong một đề, câu khó nhất ở cuối', () => {
  const kho = {
    tn: {
      c04: [1, 2, 3, 4].map((i) => muc('c04-' + i, 'c04')),
      c05: [1, 2, 3, 4].map((i) => muc('c05-' + i, 'c05', i === 1 ? { khoa: ['HK242-15'] } : {})),
    },
    dien: [muc('c04-d1', 'c04'), muc('c04-d2', 'c04'), muc('c06-d1', 'c06'), muc('c06-d2', 'c06', { khoa: ['HK242-15'] })],
    tuLuan: [
      muc('t1', 'c05', { do_kho: 3 }),
      muc('t2', 'c06', { do_kho: 3 }),
      muc('t3', 'c05'),
      muc('t4', 'c06'),
      muc('t5', 'c05', { do_kho: 1 }),
      muc('t6', 'c06'),
      muc('t7', 'c05'),
    ],
  };
  const { de, gioiHan, canhBao } = ghepDe(kho, tt);
  assert.equal(de.length, 2);
  assert.match(gioiHan.join(), /tự luận: có 7 câu, đề thứ 3 cần thêm 2/);
  assert.deepEqual(canhBao, []);
  const tatCa = de.flatMap((d) => [...d.tn, ...d.dien, ...d.tu_luan]);
  assert.equal(new Set(tatCa).size, tatCa.length);
  const tim = (id) => [...Object.values(kho.tn).flat(), ...kho.dien, ...kho.tuLuan].find((m) => m.id === id);
  for (const d of de) {
    assert.equal(d.tn.filter((id) => id.startsWith('c04')).length, 2);
    assert.equal(d.tn.filter((id) => id.startsWith('c05')).length, 2);
    assert.equal(d.dien.length, 2);
    // Mỗi đề có điền của cả hai chương.
    assert.deepEqual(new Set(d.dien.map((id) => tim(id).chuong)), new Set(['c04', 'c06']));
    const khoa = [...d.tn, ...d.dien, ...d.tu_luan].flatMap((id) => tim(id).khoa);
    assert.equal(new Set(khoa).size, khoa.length, 'trùng nguồn trong một đề');
    assert.equal(tim(d.tu_luan[2]).do_kho, 3);
  }
});
