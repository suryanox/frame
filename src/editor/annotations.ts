import { EditorView } from "@codemirror/view";
import { setError } from "./errorView";
import { setPop } from "./pop";
import type { CodeError } from "./rustc";

export function clearAnnotations(view: EditorView) {
  view.dispatch({ effects: [setPop.of(null), setError.of(null)] });
}

export function revealError(view: EditorView, error: CodeError) {
  const line = view.state.doc.line(error.spans[0].line_start);
  view.dispatch({
    effects: [setError.of(error), EditorView.scrollIntoView(line.from, { y: "center" })],
  });
}
