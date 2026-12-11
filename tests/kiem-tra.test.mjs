// Kiểm tra chính script kiểm tra: nội dung đúng phải qua, nội dung sai phải bị bắt đủ lỗi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

function chay(thuMuc) {
  const r = spawnSync('node', ['tools/kiem-tra.mjs', '--noi-dung', thuMuc], { encoding: 'utf8', timeout: 600000 });
  return { ma: r.status, out: r.stdout + r.stderr };
}

test('dữ liệu thử đúng định dạng thì qua', () => {
  const r = chay('tests/fixtures/content');
  assert.equal(r.ma, 0, r.out);
});

test('bắt được các lỗi nội dung', () => {
  const r = chay('tests/fixtures/sai');
  assert.equal(r.ma, 1);
  const phaiCo = [
    ['c05-dap-an-sai', 'đáp án ghi "3.5" nhưng gcc in "3"'],
    ['c05-ub-tang-giam', 'sequence-point'],
    ['c05-thu-tu-tham-so', 'phụ thuộc trình biên dịch'],
    ['c05-sizeof-long:', 'máy 64-bit'],
    ['c05-ca-a-va-b', 'không dùng được khi xáo trộn'],
    ['c05-thieu-bien-the', 'bien_the[1] thiếu giá trị'],
    ['c05-thieu-bien-the', 'thẻ "c05-khong-co" không tồn tại'],
    ['c05-thieu-bien-the', 'nguon.chi_tiet'],
    ['c05-thieu-bien.yaml', 'trường hợp biên'],
    ['c05-thieu-bien.yaml > test[2]', 'long chỉ có 4 byte'],
    ['c05-the-hai-bay', 'mỗi thẻ chỉ một bẫy'],
    ['c05-the-hai-bay > khoi[0]', 'chương trình đầy đủ có main'],
    ['c05-the-qua-dai', 'thẻ quá dài'],
  ];
  for (const [id, loi] of phaiCo) {
    const dong = r.out.split('\n').filter((d) => d.includes(id));
    assert.ok(dong.some((d) => d.includes(loi)) || r.out.split(id).slice(1).some((p) => p.split('✗')[0].includes(loi)), `không thấy lỗi "${loi}" cho ${id}\n${r.out}`);
  }
  assert.ok(!r.out.includes('c05-sizeof-long-64'), 'câu có ghi "máy 64-bit" không được báo lỗi');
});
