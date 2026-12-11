// Markdown → HTML. Không cho HTML thô trong nội dung; code nội dòng được tô màu nhẹ.
import { Marked } from 'marked';

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html(token) {
      return esc(token.text ?? token.raw ?? '');
    },
    link(token) {
      const href = /^(https?:|#|mailto:)/.test(token.href) ? token.href : '#';
      const ngoai = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '';
      return `<a href="${esc(href)}"${ngoai}>${this.parser.parseInline(token.tokens)}</a>`;
    },
    image(token) {
      return `<img src="${esc(token.href)}" alt="${esc(token.text)}">`;
    },
  },
});

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function md(s) {
  return marked.parse(String(s ?? ''));
}
export function mdDong(s) {
  return marked.parseInline(String(s ?? ''));
}
