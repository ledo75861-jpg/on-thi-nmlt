// Tô màu cú pháp C nhẹ cho khối code tĩnh (không cần tải trình soạn thảo trên điện thoại).
import { h } from './ui.js';

const KW = new Set('if else for while do switch case default break continue return goto sizeof typedef struct union enum const static extern register volatile auto inline restrict'.split(' '));
const TYPE = new Set('int char float double void long short unsigned signed bool _Bool size_t FILE'.split(' '));
const RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(^[ \t]*#[^\n]*)|(\b(?:0[xX][0-9a-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?[fFlLuU]*|\.\d+)\b)|([A-Za-z_]\w*)/gm;

/** Trả về danh sách dòng, mỗi dòng là mảng node đã tô màu. */
export function toMauDong(code) {
  const dong = [[]];
  const them = (text, lop) => {
    const phan = text.split('\n');
    phan.forEach((p, i) => {
      if (i > 0) dong.push([]);
      if (p) dong[dong.length - 1].push(lop ? h('span.' + lop, p) : document.createTextNode(p));
    });
  };
  let cuoi = 0;
  for (const m of code.matchAll(RE)) {
    if (m.index > cuoi) them(code.slice(cuoi, m.index));
    let lop = null;
    if (m[1]) lop = 'tk-com';
    else if (m[2]) lop = 'tk-str';
    else if (m[3]) lop = 'tk-pre';
    else if (m[4]) lop = 'tk-num';
    else if (m[5]) {
      if (KW.has(m[5])) lop = 'tk-kw';
      else if (TYPE.has(m[5])) lop = 'tk-type';
      else if (/^\s*\(/.test(code.slice(m.index + m[5].length, m.index + m[5].length + 3))) lop = 'tk-fn';
    }
    them(m[0], lop);
    cuoi = m.index + m[0].length;
  }
  if (cuoi < code.length) them(code.slice(cuoi));
  return dong;
}

/** Khối code có số dòng; trả về { el, toSang(tu, den) }. */
export function khoiCode(code, { nhan } = {}) {
  const src = String(code ?? '').replace(/\n$/, '');
  const hang = toMauDong(src).map((nodes, i) => h('div.code-dong', h('span.so', { 'aria-hidden': 'true' }, i + 1), h('span.nd', nodes.length ? nodes : ' ')));
  const el = h('pre.code', { 'aria-label': nhan ?? 'Đoạn code', tabindex: 0 }, hang);
  return {
    el,
    toSang(tu, den = tu) {
      hang.forEach((r, i) => r.classList.toggle('sang', i + 1 >= tu && i + 1 <= den));
      const r = hang[tu - 1];
      if (r) r.scrollIntoView({ block: 'nearest' });
    },
  };
}
