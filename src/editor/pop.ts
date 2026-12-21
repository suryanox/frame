import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { StateEffect, StateField, type EditorState, type Range } from "@codemirror/state";
import { setError } from "./errors";

// The popped range, or null to clear.
type Selected = { from: number; to: number };
export const setPop = StateEffect.define<Selected | null>();

function decorate(state: EditorState, { from, to }: Selected) {
  const ranges: Range<Decoration>[] = [Decoration.mark({ class: "pop" }).range(from, to)];
  const last = state.doc.lineAt(to).number;
  for (let n = state.doc.lineAt(from).number; n <= last; n++) {
    ranges.push(Decoration.line({ class: "lit" }).range(state.doc.line(n).from));
  }
  return Decoration.set(ranges, true);
}

export const popField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    if (tr.docChanged) deco = Decoration.none;
    for (const e of tr.effects) {
      if (e.is(setPop)) deco = e.value ? decorate(tr.state, e.value) : Decoration.none;
    }
    return deco;
  },
  provide: (field) => [
    EditorView.decorations.from(field),
    EditorView.editorAttributes.from(field, (d) => ({ class: d.size ? "presenting" : "" })),
  ],
});

export function popSelection(view: EditorView) {
  const { from, to, empty } = view.state.selection.main;
  // A plain click leaves an error on screen; popping a selection replaces it.
  const effects: StateEffect<unknown>[] = [setPop.of(empty ? null : { from, to })];
  if (!empty) effects.push(setError.of(null));
  view.dispatch({ effects });
  return true;
}
