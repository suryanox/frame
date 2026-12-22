import { Decoration, EditorView, WidgetType, type DecorationSet } from "@codemirror/view";
import { StateEffect, StateField, type Range, type Text } from "@codemirror/state";
import type { CodeError, Span } from "./rustc";

const NOTE_FONT_SCALE = 0.8;
const NOTE_PADDING_PX = 6;

export const setError = StateEffect.define<CodeError | null>();

class Note extends WidgetType {
  constructor(
    readonly text: string,
    readonly className: string,
    readonly indent = 0,
  ) {
    super();
  }

  eq(other: Note) {
    return other.text === this.text && other.indent === this.indent;
  }

  toDOM() {
    const element = document.createElement("div");
    element.className = this.className;
    element.style.paddingLeft = `calc(${this.indent / NOTE_FONT_SCALE}ch + ${NOTE_PADDING_PX}px)`;
    element.textContent = this.text;
    return element;
  }
}

function position(doc: Text, lineNumber: number, column: number) {
  const line = doc.line(Math.min(lineNumber, doc.lines));
  const before = Array.from(line.text)
    .slice(0, column - 1)
    .join("");
  return line.from + before.length;
}

function spanDecorations(doc: Text, span: Span, index: number) {
  const kind = span.is_primary ? "primary" : "secondary";
  const from = position(doc, span.line_start, span.column_start);
  const to = position(doc, span.line_end, span.column_end);
  const ranges: Range<Decoration>[] = [];

  if (to > from) ranges.push(Decoration.mark({ class: `span-${kind}` }).range(from, to));

  const note = new Note(
    `↑ ${index + 1}  ${span.label ?? "here"}`,
    `error-note ${kind}`,
    span.column_start - 1,
  );
  const end = doc.line(span.line_end).to;
  ranges.push(Decoration.widget({ widget: note, block: true, side: 1 }).range(end));
  return ranges;
}

function decorate(doc: Text, { title, spans }: CodeError) {
  const titleAt = doc.line(spans[0].line_start).from;
  const ranges: Range<Decoration>[] = [
    Decoration.widget({ widget: new Note(title, "error-title"), block: true, side: -1 }).range(
      titleAt,
    ),
    ...spans.flatMap((span, index) => spanDecorations(doc, span, index)),
  ];

  const litLines = new Set(
    spans.flatMap((s) =>
      Array.from({ length: s.line_end - s.line_start + 1 }, (_, i) => s.line_start + i),
    ),
  );
  for (const number of litLines) {
    ranges.push(Decoration.line({ class: "lit" }).range(doc.line(number).from));
  }
  return Decoration.set(ranges, true);
}

export const errorField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    if (transaction.docChanged) decorations = Decoration.none;
    for (const effect of transaction.effects) {
      if (effect.is(setError)) {
        decorations = effect.value
          ? decorate(transaction.state.doc, effect.value)
          : Decoration.none;
      }
    }
    return decorations;
  },
  provide: (field) => [
    EditorView.decorations.from(field),
    EditorView.editorAttributes.from(field, (d) => ({ class: d.size ? "presenting" : "" })),
  ],
});
