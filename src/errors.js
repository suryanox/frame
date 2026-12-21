// Shows the first rustc error directly on the code.
import { EditorView, Decoration, WidgetType } from "@codemirror/view";
import { StateEffect, StateField } from "@codemirror/state";

export const setError = StateEffect.define();

class Note extends WidgetType {
  constructor(text, className, indent = 0) {
    super();
    Object.assign(this, { text, className, indent });
  }
  eq(other) {
    return other.text === this.text && other.indent === this.indent;
  }
  toDOM() {
    const el = document.createElement("div");
    el.className = this.className;
    // The note's font is 0.8 of the code's, so scale ch back up to line up.
    el.style.paddingLeft = `calc(${this.indent / 0.8}ch + 6px)`;
    el.textContent = this.text;
    return el;
  }
}

// rustc counts characters, CodeMirror counts UTF-16 units.
function position(doc, lineNumber, column) {
  const line = doc.line(Math.min(lineNumber, doc.lines));
  return line.from + Array.from(line.text).slice(0, column - 1).join("").length;
}

// Takes rustc's JSON output and returns the first error that points at the code.
export function firstError(output) {
  for (const row of output.split("\n")) {
    if (!row.startsWith("{")) continue;
    const d = JSON.parse(row);
    if (d.level !== "error") continue;
    const spans = d.spans
      .map((s) => {
        // Errors inside macros point at the macro's source, so walk back.
        while (s && !s.file_name.endsWith("main.rs")) s = s.expansion?.span;
        return s;
      })
      .filter(Boolean)
      .sort((a, b) => a.line_start - b.line_start || a.column_start - b.column_start);
    if (spans.length) {
      return { title: `${d.code?.code ?? "error"}: ${d.message}`, spans };
    }
  }
  return null;
}

function decorate(doc, { title, spans }) {
  const ranges = [];
  const lit = new Set();
  const first = doc.line(spans[0].line_start);
  ranges.push(
    Decoration.widget({ widget: new Note(title, "error-title"), block: true, side: -1 }).range(first.from)
  );
  spans.forEach((s, i) => {
    const from = position(doc, s.line_start, s.column_start);
    const to = position(doc, s.line_end, s.column_end);
    const kind = s.is_primary ? "primary" : "secondary";
    if (to > from) ranges.push(Decoration.mark({ class: `span-${kind}` }).range(from, to));

    for (let n = s.line_start; n <= s.line_end; n++) lit.add(n);

    const text = `↑ ${i + 1}  ${s.label ?? "here"}`;
    const widget = new Note(text, `error-note ${kind}`, s.column_start - 1);
    ranges.push(Decoration.widget({ widget, block: true, side: 1 }).range(doc.line(s.line_end).to));
  });
  for (const n of lit) ranges.push(Decoration.line({ class: "lit" }).range(doc.line(n).from));
  return Decoration.set(ranges, true);
}

export const errorField = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    if (tr.docChanged) deco = Decoration.none;
    for (const e of tr.effects) {
      if (e.is(setError)) deco = e.value ? decorate(tr.state.doc, e.value) : Decoration.none;
    }
    return deco;
  },
  provide: (field) => [
    EditorView.decorations.from(field),
    EditorView.editorAttributes.from(field, (d) => ({ class: d.size ? "presenting" : "" })),
  ],
});
