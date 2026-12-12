import { test } from 'node:test';
import assert from 'node:assert/strict';
import { banSang, banToi, mauChuaCoBanToi, tenBanToi, loiXml } from '../tools/lib/hinh.mjs';

const kieu1 = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor"><text fill="currentColor">a</text></svg>';
const kieu2 =
  '<svg xmlns="http://www.w3.org/2000/svg"><style>.t{fill:#1a1a1a}@media (prefers-color-scheme: dark){.t{fill:#ececea}}</style><text class="t">a</text></svg>';
const kieu3 = '<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#FFFFFF"/><text fill="#1e293b">a</text></svg>';

test('currentColor: bản sáng chữ đen, bản tối chữ sáng', () => {
  assert.match(banSang(kieu1), /<svg[^>]*style="color:#0f0f0f"/);
  assert.match(banToi(kieu1), /<svg[^>]*style="color:#f5f5f5"/);
});

test('@media dark: bản sáng bỏ khối, bản tối áp dụng luôn', () => {
  const s = banSang(kieu2);
  assert.ok(!s.includes('@media') && !s.includes('#ececea'));
  const t = banToi(kieu2);
  assert.ok(!t.includes('@media'));
  assert.ok(t.indexOf('.t{fill:#ececea}') > t.indexOf('.t{fill:#1a1a1a}'));
});

test('màu cứng: bản tối đổi theo bảng, màu lạ bị báo', () => {
  const t = banToi(kieu3);
  assert.ok(t.includes('fill="#1c1c1a"') && t.includes('fill="#ececea"'));
  assert.deepEqual(mauChuaCoBanToi(kieu3), []);
  assert.deepEqual(mauChuaCoBanToi('<svg><text fill="#123456">a</text></svg>'), ['#123456']);
  assert.deepEqual(mauChuaCoBanToi(kieu2), []);
});

test('tên bản tối', () => assert.equal(tenBanToi('data/c05/hinh/for.svg'), 'data/c05/hinh/for.toi.svg'));

test('báo lỗi XML làm hình trống', () => {
  assert.equal(loiXml('<svg><text>a & b</text></svg>').length, 1);
  assert.equal(loiXml('<svg><text>a < b</text></svg>').length, 1);
  assert.deepEqual(loiXml('<svg><text>a &amp; b &lt; c &#38;</text><!-- a & b --></svg>'), []);
});
