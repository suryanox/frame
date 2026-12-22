import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { StateEffect, StateField, type EditorState, type Range } from "@codemirror/state";
import { setError } from "./errorView";

interface Selected {
  from: number;
  to: number;
}

export const setPop = StateEffect.define<Selected | null>();

function decorate(state: EditorState, { from, to }: Selected) {
  const ranges: Range<Decoration>[] = [Decoration.mark({ class: "pop" }).range(from, to)];
  const last = state.doc.lineAt(to).number;
  for (let number = state.doc.lineAt(from).number; number <= last; number++) {
    ranges.push(Decoration.line({ class: "lit" }).range(state.doc.line(number).from));
  }
  return Decoration.set(ranges, true);
}

export const popField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    if (transaction.docChanged) decorations = Decoration.none;
    for (const effect of transaction.effects) {
      if (effect.is(setPop)) {
        decorations = effect.value ? decorate(transaction.state, effect.value) : Decoration.none;
      }
    }
    return decorations;
  },
  provide: (field) => [
    EditorView.decorations.from(field),
    EditorView.editorAttributes.from(field, (d) => ({ class: d.size ? "presenting" : "" })),
  ],
});

export function popSelection(view: EditorView) {
  const { from, to, empty } = view.state.selection.main;
  const effects: StateEffect<unknown>[] = [setPop.of(empty ? null : { from, to })];
  if (!empty) effects.push(setError.of(null));
  view.dispatch({ effects });
  return true;
}
