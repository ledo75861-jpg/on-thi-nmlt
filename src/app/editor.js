// Trình soạn code (CodeMirror 6), chỉ tải khi vào phần code.
// cheDoThi = true: tắt tự gợi ý và tự đóng ngoặc, vì thi thật làm trên giấy.
import { EditorState, StateField, StateEffect } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, Decoration, drawSelection } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { indentOnInput, bracketMatching, syntaxHighlighting, HighlightStyle, indentUnit } from '@codemirror/language';
import { cpp } from '@codemirror/lang-cpp';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { tags as t } from '@lezer/highlight';

const kieuMau = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.modifier], color: 'var(--c-kw)', fontWeight: '500' },
  { tag: [t.typeName, t.standard(t.typeName)], color: 'var(--c-type)' },
  { tag: [t.string, t.character], color: 'var(--c-str)' },
  { tag: [t.number, t.bool], color: 'var(--c-num)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--c-com)', fontStyle: 'italic' },
  { tag: [t.processingInstruction, t.meta], color: 'var(--c-pre)' },
  { tag: [t.function(t.variableName)], color: 'var(--c-fn)' },
]);

const giaoDien = EditorView.theme({
  '&': { backgroundColor: 'var(--surface)', color: 'var(--ink)' },
  '.cm-content': { caretColor: 'var(--ink)', padding: '10px 0' },
  '.cm-gutters': { backgroundColor: 'var(--surface)', color: 'var(--muted)', border: 'none' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--hl) 60%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--ink)' },
  '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--ink)' },
  '&.cm-focused .cm-selectionBackground, ::selection, .cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--focus) 30%, transparent)' },
  '.cm-tooltip': { backgroundColor: 'var(--bg)', border: '1px solid var(--line)', color: 'var(--ink)' },
});

// Tô dòng lỗi biên dịch.
const datLoi = StateEffect.define();
const truongLoi = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) if (e.is(datLoi)) deco = e.value;
    if (tr.docChanged) deco = Decoration.none;
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export function taoTrinhSoan(cha, { noiDung, cheDoThi = false, onDoi }) {
  const exts = [
    lineNumbers(),
    history(),
    drawSelection(),
    highlightActiveLine(),
    indentOnInput(),
    indentUnit.of('    '),
    bracketMatching(),
    cpp(),
    syntaxHighlighting(kieuMau),
    giaoDien,
    truongLoi,
    EditorState.tabSize.of(4),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ 'aria-label': 'Ô soạn code', spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' }),
    keymap.of([...(cheDoThi ? [] : [...closeBracketsKeymap, ...completionKeymap]), ...defaultKeymap, ...historyKeymap, indentWithTab]),
    EditorView.updateListener.of((u) => {
      if (u.docChanged && onDoi) onDoi(u.state.doc.toString());
    }),
  ];
  if (!cheDoThi) exts.push(closeBrackets(), autocompletion());
  const view = new EditorView({ state: EditorState.create({ doc: noiDung, extensions: exts }), parent: cha });
  return {
    view,
    lay: () => view.state.doc.toString(),
    dat: (s) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: s } }),
    toLoi(dong) {
      const ranges = [];
      for (const d of dong) {
        if (d < 1 || d > view.state.doc.lines) continue;
        ranges.push(Decoration.line({ class: 'cm-dong-loi' }).range(view.state.doc.line(d).from));
      }
      view.dispatch({ effects: datLoi.of(Decoration.set(ranges, true)) });
      if (ranges.length) view.dispatch({ effects: EditorView.scrollIntoView(ranges[0].from, { y: 'center' }) });
    },
  };
}
