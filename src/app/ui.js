// Tạo phần tử DOM gọn: h('div.lop#id', { thuộc tính }, ...con)
export function h(the, attrs, ...con) {
  if (attrs == null || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) {
    if (attrs != null) con.unshift(attrs);
    attrs = {};
  }
  const [ten, ...phan] = the.split(/(?=[.#])/);
  const el = document.createElement(ten || 'div');
  for (const p of phan) {
    if (p[0] === '.') el.classList.add(p.slice(1));
    else el.id = p.slice(1);
  }
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'class') el.className = [el.className, v].filter(Boolean).join(' ');
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  themCon(el, con);
  return el;
}

function themCon(el, con) {
  for (const c of con.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function xoaVa(el, ...con) {
  el.replaceChildren();
  themCon(el, con);
  return el;
}

export function thanhTienDo(gt, tong, nhan) {
  const pt = tong ? Math.round((gt / tong) * 100) : 0;
  return h('div.tien-do', h('div.thanh', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': tong, 'aria-valuenow': gt, 'aria-label': nhan ?? 'Tiến độ' }, h('span', { style: { width: pt + '%' } })), h('span', nhan ?? `${gt}/${tong}`));
}

/** Xáo trộn mảng (Fisher–Yates), trả về mảng mới. */
export function xao(ds) {
  const a = [...ds];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Bỏ qua phím tắt khi đang gõ trong ô nhập hoặc trình soạn code. */
export function dangGo(e) {
  const t = e.target;
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || t.closest?.('.cm-editor'));
}
