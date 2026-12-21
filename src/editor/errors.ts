// Shows the first rustc error directly on the code.
import { EditorView, Decoration, WidgetType } from "@codemirror/view";
import { StateEffect, StateField, type Range, type Text } from "@codemirror/state";

// The parts of rustc's JSON output that are used here.
export interface Span {
  file_name: string;
  line_start: number;
  line_end: number;
  column_start: number;
  column_end: number;
  is_primary: boolean;
  label: string | null;
  expansion: { span: Span } | null;
}
interface RustcMessage {
  level: string;
  message: string;
  code: { code: string } | null;
  spans: Span[];
}
export interface CodeError {
  title: string;
  spans: Span[];
}

export const setError = StateEffect.define<CodeError | null>();

class Note extends WidgetType {
  constructor(
    readonly text: string,
    readonly className: string,
    readonly indent = 0
  ) {
    super();
  }
  eq(other: Note) {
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
function position(doc: Text, lineNumber: number, column: number) {
  const line = doc.line(Math.min(lineNumber, doc.lines));
  return line.from + Array.from(line.text).slice(0, column - 1).join("").length;
}

// Takes rustc's JSON output and returns the first error that points at the code.
/** The compiler message in one line of Cargo's JSON output, if it is one. */
export function diagnostic(row: string) {
  if (!row.startsWith("{")) return null;
  const line = JSON.parse(row);
  return line.reason === "compiler-message" ? (line.message as RustcMessage & { rendered: string }) : null;
}

export function firstError(output: string): CodeError | null {
  for (const row of output.split("\n")) {
    const d = diagnostic(row);
    if (d?.level !== "error") continue;
    const spans = d.spans
      .map((start) => {
        // Errors inside macros point at the macro's source, so walk back.
        let s: Span | undefined = start;
        while (s && !s.file_name.endsWith("main.rs")) s = s.expansion?.span;
        return s;
      })
      .filter((s): s is Span => !!s)
      .sort((a, b) => a.line_start - b.line_start || a.column_start - b.column_start);
    if (spans.length) {
      return { title: `${d.code?.code ?? "error"}: ${d.message}`, spans };
    }
  }
  return null;
}

function decorate(doc: Text, { title, spans }: CodeError) {
  const ranges: Range<Decoration>[] = [];
  const lit = new Set<number>();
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
