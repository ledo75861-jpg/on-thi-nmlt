import { test } from 'node:test';
import assert from 'node:assert/strict';
import { khopGiaTri, khopOutput } from '../src/core/so-sanh.js';
import { thayMau } from '../src/core/mau.js';
import { chonLuot } from '../src/app/chon-luot.js';

test('so điền kết quả theo giá trị, bỏ khoảng trắng thừa', () => {
  assert.ok(khopGiaTri('3.50', '3.5'));
  assert.ok(khopGiaTri(' 4,6 ,  15 ', '4, 6, 15'));
  assert.ok(khopGiaTri('07', '7'));
  assert.ok(!khopGiaTri('3.4', '3.5'));
  assert.ok(!khopGiaTri('4 6 15', '4, 6, 15'));
  assert.ok(!khopGiaTri('', '0'));
});

test('so output dễ dãi: dấu cách cuối dòng và dòng trống cuối', () => {
  assert.ok(khopOutput('1 2 3 \n\n', '1 2 3'));
  assert.ok(khopOutput('a\r\nb  \n', 'a\nb'));
  assert.ok(!khopOutput('1  2', '1 2'));
  assert.ok(!khopOutput('\n1', '1'));
});

test('thay biến của biến thể', () => {
  assert.equal(thayMau('a={{a}}, {{ b }}', { a: 1, b: 'x' }), 'a=1, x');
  assert.equal(thayMau('{{CODE}}', {}), '{{CODE}}');
  assert.throws(() => thayMau('{{c}}', {}));
});

test('lượt luyện: câu sai quay lại trước, có cả trắc nghiệm lẫn điền', () => {
  const ds = [];
  for (let i = 0; i < 30; i++) ds.push({ id: 'c05-tn-' + i, loai: 'trac-nghiem' });
  for (let i = 0; i < 5; i++) ds.push({ id: 'c05-dien-' + i, loai: 'dien' });
  const tt = { 'c05-tn-7': { sai_gan: true }, 'c05-tn-8': { sai_gan: true }, 'c05-dien-1': { thuoc: true, lan_cuoi: 1 } };
  for (let lan = 0; lan < 50; lan++) {
    const luot = chonLuot(ds, (id) => tt[id] ?? null, 10);
    assert.equal(luot.length, 10);
    assert.equal(new Set(luot.map((c) => c.id)).size, 10);
    assert.ok(luot.some((c) => c.id === 'c05-tn-7') && luot.some((c) => c.id === 'c05-tn-8'));
    assert.ok(luot.filter((c) => c.loai === 'dien').length >= 2);
    assert.ok(luot.filter((c) => c.loai === 'trac-nghiem').length >= 2);
    assert.ok(!luot.some((c) => c.id === 'c05-dien-1'), 'câu đã thuộc chỉ ra khi hết câu khác');
  }
});
